import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { z } from 'zod';
import { payoutAccountReviewSchema, payoutAccountSchema, payoutBankName } from '@travelcol/contracts';
import type { Booking, Disbursement, LodgingBooking, PayoutAccount } from '../../generated/prisma/client';
import { PrismaService, Tx } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { open, seal } from '../../common/secret-box';
import { env } from '../../config/env';
import { NotificationsService } from '../notifications/notifications.service';
import { WompiPayoutsClient } from './wompi-payouts.client';

type Owner = { providerId: string } | { businessId: string };
type Actor = { id: string };

const RETRY_MS = 15 * 60_000;
const MAX_ATTEMPTS = 6;

/** Costo estimado de la pasarela (porcentaje + fijo, más IVA del 19 %) que se descuenta al hotel. */
export function gatewayFee(totalCop: number) {
  const e = env();
  const base = Math.round((totalCop * e.WOMPI_FEE_BPS) / 10_000) + e.WOMPI_FEE_FIXED_COP;
  return Math.min(totalCop, Math.round(base * 1.19));
}

/** Vista segura de una cuenta: nunca devuelve el número completo ni el documento. */
function toAccountDto(a: PayoutAccount | null) {
  if (!a) return null;
  return {
    id: a.id, bankCode: a.bankCode, bankName: a.bankName, accountType: a.accountType, accountLast4: a.accountLast4,
    holderName: a.holderName, holderEmail: a.holderEmail, personType: a.personType, legalIdType: a.legalIdType, legalIdLast4: a.legalIdLast4,
    status: a.status, reviewNotes: a.reviewNotes, reviewedAt: a.reviewedAt?.toISOString() ?? null, updatedAt: a.updatedAt.toISOString(),
  };
}

function toDisbursementDto(d: Disbursement) {
  return {
    id: d.id, reference: d.reference, status: d.status, grossCop: d.grossCop, feeCop: d.feeCop, amountCop: d.amountCop,
    bankName: d.bankName, accountLast4: d.accountLast4, lastError: d.lastError, attempts: d.attempts,
    manualReference: d.manualReference, sentAt: d.sentAt?.toISOString() ?? null, paidAt: d.paidAt?.toISOString() ?? null,
    createdAt: d.createdAt.toISOString(),
  };
}

/**
 * Pagos a proveedores de experiencias y a negocios con hospedaje.
 *
 * 1. El dueño registra su cuenta de cobro (banco, Nequi o Daviplata); queda cifrada y en revisión.
 * 2. Cuando Wompi aprueba el cobro al turista se crea un `Disbursement` en la misma transacción.
 * 3. El worker lo envía a Wompi "Pagos a terceros" (o lo deja para transferencia manual si no hay llaves)
 *    y consulta su estado hasta que el banco lo confirme. Al pagarse se registra la liquidación.
 */
