import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { checkInInstant, refundWindowClosesAt, type PayoutAccountInput } from '@travelcol/contracts';
import type { PayoutAccount, PayoutStatus } from '../../generated/prisma/client';
import { PrismaService, type Tx } from '../../common/prisma.service';
import { lodgingSplit } from '../../common/commission';
import { AuditService } from '../../common/audit.service';
import { humanCode } from '../../common/crypto';
import { open, seal } from '../../common/secret-box';
import { env } from '../../config/env';
import { LedgerService } from '../finance/ledger.service';
import { NotificationsService } from '../notifications/notifications.service';
import { WompiPayoutsClient, type WompiBank, type WompiPayoutEvent } from './wompi-payouts.client';

export type PayoutOwner = { kind: 'provider'; userId: string } | { kind: 'business'; userId: string; businessId: string };

/** Lista de respaldo mientras Pagos a terceros no está activo; al enviar se cambia por el id de Wompi. */
const BANCOS_RESPALDO: WompiBank[] = [
  'Bancolombia', 'Nequi', 'Daviplata', 'Davivienda', 'Banco de Bogotá', 'BBVA Colombia', 'Banco de Occidente', 'Banco Popular',
  'Banco AV Villas', 'Banco Caja Social', 'Scotiabank Colpatria', 'Itaú', 'Banco Agrario', 'Banco Falabella', 'Banco Pichincha',
  'Banco GNB Sudameris', 'Bancamía', 'Banco W', 'Lulo Bank', 'Nu Colombia', 'Movii', 'Dale!',
].map((name) => ({ id: `co-${name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`, name }));

const MAX_ATTEMPTS = 5;
const DAY_MS = 86_400_000;

/** Último dígito visible; el resto nunca sale del servidor. */
const mask = (a: PayoutAccount) => ({
  id: a.id,
  method: a.method,
  bankId: a.bankId,
  bankName: a.bankName,
  accountType: a.accountType,
  accountLast4: a.accountLast4,
  holderName: a.holderName,
  legalIdType: a.legalIdType,
  email: a.email,
  status: a.status,
  reviewNotes: a.reviewNotes,
  updatedAt: a.updatedAt.toISOString(),
});

/**
 * Pago directo a negocios y proveedores con Wompi Pagos a terceros.
 *
 * 1. Cada negocio o proveedor registra la cuenta donde recibe (cifrada). Todo cambio vuelve a revisión
 *    de la administración y se avisa por correo al dueño: así una sesión robada no desvía el dinero.
 * 2. Un trabajo periódico crea la transferencia cuando la venta ya es del prestador según PAYOUT_TIMING.
 *    Experiencias: liquidación del proveedor (ventas − comisión − reembolsos). Hospedaje: total − lo
 *    devuelto − costo de la pasarela (sin comisión de TravelCol).
 * 3. Otro trabajo la envía a Wompi con idempotency-key. Wompi confirma con un evento firmado.
 */