@Injectable()
export class PayoutsService {
  private readonly logger = new Logger('Payouts');

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly wompi: WompiPayoutsClient,
  ) {}

  // ------------------------------------------------------------------ Cuentas de cobro
  private async ownerOf(userId: string, scope: 'provider' | { businessId: string }): Promise<Owner & { label: string }> {
    if (scope === 'provider') {
      const p = await this.prisma.providerProfile.findUnique({ where: { userId }, select: { id: true, businessName: true } });
      if (!p) throw new NotFoundException('No tienes perfil de proveedor');
      return { providerId: p.id, label: p.businessName };
    }
    const b = await this.prisma.business.findUnique({ where: { id: scope.businessId }, select: { id: true, ownerId: true, name: true } });
    if (!b || b.ownerId !== userId) throw new NotFoundException('Negocio no encontrado');
    return { businessId: b.id, label: b.name };
  }

  private whereOwner(o: Owner) {
    return 'providerId' in o ? { providerId: o.providerId } : { businessId: o.businessId };
  }

  async myAccount(userId: string, scope: 'provider' | { businessId: string }) {
    const owner = await this.ownerOf(userId, scope);
    const account = await this.prisma.payoutAccount.findFirst({ where: this.whereOwner(owner) });
    const disbursements = await this.prisma.disbursement.findMany({ where: this.whereOwner(owner), orderBy: { createdAt: 'desc' }, take: 50 });
    return {
      account: toAccountDto(account),
      automatic: this.wompi.configured(),
      release: env().PAYOUT_RELEASE,
      disbursements: disbursements.map(toDisbursementDto),
    };
  }

  /** Crea o reemplaza la cuenta. Cualquier cambio vuelve a revisión: evita desvíos si roban la sesión. */
  async saveAccount(userId: string, scope: 'provider' | { businessId: string }, input: z.output<typeof payoutAccountSchema>) {
    const owner = await this.ownerOf(userId, scope);
    const data = {
      bankCode: input.bankCode,
      bankName: payoutBankName(input.bankCode) ?? input.bankCode,
      accountType: input.accountType,
      accountNumberEnc: seal(input.accountNumber),
      accountLast4: input.accountNumber.slice(-4),
      holderName: input.holderName,
      holderEmail: input.holderEmail,
      personType: input.personType,
      legalIdType: input.legalIdType,
      legalIdEnc: seal(input.legalId),
      legalIdLast4: input.legalId.slice(-4),
      status: 'PENDING' as const,
      reviewNotes: null,
      reviewedById: null,
      reviewedAt: null,
    };
    const saved = await this.prisma.$transaction(async (tx) => {
      const prev = await tx.payoutAccount.findFirst({ where: this.whereOwner(owner) });
      const a = prev
        ? await tx.payoutAccount.update({ where: { id: prev.id }, data })
        : await tx.payoutAccount.create({ data: { ...data, ...this.whereOwner(owner) } });
      await this.audit.log({ actorId: userId, action: prev ? 'PAYOUT_ACCOUNT_CHANGED' : 'PAYOUT_ACCOUNT_CREATED', entityType: 'PayoutAccount', entityId: a.id, metadata: { bank: data.bankName, last4: data.accountLast4 } }, tx);
      await this.notifications.notifyAdmins({
        type: 'PAYOUT_ACCOUNT_REVIEW',
        title: `Cuenta de cobro por verificar: ${owner.label}`,
        body: `${data.bankName} ···${data.accountLast4} a nombre de ${data.holderName}.`,
        link: '/admin/pagos-proveedores',
      }, tx);
      // Si el dueño cambia de cuenta, los pagos aún no enviados esperan la nueva verificación.
      await tx.disbursement.updateMany({ where: { ...this.whereOwner(owner), status: { in: ['QUEUED', 'FAILED'] } }, data: { status: 'WAITING_ACCOUNT' } });
      return a;
    });
    return toAccountDto(saved);
  }

  async adminAccounts(status?: 'PENDING' | 'VERIFIED' | 'REJECTED') {
    const rows = await this.prisma.payoutAccount.findMany({
      where: status ? { status } : {},
      orderBy: { updatedAt: 'desc' },
      take: 200,
      include: {
        provider: { select: { businessName: true, legalName: true, taxId: true, user: { select: { fullName: true, email: true } } } },
        business: { select: { name: true, slug: true, owner: { select: { fullName: true, email: true } } } },
      },
    });
    return rows.map((r) => ({
      ...toAccountDto(r)!,
      owner: r.provider
        ? { kind: 'PROVIDER' as const, name: r.provider.businessName, legalName: r.provider.legalName, taxId: r.provider.taxId, user: r.provider.user }
        : { kind: 'BUSINESS' as const, name: r.business!.name, slug: r.business!.slug, user: r.business!.owner },
    }));
  }

  /** Muestra el número completo solo a la administración, para cotejarlo con el certificado bancario. Queda auditado. */
  async revealAccount(actor: Actor, id: string) {
    const a = await this.prisma.payoutAccount.findUnique({ where: { id } });
    if (!a) throw new NotFoundException('Cuenta no encontrada');
    await this.audit.log({ actorId: actor.id, action: 'PAYOUT_ACCOUNT_REVEALED', entityType: 'PayoutAccount', entityId: id });
    return { accountNumber: open(a.accountNumberEnc), legalId: open(a.legalIdEnc) };
  }

  async reviewAccount(actor: Actor, id: string, input: z.output<typeof payoutAccountReviewSchema>) {
    return this.prisma.$transaction(async (tx) => {
      const a = await tx.payoutAccount.findUnique({ where: { id }, include: { provider: { select: { userId: true } }, business: { select: { ownerId: true, id: true } } } });
      if (!a) throw new NotFoundException('Cuenta no encontrada');
      if (a.status !== 'PENDING') throw new ConflictException('Esta cuenta ya fue revisada');
      await tx.payoutAccount.update({ where: { id }, data: { status: input.decision, reviewNotes: input.notes ?? null, reviewedById: actor.id, reviewedAt: new Date() } });
      if (input.decision === 'VERIFIED') {
        await tx.disbursement.updateMany({
          where: { ...(a.providerId ? { providerId: a.providerId } : { businessId: a.businessId! }), status: 'WAITING_ACCOUNT' },
          data: { status: 'QUEUED', nextAttemptAt: new Date() },
        });
      }
      await this.audit.log({ actorId: actor.id, action: `PAYOUT_ACCOUNT_${input.decision}`, entityType: 'PayoutAccount', entityId: id, metadata: { notes: input.notes } }, tx);
      const userId = a.provider?.userId ?? a.business!.ownerId;
      await this.notifications.notify({
        userId,
        type: 'PAYOUT_ACCOUNT_REVIEWED',
        title: input.decision === 'VERIFIED' ? 'Tu cuenta de cobro quedó verificada' : 'No pudimos verificar tu cuenta de cobro',
        body: input.decision === 'VERIFIED'
          ? `Desde ahora te pagamos a ${a.bankName} ···${a.accountLast4} cada venta aprobada.`
          : (input.notes ?? 'Revisa los datos del titular y vuelve a registrarla.'),
        link: a.providerId ? '/proveedor/cobros' : `/cuenta/negocios/${a.businessId}/cobros`,
      }, tx);
      return { status: input.decision };
    });
  }

  // ------------------------------------------------------------------ Creación (al aprobarse el cobro)
  private reference() {
    return `TC-PG-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString('hex').toUpperCase()}`;
  }

  /** Experiencia pagada: al proveedor le corresponde el subtotal menos la comisión de TravelCol. */
  async queueForBooking(tx: Tx, booking: Booking) {
    if (booking.providerNetCop <= 0) return;
    const release = env().PAYOUT_RELEASE === 'DESPUES_DEL_SERVICIO' ? booking.startsAt : new Date();
    await tx.disbursement.upsert({
      where: { bookingId: booking.id },
      create: {
        reference: this.reference(), providerId: booking.providerId, bookingId: booking.id,
        grossCop: booking.providerNetCop, amountCop: booking.providerNetCop, nextAttemptAt: release,
      },
      update: {},
    });
  }

  /** Hospedaje pagado: al hotel le corresponde el total menos el costo de la pasarela (TravelCol no cobra comisión). */
  async queueForLodging(tx: Tx, booking: LodgingBooking) {
    const fee = gatewayFee(booking.totalCop);
    const release = env().PAYOUT_RELEASE === 'DESPUES_DEL_SERVICIO' ? booking.checkIn : new Date();
    await tx.disbursement.upsert({
      where: { lodgingBookingId: booking.id },
      create: {
        reference: this.reference(), businessId: booking.businessId, lodgingBookingId: booking.id,
        grossCop: booking.totalCop, feeCop: fee, amountCop: booking.totalCop - fee, nextAttemptAt: release,
      },
      update: {},
    });
  }

  // ------------------------------------------------------------------ Worker
  /** Envía los pagos listos y consulta los que están en el banco. Devuelve cuántos cambiaron. */
  async process() {
    let n = 0;
    const due = await this.prisma.disbursement.findMany({
      where: { status: { in: ['QUEUED', 'WAITING_ACCOUNT'] }, nextAttemptAt: { lte: new Date() } },
      orderBy: { createdAt: 'asc' },
      take: 25,
    });
    for (const d of due) n += (await this.dispatch(d).catch((e) => this.fail(d, e))) ? 1 : 0;
    if (this.wompi.configured()) {
      const sent = await this.prisma.disbursement.findMany({ where: { status: 'SENT', nextAttemptAt: { lte: new Date() } }, take: 25 });
      for (const d of sent) n += (await this.poll(d).catch((e) => { this.logger.warn(`Consulta ${d.reference}: ${String(e)}`); return false; })) ? 1 : 0;
    }
    return n;
  }

  private async fail(d: Disbursement, e: unknown) {
    const attempts = d.attempts + 1;
    const msg = String(e instanceof Error ? e.message : e).slice(0, 280);
    await this.prisma.disbursement.update({
      where: { id: d.id },
      data: attempts >= MAX_ATTEMPTS
        ? { status: 'FAILED', attempts, lastError: msg }
        : { attempts, lastError: msg, nextAttemptAt: new Date(Date.now() + RETRY_MS * attempts) },
    });
    if (attempts >= MAX_ATTEMPTS) {
      await this.notifications.notifyAdmins({ type: 'PAYOUT_FAILED', title: `No se pudo enviar el pago ${d.reference}`, body: msg, link: '/admin/pagos-proveedores' });
    }
    return true;
  }

  /** Monto vigente según la fuente (cancelaciones o liquidaciones manuales lo pueden cambiar). */
  private async currentAmount(tx: Tx, d: Disbursement): Promise<{ amount: number; entryIds: string[] } | { cancel: string }> {
    if (d.bookingId) {
      const b = await tx.booking.findUniqueOrThrow({ where: { id: d.bookingId } });
      if (!['CONFIRMED', 'COMPLETED', 'CANCELLED'].includes(b.status)) return { cancel: 'La reserva no está pagada' };
      // Movimientos de esta venta aún no liquidados + deudas de reembolsos de ventas ya pagadas.
      const entries = await tx.ledgerEntry.findMany({
        where: {
          providerId: d.providerId!,
          settlementId: null,
          OR: [
            { bookingId: d.bookingId },
            { type: { in: ['REFUND', 'COMMISSION_REVERSAL', 'ADJUSTMENT'] }, OR: [{ bookingId: null }, { booking: { disbursement: { status: 'PAID' } } }] },
          ],
        },
        select: { id: true, amountCop: true, bookingId: true },
      });
      if (!entries.some((e) => e.bookingId === d.bookingId)) return { cancel: 'Esta venta ya se liquidó por otra vía' };
      const amount = entries.reduce((a, e) => a + e.amountCop, 0);
      if (amount <= 0) return { cancel: 'El saldo quedó compensado con reembolsos' };
      return { amount: Math.min(amount, d.grossCop), entryIds: entries.map((e) => e.id) };
    }
    const lb = await tx.lodgingBooking.findUniqueOrThrow({ where: { id: d.lodgingBookingId! } });
    if (lb.payoutStatus !== 'PENDING') return { cancel: lb.payoutStatus === 'PAID' ? 'Ya se pagó al hotel por otra vía' : 'La reserva no tiene pago pendiente' };
    const retained = lb.totalCop - (lb.refundCop ?? 0);
    const amount = retained - Math.min(d.feeCop, retained);
    if (amount <= 0) return { cancel: 'No queda saldo para el hotel' };
    return { amount, entryIds: [] };
  }

  private async dispatch(d: Disbursement): Promise<boolean> {
    const account = await this.prisma.payoutAccount.findFirst({ where: d.providerId ? { providerId: d.providerId } : { businessId: d.businessId! } });
    if (!account || account.status !== 'VERIFIED') {
      if (d.status !== 'WAITING_ACCOUNT') {
        await this.prisma.disbursement.update({ where: { id: d.id }, data: { status: 'WAITING_ACCOUNT' } });
        await this.remindOwner(d, !account);
        return true;
      }
      await this.prisma.disbursement.update({ where: { id: d.id }, data: { nextAttemptAt: new Date(Date.now() + 6 * 3_600_000) } });
      return false;
    }

    // Reserva el monto y los asientos (liquidación en borrador) antes de llamar al banco.
    const prepared = await this.prisma.$transaction(async (tx) => {
      const locked = await tx.disbursement.updateMany({ where: { id: d.id, status: { in: ['QUEUED', 'WAITING_ACCOUNT'] } }, data: { status: 'SENT', sentAt: new Date() } });
      if (locked.count !== 1) return null;
      const cur = await this.currentAmount(tx, d);
      if ('cancel' in cur) {
        await tx.disbursement.update({ where: { id: d.id }, data: { status: 'CANCELLED', lastError: cur.cancel } });
        return null;
      }
      let settlementId: string | null = null;
      if (d.providerId && cur.entryIds.length) {
        const s = await tx.providerSettlement.create({
          data: {
            providerId: d.providerId, periodEnd: new Date(), grossCop: cur.amount, commissionCop: 0, refundsCop: 0, netCop: cur.amount,
            createdById: await this.systemActor(tx), notes: `Pago automático ${d.reference}`,
          },
        });
        const assigned = await tx.ledgerEntry.updateMany({ where: { id: { in: cur.entryIds }, settlementId: null }, data: { settlementId: s.id } });
        if (assigned.count !== cur.entryIds.length) throw new ConflictException('Los movimientos cambiaron; se reintentará');
        settlementId = s.id;
      }
      const manual = !this.wompi.configured();
      return tx.disbursement.update({
        where: { id: d.id },
        data: {
          amountCop: cur.amount, settlementId, bankName: account.bankName, accountLast4: account.accountLast4,
          ...(manual ? { status: 'MANUAL', sentAt: null } : {}),
        },
      });
    });
    if (!prepared) return true;
    if (prepared.status === 'MANUAL') {
      await this.notifications.notifyAdmins({
        type: 'PAYOUT_MANUAL',
        title: `Transferir $${prepared.amountCop.toLocaleString('es-CO')} (${prepared.reference})`,
        body: `Sin llaves de Wompi Pagos a terceros: transfiere a ${account.bankName} ···${account.accountLast4} y registra la referencia.`,
        link: '/admin/pagos-proveedores',
      });
      return true;
    }

    try {
      const res = await this.wompi.createPayout(prepared.reference, {
        legalIdType: account.legalIdType,
        legalId: open(account.legalIdEnc),
        bankId: await this.wompi.bankId(account.bankCode),
        accountType: account.accountType,
        accountNumber: open(account.accountNumberEnc),
        name: account.holderName,
        email: account.holderEmail,
        personType: account.personType,
        amount: prepared.amountCop * 100,
        reference: prepared.reference,
        description: d.bookingId ? 'Pago de experiencia TravelCol' : 'Pago de hospedaje TravelCol',
      });
      await this.prisma.disbursement.update({
        where: { id: d.id },
        data: { wompiPayoutId: res.payoutId, attempts: { increment: 1 }, nextAttemptAt: new Date(Date.now() + 60_000) },
      });
    } catch (e) {
      // El banco no recibió el lote: se libera la liquidación en borrador y se reintenta.
      await this.release(prepared, 'QUEUED', String(e instanceof Error ? e.message : e));
      return this.fail({ ...prepared, status: 'QUEUED' }, e);
    }
    return true;
  }

  private async poll(d: Disbursement) {
    if (!d.wompiPayoutId) return false;
    const t = await this.wompi.transactionStatus(d.wompiPayoutId);
    if (!t || ['PENDING', 'PROCESSING', 'READY_TO_FILE', 'ADDED_TO_FILE', 'UNKNOWN'].includes(t.status)) {
      await this.prisma.disbursement.update({ where: { id: d.id }, data: { nextAttemptAt: new Date(Date.now() + 5 * 60_000) } });
      return false;
    }
    if (t.status === 'APPROVED') {
      await this.markPaid(d.id, { wompiTxId: t.id });
      return true;
    }
    await this.release(d, 'FAILED', t.failureReason ?? `Wompi: ${t.status}`);
    await this.notifications.notifyAdmins({ type: 'PAYOUT_FAILED', title: `El banco rechazó el pago ${d.reference}`, body: t.failureReason ?? t.status, link: '/admin/pagos-proveedores' });
    return true;
  }

  /** Anula la liquidación en borrador y devuelve los asientos a pendientes. */
  private async release(d: Disbursement, status: 'QUEUED' | 'FAILED', error: string) {
    await this.prisma.$transaction(async (tx) => {
      if (d.settlementId) {
        await tx.ledgerEntry.updateMany({ where: { settlementId: d.settlementId }, data: { settlementId: null } });
        await tx.providerSettlement.update({ where: { id: d.settlementId }, data: { status: 'CANCELLED' } });
      }
      await tx.disbursement.update({ where: { id: d.id }, data: { status, settlementId: null, wompiPayoutId: null, lastError: error.slice(0, 280) } });
    });
  }

  /** Confirma el pago: liquidación pagada, asiento PAYOUT y aviso al dueño. */
  private async markPaid(id: string, extra: { wompiTxId?: string; manualReference?: string; actorId?: string }) {
    await this.prisma.$transaction(async (tx) => {
      const d = await tx.disbursement.findUniqueOrThrow({ where: { id } });
      const ok = await tx.disbursement.updateMany({
        where: { id, status: { in: ['SENT', 'MANUAL'] } },
        data: { status: 'PAID', paidAt: new Date(), wompiTxId: extra.wompiTxId ?? null, manualReference: extra.manualReference ?? null, lastError: null },
      });
      if (ok.count !== 1) throw new ConflictException('Este pago no está pendiente de confirmación');
      const ref = extra.manualReference ?? d.reference;
      let userId: string;
      if (d.providerId) {
        if (d.settlementId) {
          await tx.providerSettlement.update({ where: { id: d.settlementId }, data: { status: 'PAID', payoutReference: ref, paidAt: new Date(), paidById: extra.actorId ?? null } });
          await tx.ledgerEntry.upsert({
            where: { idempotencyKey: `payout:${d.settlementId}` },
            create: { providerId: d.providerId, type: 'PAYOUT', amountCop: -d.amountCop, description: `Pago automático ${d.reference}`, idempotencyKey: `payout:${d.settlementId}`, settlementId: d.settlementId, createdById: extra.actorId ?? null },
            update: {},
          });
        }
        userId = (await tx.providerProfile.findUniqueOrThrow({ where: { id: d.providerId }, select: { userId: true } })).userId;
      } else {
        await tx.lodgingBooking.updateMany({
          where: { id: d.lodgingBookingId!, payoutStatus: 'PENDING' },
          data: { payoutStatus: 'PAID', payoutFeeCop: d.feeCop, payoutCop: d.amountCop, payoutReference: ref, payoutPaidAt: new Date(), payoutById: extra.actorId ?? null },
        });
        userId = (await tx.business.findUniqueOrThrow({ where: { id: d.businessId! }, select: { ownerId: true } })).ownerId;
      }
      await this.audit.log({ actorId: extra.actorId ?? null, action: 'DISBURSEMENT_PAID', entityType: 'Disbursement', entityId: id, metadata: { amountCop: d.amountCop, reference: ref } }, tx);
      await this.notifications.notify({
        userId,
        type: 'PAYOUT_PAID',
        title: `Te pagamos $${d.amountCop.toLocaleString('es-CO')}`,
        body: `Lo enviamos a ${d.bankName ?? 'tu cuenta'} ···${d.accountLast4 ?? ''} (ref. ${ref}).`,
        link: d.providerId ? '/proveedor/cobros' : `/cuenta/negocios/${d.businessId}/cobros`,
      }, tx);
    });
  }

  private async remindOwner(d: Disbursement, missing: boolean) {
    const userId = d.providerId
      ? (await this.prisma.providerProfile.findUniqueOrThrow({ where: { id: d.providerId }, select: { userId: true } })).userId
      : (await this.prisma.business.findUniqueOrThrow({ where: { id: d.businessId! }, select: { ownerId: true } })).ownerId;
    await this.notifications.notify({
      userId,
      type: 'PAYOUT_WAITING_ACCOUNT',
      title: missing ? 'Registra dónde quieres recibir tu dinero' : 'Tu cuenta de cobro está en verificación',
      body: missing
        ? `Tienes $${d.amountCop.toLocaleString('es-CO')} por recibir. Registra tu cuenta bancaria, Nequi o Daviplata para que te lo enviemos.`
        : `Tienes $${d.amountCop.toLocaleString('es-CO')} por recibir; te lo enviamos apenas verifiquemos tu cuenta.`,
      link: d.providerId ? '/proveedor/cobros' : `/cuenta/negocios/${d.businessId}/cobros`,
    });
  }

  /** Las liquidaciones exigen un creador: se usa la primera cuenta administradora (el worker no tiene sesión). */
  private async systemActor(tx: Tx) {
    const admin = await tx.user.findFirst({ where: { role: 'ADMIN' }, orderBy: { createdAt: 'asc' }, select: { id: true } });
    if (!admin) throw new Error('No hay administrador para registrar la liquidación automática');
    return admin.id;
  }

  // ------------------------------------------------------------------ Administración
  async adminList(status?: string) {
    const rows = await this.prisma.disbursement.findMany({
      where: status ? { status: status as Disbursement['status'] } : {},
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: {
        provider: { select: { businessName: true } },
        business: { select: { name: true } },
        booking: { select: { code: true } },
        lodgingBooking: { select: { code: true } },
      },
    });
    return rows.map((r) => ({
      ...toDisbursementDto(r),
      owner: r.provider?.businessName ?? r.business?.name ?? '',
      kind: r.providerId ? ('EXPERIENCIA' as const) : ('HOSPEDAJE' as const),
      bookingCode: r.booking?.code ?? r.lodgingBooking?.code ?? null,
    }));
  }

  /** Registra una transferencia hecha por fuera (sin llaves de Wompi o tras un rechazo). */
  async adminMarkPaid(actor: Actor, id: string, reference: string) {
    const d = await this.prisma.disbursement.findUnique({ where: { id } });
    if (!d) throw new NotFoundException('Pago no encontrado');
    if (d.status !== 'MANUAL') throw new ConflictException('Solo se registran a mano los pagos en transferencia manual');
    await this.markPaid(id, { manualReference: reference, actorId: actor.id });
    return { ok: true };
  }

  async adminRetry(actor: Actor, id: string) {
    const res = await this.prisma.disbursement.updateMany({ where: { id, status: { in: ['FAILED', 'WAITING_ACCOUNT'] } }, data: { status: 'QUEUED', nextAttemptAt: new Date(), attempts: 0, lastError: null } });
    if (res.count !== 1) throw new ConflictException('Este pago no se puede reintentar');
    await this.audit.log({ actorId: actor.id, action: 'DISBURSEMENT_RETRY', entityType: 'Disbursement', entityId: id });
    return { ok: true };
  }

}