@Injectable()
export class PayoutsService {
  private readonly logger = new Logger('Payouts');
  private banksCache: { at: number; list: WompiBank[] } | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly ledger: LedgerService,
    private readonly wompi: WompiPayoutsClient,
  ) {}

  // ------------------------------------------------------------------ Bancos
  async banks(): Promise<WompiBank[]> {
    if (!this.wompi.configured) return BANCOS_RESPALDO;
    if (this.banksCache && Date.now() - this.banksCache.at < 6 * 3_600_000) return this.banksCache.list;
    try {
      const list = await this.wompi.banks();
      if (list.length) this.banksCache = { at: Date.now(), list };
      return list.length ? list : BANCOS_RESPALDO;
    } catch (e) {
      this.logger.warn(`No se pudo leer la lista de bancos de Wompi: ${(e as Error).message}`);
      return this.banksCache?.list ?? BANCOS_RESPALDO;
    }
  }

  // ------------------------------------------------------------------ Cuenta del dueño
  private async ownerWhere(owner: PayoutOwner) {
    if (owner.kind === 'provider') {
      const p = await this.prisma.providerProfile.findUnique({ where: { userId: owner.userId }, select: { id: true } });
      if (!p) throw new ForbiddenException('Primero completa tu perfil de proveedor');
      return { where: { providerId: p.id }, data: { providerId: p.id }, label: 'proveedor' as const };
    }
    const b = await this.prisma.business.findFirst({ where: { id: owner.businessId, ownerId: owner.userId }, select: { id: true } });
    if (!b) throw new NotFoundException('Negocio no encontrado');
    return { where: { businessId: b.id }, data: { businessId: b.id }, label: 'negocio' as const };
  }

  async myAccount(owner: PayoutOwner) {
    const o = await this.ownerWhere(owner);
    const a = await this.prisma.payoutAccount.findFirst({ where: o.where });
    const payouts = await this.prisma.payout.findMany({
      where: { account: o.where },
      orderBy: { createdAt: 'desc' },
      take: 30,
      select: { id: true, reference: true, amountCop: true, feeCop: true, status: true, dueAt: true, sentAt: true, paidAt: true, failureReason: true, createdAt: true, lodgingBooking: { select: { code: true } }, settlement: { select: { grossCop: true, commissionCop: true, refundsCop: true } } },
    });
    return {
      account: a ? mask(a) : null,
      driver: env().PAYOUTS_DRIVER,
      timing: env().PAYOUT_TIMING,
      payouts: payouts.map((p) => ({ ...p, dueAt: p.dueAt.toISOString(), sentAt: p.sentAt?.toISOString() ?? null, paidAt: p.paidAt?.toISOString() ?? null, createdAt: p.createdAt.toISOString() })),
    };
  }

  async saveAccount(owner: PayoutOwner, input: PayoutAccountInput) {
    const o = await this.ownerWhere(owner);
    const banks = await this.banks();
    const bank = banks.find((b) => b.id === input.bankId);
    if (!bank) throw new BadRequestException('Elige un banco de la lista');
    const wallet = input.method !== 'BANK';
    const data = {
      method: input.method,
      bankId: bank.id,
      bankName: bank.name,
      accountType: wallet ? 'AHORROS' : input.accountType,
      accountNumberSealed: seal(input.accountNumber),
      accountLast4: input.accountNumber.slice(-4),
      holderName: input.holderName,
      legalIdType: input.legalIdType,
      legalIdSealed: seal(input.legalId.toUpperCase()),
      email: input.email.toLowerCase(),
      // Todo cambio vuelve a revisión antes de recibir transferencias.
      status: 'PENDING_REVIEW' as const,
      reviewNotes: null,
      reviewedAt: null,
      reviewedById: null,
    };
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: owner.userId }, select: { email: true, fullName: true } });
    const saved = await this.prisma.$transaction(async (tx) => {
      const prev = await tx.payoutAccount.findFirst({ where: o.where, select: { id: true } });
      const a = prev
        ? await tx.payoutAccount.update({ where: { id: prev.id }, data })
        : await tx.payoutAccount.create({ data: { ...data, ...o.data } });
      await this.audit.log({ actorId: owner.userId, action: prev ? 'PAYOUT_ACCOUNT_CHANGED' : 'PAYOUT_ACCOUNT_CREATED', entityType: 'PayoutAccount', entityId: a.id, metadata: { method: a.method, bankName: a.bankName, last4: a.accountLast4 } }, tx);
      await this.notifications.notifyAdmins({ type: 'PAYOUT_ACCOUNT_REVIEW', title: 'Cuenta de pago por revisar', body: `${a.holderName} · ${a.bankName} ****${a.accountLast4}`, link: '/admin/pagos-a-terceros' }, tx);
      // Alerta de seguridad al correo de la cuenta de TravelCol (no al de la cuenta bancaria, que pudo cambiar).
      await this.notifications.queueEmail(user.email, 'PAYOUT_ACCOUNT_CHANGED', 'Cambió la cuenta donde recibes tus pagos', {
        Hola: user.fullName,
        Banco: a.bankName,
        Cuenta: `****${a.accountLast4}`,
        Titular: a.holderName,
        Aviso: 'Si no fuiste tú, cambia tu contraseña y escríbenos desde Contacto de inmediato.',
        link: owner.kind === 'business' ? `/cuenta/negocios/${owner.businessId}` : '/proveedor/finanzas',
      }, tx);
      return a;
    });
    return mask(saved);
  }

  // ------------------------------------------------------------------ Administración
  async adminAccounts(status?: 'PENDING_REVIEW' | 'VERIFIED' | 'REJECTED') {
    const rows = await this.prisma.payoutAccount.findMany({
      where: status ? { status } : {},
      orderBy: { updatedAt: 'desc' },
      take: 200,
      include: { provider: { select: { businessName: true, legalName: true, taxId: true } }, business: { select: { name: true, slug: true } } },
    });
    // La administración ve el documento completo para cotejarlo con el RUT o la cédula; la cuenta sigue enmascarada.
    return rows.map((a) => ({
      ...mask(a),
      legalId: open(a.legalIdSealed),
      owner: a.provider ? { kind: 'provider', name: a.provider.businessName, legalName: a.provider.legalName, taxId: a.provider.taxId } : { kind: 'business', name: a.business?.name ?? '', slug: a.business?.slug ?? '' },
    }));
  }

  async reviewAccount(actorId: string, id: string, decision: 'VERIFY' | 'REJECT', notes?: string) {
    return this.prisma.$transaction(async (tx) => {
      const a = await tx.payoutAccount.findUnique({ where: { id }, include: { provider: { select: { userId: true } }, business: { select: { ownerId: true, id: true } } } });
      if (!a) throw new NotFoundException('Cuenta no encontrada');
      const status = decision === 'VERIFY' ? 'VERIFIED' : 'REJECTED';
      const ok = await tx.payoutAccount.updateMany({ where: { id, updatedAt: a.updatedAt }, data: { status, reviewNotes: notes ?? null, reviewedById: actorId, reviewedAt: new Date() } });
      if (ok.count !== 1) throw new ConflictException('La cuenta cambió mientras la revisabas. Vuelve a abrirla.');
      await this.audit.log({ actorId, action: `PAYOUT_ACCOUNT_${status}`, entityType: 'PayoutAccount', entityId: id, metadata: { notes } }, tx);
      const userId = a.provider?.userId ?? a.business?.ownerId;
      if (userId) {
        await this.notifications.notify({
          userId,
          type: 'PAYOUT_ACCOUNT_REVIEWED',
          title: status === 'VERIFIED' ? 'Tu cuenta de pagos quedó verificada' : 'Revisa tu cuenta de pagos',
          body: status === 'VERIFIED' ? `Desde ahora tus ventas llegan a ${a.bankName} ****${a.accountLast4}.` : (notes ?? 'No pudimos verificarla.'),
          link: a.business ? `/cuenta/negocios/${a.business.id}` : '/proveedor/finanzas',
        }, tx);
      }
      return { ok: true, status };
    });
  }

  async adminPayouts(status?: PayoutStatus) {
    const rows = await this.prisma.payout.findMany({
      where: status ? { status } : {},
      orderBy: { createdAt: 'desc' },
      take: 300,
      include: {
        account: { select: { holderName: true, bankName: true, accountLast4: true, method: true, provider: { select: { businessName: true } }, business: { select: { name: true } } } },
        lodgingBooking: { select: { code: true } },
      },
    });
    return rows.map((p) => ({
      id: p.id,
      reference: p.reference,
      amountCop: p.amountCop,
      feeCop: p.feeCop,
      status: p.status,
      attempts: p.attempts,
      failureReason: p.failureReason,
      dueAt: p.dueAt.toISOString(),
      sentAt: p.sentAt?.toISOString() ?? null,
      paidAt: p.paidAt?.toISOString() ?? null,
      kind: p.lodgingBookingId ? 'LODGING' : 'SETTLEMENT',
      bookingCode: p.lodgingBooking?.code ?? null,
      payee: { name: p.account.provider?.businessName ?? p.account.business?.name ?? p.account.holderName, bankName: p.account.bankName, last4: p.account.accountLast4, method: p.account.method },
    }));
  }

  /** Vuelve a programar una transferencia fallida (p. ej. tras corregir la cuenta). */
  async retry(actorId: string, id: string) {
    const ok = await this.prisma.payout.updateMany({ where: { id, status: 'FAILED' }, data: { status: 'SCHEDULED', attempts: 0, failureReason: null, dueAt: new Date(), wompiPayoutId: null, wompiTransactionId: null } });
    if (ok.count !== 1) throw new ConflictException('Solo se reintentan transferencias fallidas');
    await this.audit.log({ actorId, action: 'PAYOUT_RETRY', entityType: 'Payout', entityId: id });
    return { ok: true };
  }

  /** Con PAYOUTS_DRIVER=disabled la administración transfiere por fuera y registra aquí la referencia. */
  async markPaidManually(actorId: string, id: string, reference: string) {
    const p = await this.prisma.payout.findUnique({ where: { id } });
    if (!p) throw new NotFoundException('Transferencia no encontrada');
    if (p.status !== 'SCHEDULED' && p.status !== 'FAILED') throw new ConflictException('Esta transferencia ya se envió por Wompi o está cerrada');
    await this.prisma.$transaction(async (tx) => {
      const ok = await tx.payout.updateMany({ where: { id, status: { in: ['SCHEDULED', 'FAILED'] } }, data: { status: 'SENT', sentAt: new Date() } });
      if (ok.count !== 1) throw new ConflictException('La transferencia cambió; vuelve a intentarlo');
      await this.settle(tx, id, `MANUAL:${reference}`, actorId);
    });
    return { ok: true };
  }

  // ------------------------------------------------------------------ Programar
  /** Momento desde el que la venta ya es del prestador, según la política elegida. */
  private dueFor(startsAt: Date, policy: Parameters<typeof refundWindowClosesAt>[0], approvedAt: Date): Date {
    switch (env().PAYOUT_TIMING) {
      case 'ON_APPROVAL':
        return approvedAt;
      case 'AFTER_CANCEL_WINDOW':
        return refundWindowClosesAt(policy, startsAt);
      default:
        return new Date(startsAt.getTime() + DAY_MS);
    }
  }

  /** Costo estimado de la pasarela sobre el total cobrado: % + fijo, más IVA. */
  static gatewayFee(totalCop: number) {
    const e = env();
    const base = (totalCop * e.GATEWAY_FEE_BPS) / 10_000 + e.GATEWAY_FEE_FIXED_COP;
    return Math.round(base * (1 + e.GATEWAY_FEE_VAT_BPS / 10_000));
  }

  /** Crea las transferencias que ya vencieron. Idempotente: índices únicos por liquidación y por reserva. */
  async schedule(now = new Date()): Promise<number> {
    let created = 0;

    // Hospedaje: una transferencia por reserva.
    const lodging = await this.prisma.lodgingBooking.findMany({
      where: { payoutStatus: 'PENDING', payout: null, business: { payoutAccount: { status: 'VERIFIED' } } },
      select: { id: true, code: true, checkIn: true, totalCop: true, refundCop: true, commissionBps: true, cancellationPolicy: true, confirmedAt: true, createdAt: true, business: { select: { payoutAccount: { select: { id: true } } } } },
      take: 200,
    });
    for (const b of lodging) {
      const startsAt = checkInInstant(b.checkIn.toISOString().slice(0, 10));
      if (this.dueFor(startsAt, b.cancellationPolicy, b.confirmedAt ?? b.createdAt) > now) continue;
      // Al hotel: lo retenido menos la comisión (0 % con plan pago) y el costo de Wompi.
      const { afterCommission } = lodgingSplit(b);
      const feeCop = Math.min(PayoutsService.gatewayFee(b.totalCop), afterCommission);
      const amountCop = afterCommission - feeCop;
      if (amountCop <= 0 || !b.business.payoutAccount) continue;
      const r = await this.prisma.payout.createMany({ data: [{ reference: `TC-H-${b.code}`, accountId: b.business.payoutAccount.id, lodgingBookingId: b.id, amountCop, feeCop, dueAt: now }], skipDuplicates: true });
      created += r.count;
    }

    // Experiencias: una liquidación por proveedor con lo que ya venció.
    const providers = await this.prisma.providerProfile.findMany({
      where: { payoutAccount: { status: 'VERIFIED' }, ledger: { some: { settlementId: null } } },
      select: { id: true, userId: true, payoutAccount: { select: { id: true } } },
      take: 200,
    });
    for (const p of providers) {
      const entries = await this.prisma.ledgerEntry.findMany({
        where: { providerId: p.id, settlementId: null, type: { in: ['SALE', 'COMMISSION', 'REFUND', 'COMMISSION_REVERSAL', 'ADJUSTMENT'] } },
        select: { id: true, type: true, amountCop: true, createdAt: true, booking: { select: { startsAt: true, cancellationPolicy: true, createdAt: true } } },
      });
      const due = entries.filter((e) => !e.booking || this.dueFor(e.booking.startsAt, e.booking.cancellationPolicy, e.createdAt) <= now);
      const netCop = due.reduce((a, e) => a + e.amountCop, 0);
      if (!due.length || netCop <= 0 || !p.payoutAccount) continue;
      const sum = (types: string[]) => due.filter((e) => types.includes(e.type)).reduce((a, e) => a + e.amountCop, 0);
      const accountId = p.payoutAccount.id;
      await this.prisma.$transaction(async (tx) => {
        const s = await tx.providerSettlement.create({
          data: { providerId: p.id, periodEnd: now, grossCop: sum(['SALE']), commissionCop: -sum(['COMMISSION', 'COMMISSION_REVERSAL']), refundsCop: -sum(['REFUND']), netCop, notes: 'Liquidación automática (Wompi Pagos a terceros)' },
        });
        const assigned = await tx.ledgerEntry.updateMany({ where: { id: { in: due.map((e) => e.id) }, settlementId: null }, data: { settlementId: s.id } });
        if (assigned.count !== due.length) throw new ConflictException('Los asientos cambiaron; se reintenta en la próxima vuelta');
        await tx.payout.create({ data: { reference: `TC-E-${humanCode(10)}`, accountId, settlementId: s.id, amountCop: netCop, dueAt: now } });
        await this.audit.log({ actorId: null, action: 'SETTLEMENT_CREATED', entityType: 'ProviderSettlement', entityId: s.id, metadata: { netCop, entries: due.length, automatic: true } }, tx);
      });
      created++;
    }
    return created;
  }

  // ------------------------------------------------------------------ Enviar
  /** Envía a Wompi las transferencias programadas. Sin Wompi activo, quedan para registro manual. */
  async sendDue(now = new Date()): Promise<number> {
    if (!this.wompi.configured) return 0;
    const due = await this.prisma.payout.findMany({ where: { status: 'SCHEDULED', dueAt: { lte: now }, account: { status: 'VERIFIED' } }, include: { account: true }, take: 20, orderBy: { dueAt: 'asc' } });
    let sent = 0;
    for (const p of due) {
      // Se reserva primero (SCHEDULED → SENT): una cancelación simultánea ya no puede borrarla, y dos workers no la duplican.
      const claimed = await this.prisma.payout.updateMany({ where: { id: p.id, status: 'SCHEDULED' }, data: { status: 'SENT', sentAt: now, attempts: { increment: 1 } } });
      if (claimed.count !== 1) continue;
      try {
        const bankId = await this.resolveBankId(p.account);
        const res = await this.wompi.createPayout(
          p.reference,
          {
            legalIdType: p.account.legalIdType,
            legalId: open(p.account.legalIdSealed),
            bankId,
            accountType: p.account.accountType,
            accountNumber: open(p.account.accountNumberSealed),
            name: p.account.holderName,
            email: p.account.email,
            amountInCents: p.amountCop * 100,
            reference: p.reference,
          },
          // Mismo id en cada reintento: Wompi no duplica el lote dentro de sus 24 h de idempotencia.
          `${p.id}-${p.attempts + 1}`.slice(0, 64),
        );
        await this.prisma.payout.update({ where: { id: p.id }, data: { wompiPayoutId: res.id } });
        sent++;
      } catch (e) {
        const msg = (e as Error).message.slice(0, 300);
        const final = p.attempts + 1 >= MAX_ATTEMPTS;
        await this.prisma.payout.update({ where: { id: p.id }, data: { status: final ? 'FAILED' : 'SCHEDULED', failureReason: msg, dueAt: new Date(now.getTime() + 15 * 60_000 * (p.attempts + 1)) } });
        this.logger.warn(`Transferencia ${p.reference} no enviada: ${msg}`);
        if (final) await this.notifications.notifyAdmins({ type: 'PAYOUT_FAILED', title: 'Transferencia a tercero fallida', body: `${p.reference}: ${msg}`, link: '/admin/pagos-a-terceros' });
      }
    }
    return sent;
  }

  private async resolveBankId(a: PayoutAccount): Promise<string> {
    if (!a.bankId.startsWith('co-')) return a.bankId;
    const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
    const match = (await this.banks()).find((b) => !b.id.startsWith('co-') && norm(b.name).includes(norm(a.bankName)));
    if (!match) throw new Error(`Wompi no tiene el banco «${a.bankName}» en su lista`);
    await this.prisma.payoutAccount.update({ where: { id: a.id }, data: { bankId: match.id } });
    return match.id;
  }

  // ------------------------------------------------------------------ Eventos de Wompi
  async onEvent(event: WompiPayoutEvent, checksum?: string) {
    if (!this.wompi.verifyEvent(event, checksum)) throw new ForbiddenException('Firma no válida');
    const t = event.data?.transaction;
    if (event.event !== 'transaction.updated' || !t?.payoutId) return { ok: true, ignored: true };
    const p = await this.prisma.payout.findUnique({ where: { wompiPayoutId: String(t.payoutId) } });
    if (!p) return { ok: true, ignored: true };
    const status = String(t.status).toUpperCase();
    if (status === 'APPROVED' || status === 'PAID' || status === 'TOTAL_PAYMENT') {
      await this.prisma.$transaction(async (tx) => {
        await tx.payout.update({ where: { id: p.id }, data: { wompiTransactionId: String(t.id) } });
        await this.settle(tx, p.id, String(t.id), null);
      });
    } else if (status === 'FAILED' || status === 'REJECTED' || status === 'CANCELLED') {
      const reason = [t.failureReason?.code, t.failureReason?.message].filter(Boolean).join(': ').slice(0, 300) || 'Wompi rechazó la transferencia';
      const ok = await this.prisma.payout.updateMany({ where: { id: p.id, status: 'SENT' }, data: { status: 'FAILED', failureReason: reason, wompiTransactionId: String(t.id) } });
      if (ok.count === 1) {
        await this.notifications.notifyAdmins({ type: 'PAYOUT_FAILED', title: 'Wompi rechazó una transferencia', body: `${p.reference}: ${reason}`, link: '/admin/pagos-a-terceros' });
        const owner = await this.prisma.payoutAccount.findUnique({ where: { id: p.accountId }, select: { provider: { select: { userId: true } }, business: { select: { ownerId: true, id: true } } } });
        const userId = owner?.provider?.userId ?? owner?.business?.ownerId;
        if (userId) await this.notifications.notify({ userId, type: 'PAYOUT_FAILED', title: 'No pudimos transferirte una venta', body: `Revisa los datos de tu cuenta de pagos. Motivo: ${reason}`, link: owner?.business ? `/cuenta/negocios/${owner.business.id}` : '/proveedor/finanzas' });
      }
    }
    return { ok: true };
  }

  /** Marca pagada la transferencia y cierra lo que paga (liquidación o reserva). Idempotente. */
  private async settle(tx: Tx, payoutId: string, reference: string, actorId: string | null) {
    const now = new Date();
    const ok = await tx.payout.updateMany({ where: { id: payoutId, status: 'SENT' }, data: { status: 'PAID', paidAt: now } });
    if (ok.count !== 1) return;
    const p = await tx.payout.findUniqueOrThrow({ where: { id: payoutId }, include: { settlement: { include: { provider: { select: { userId: true } } } }, lodgingBooking: { include: { business: { select: { ownerId: true } } } } } });
    if (p.settlement) {
      await tx.providerSettlement.updateMany({ where: { id: p.settlement.id, status: 'DRAFT' }, data: { status: 'PAID', payoutReference: reference.slice(0, 120), paidAt: now, paidById: actorId } });
      await this.ledger.recordPayout(tx, p.settlement.providerId, p.settlement.id, p.settlement.netCop, actorId);
      await this.notifications.notify({ userId: p.settlement.provider.userId, type: 'SETTLEMENT_PAID', title: 'Te transferimos tus ventas', body: `$${p.amountCop.toLocaleString('es-CO')} a tu cuenta (ref. ${p.reference}).`, link: '/proveedor/finanzas' }, tx);
    }
    if (p.lodgingBooking) {
      const b = p.lodgingBooking;
      await tx.lodgingBooking.updateMany({ where: { id: b.id, payoutStatus: 'PENDING' }, data: { payoutStatus: 'PAID', payoutFeeCop: p.feeCop, payoutCop: p.amountCop, commissionCop: lodgingSplit(b).commissionCop, payoutReference: p.reference, payoutPaidAt: now, payoutById: actorId } });
      await this.notifications.notify({ userId: b.business.ownerId, type: 'LODGING_PAYOUT', title: 'Te transferimos una reserva', body: `${b.code}: $${p.amountCop.toLocaleString('es-CO')} (ref. ${p.reference})`, link: `/cuenta/negocios/${b.businessId}/hospedaje` }, tx);
    }
    await this.audit.log({ actorId, action: 'PAYOUT_PAID', entityType: 'Payout', entityId: payoutId, metadata: { reference, amountCop: p.amountCop } }, tx);
  }

  /**
   * Antes de cancelar una reserva de hospedaje o registrar su liquidación a mano: si su transferencia
   * aún no salió, se retira (el trabajo la recrea con el valor nuevo); si ya salió, no se puede.
   */
  static async releaseLodgingPayout(tx: Tx, lodgingBookingId: string) {
    const p = await tx.payout.findUnique({ where: { lodgingBookingId }, select: { id: true, status: true } });
    if (!p || p.status === 'CANCELLED') return;
    if (p.status === 'SCHEDULED' || p.status === 'FAILED') {
      const del = await tx.payout.deleteMany({ where: { id: p.id, status: { in: ['SCHEDULED', 'FAILED'] } } });
      if (del.count === 1) return;
    }
    throw new ConflictException('El pago de esta reserva ya se transfirió al hotel. Escríbenos desde Contacto para revisarla.');
  }
}
