/**
 * Actividad de DEMOSTRACIÓN para que los paneles de cada rol tengan historia que mostrar:
 * viajeros, reservas de experiencias y hospedaje de los últimos seis meses, pagos, comisiones,
 * liquidaciones, reseñas, PQR, reportes, mensajes y cuotas de suscripción pasadas.
 *
 * Todo queda marcado como demostración (correos *.demo@travelcol.local, códigos con "DEMO",
 * textos "(demostración)"). Es idempotente: si ya existe una reserva TC-DEMO no hace nada.
 * Usa un generador pseudoaleatorio con semilla fija para que cada base quede igual.
 */
import type { createPrismaClient } from '../src/common/prisma-client.factory';

type Prisma = ReturnType<typeof createPrismaClient>;

const DAY = 86_400_000;
const COMMISSION_BPS = 1200;

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ymdBogota = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(d);
const atBogota = (ymd: string, hour: number) => new Date(`${ymd}T${String(hour).padStart(2, '0')}:00:00-05:00`);
const pad = (n: number, w = 5) => String(n).padStart(w, '0');
/** Costo aproximado de Wompi: 2,65 % + $700, más IVA. */
const wompiFee = (total: number) => Math.round((total * 0.0265 + 700) * 1.19);

const TRAVELERS = [
  'Laura Gómez', 'Andrés Rodríguez', 'Valentina Herrera', 'Camilo Martínez', 'Daniela Castro', 'Santiago López',
  'Mariana Rojas', 'Julián Moreno', 'Paula Jiménez', 'Felipe Vargas', 'Natalia Ruiz', 'Sebastián Torres',
];

const SERVICE_REVIEWS: Array<[number, string]> = [
  [5, 'El guía conoce cada rincón del camino y nos explicó la historia del trapiche. Volveríamos sin dudarlo.'],
  [5, 'Muy bien organizado, puntuales y con buen ritmo para ir con niños.'],
  [4, 'La cascada es espectacular. Recomiendo llevar zapatos que se puedan mojar.'],
  [5, 'La mejor parte del puente festivo. El almuerzo típico al final fue un plus.'],
  [4, 'Buena experiencia; el punto de encuentro podría estar mejor señalizado.'],
  [5, 'Atención muy cálida y todo tal como lo describían.'],
  [3, 'Bonito recorrido, aunque el grupo era grande y se hizo lento.'],
  [5, 'Vale cada peso. Las fotos no le hacen justicia al paisaje.'],
];

const BUSINESS_REVIEWS: Array<[string, number, string]> = [
  ['demo-hotel-mirador-del-rio', 5, 'Desayuno delicioso y la piscina siempre limpia. El personal muy atento.'],
  ['demo-hotel-mirador-del-rio', 4, 'Habitación cómoda y fresca; el wifi falla un poco en las noches.'],
  ['demo-hotel-hacienda-los-naranjos', 5, 'La casona es preciosa y el café de la finca, una delicia.'],
  ['demo-hotel-hacienda-los-naranjos', 5, 'Tranquilidad total entre cafetales. Ideal para desconectarse.'],
  ['demo-restaurante-el-fogon-de-la-laguna', 4, 'Trucha muy fresca y buena sazón; los domingos hay que esperar.'],
  ['demo-restaurante-el-fogon-de-la-laguna', 5, 'El sancocho a la leña es de otro nivel.'],
  ['demo-drogueria-salud-villeta', 5, 'Domicilio rapidísimo hasta la finca.'],
  ['demo-supermercado-la-economia', 4, 'Tienen de todo para el asado y buenos precios.'],
  ['demo-tienda-dona-rosa', 5, 'Doña Rosa es un amor; la panela de la región, muy buena.'],
  ['demo-panaderia-el-trigal', 5, 'Las almojábanas salen calientes todo el día.'],
];

export async function seedDemoActivity(prisma: Prisma, demoPw: string) {
  if (await prisma.booking.findFirst({ where: { code: { startsWith: 'TC-DEMO' } }, select: { id: true } })) return;
  const rand = mulberry32(20261208);
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)]!;
  const between = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1));
  const now = Date.now();

  const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' }, select: { id: true } });
  const turista = await prisma.user.findUnique({ where: { email: 'turista.demo@travelcol.local' }, select: { id: true } });
  const owner = await prisma.user.findUnique({ where: { email: 'negocios.demo@travelcol.local' }, select: { id: true } });
  const provider = await prisma.providerProfile.findUnique({ where: { slug: 'experiencias-villeta-demo' }, select: { id: true, userId: true } });
  if (!admin || !turista || !owner || !provider) return;

  // ---- Viajeros de demostración, registrados a lo largo de seis meses ----
  const travelerIds: string[] = [];
  for (const [i, name] of TRAVELERS.entries()) {
    const email = `viajero${pad(i + 1, 2)}.demo@travelcol.local`;
    const createdAt = new Date(now - Math.round((175 * (TRAVELERS.length - i)) / TRAVELERS.length) * DAY);
    const u = await prisma.user.upsert({
      where: { email },
      create: { email, passwordHash: demoPw, fullName: `${name} (demo)`, role: 'TOURIST', emailVerifiedAt: createdAt, createdAt, lastLoginAt: new Date(now - between(0, 20) * DAY) },
      update: {},
    });
    travelerIds.push(u.id);
  }
  const allTravelers = [turista.id, ...travelerIds];

  // ---- Reservas de experiencias ----
  const services = await prisma.tourismService.findMany({
    where: { providerId: provider.id, status: 'PUBLISHED' },
    select: { id: true, title: true, priceCop: true, cancellationPolicy: true, durationMinutes: true, maxParticipantsPerBooking: true },
    orderBy: { createdAt: 'asc' },
  });
  if (!services.length) return;
  // Popularidad desigual: las primeras experiencias se venden más.
  const weighted = services.flatMap((s, i) => Array.from({ length: Math.max(1, services.length - i) }, () => s));
  const serviceHour = new Map<string, number>();
  for (const s of services) {
    const slot = await prisma.serviceAvailability.findFirst({ where: { serviceId: s.id }, select: { startsAt: true } });
    serviceHour.set(s.id, slot ? Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Bogota', hour: 'numeric', hour12: false }).format(slot.startsAt)) : 8);
  }

  type Plan = { daysFromNow: number; userId: string; status: 'COMPLETED' | 'CONFIRMED' | 'CANCELLED' | 'EXPIRED' | 'PENDING_PAYMENT'; refund?: boolean; attention?: boolean };
  const plans: Plan[] = [];
  for (let i = 0; i < 96; i++) {
    // Más actividad en los meses recientes (crecimiento) y en diciembre.
    const daysAgo = Math.floor(178 * (1 - Math.sqrt(rand()))) + 2;
    const r = rand();
    plans.push({ daysFromNow: -daysAgo, userId: pick(allTravelers), status: r < 0.88 ? 'COMPLETED' : r < 0.94 ? 'CANCELLED' : 'EXPIRED' });
  }
  for (let i = 0; i < 14; i++) plans.push({ daysFromNow: between(1, 40), userId: pick(allTravelers), status: 'CONFIRMED' });
  // Historia propia de la cuenta turista demo.
  plans.push(
    { daysFromNow: -120, userId: turista.id, status: 'COMPLETED' },
    { daysFromNow: -64, userId: turista.id, status: 'COMPLETED' },
    { daysFromNow: -21, userId: turista.id, status: 'COMPLETED' },
    { daysFromNow: 6, userId: turista.id, status: 'CONFIRMED' },
    { daysFromNow: 19, userId: turista.id, status: 'CONFIRMED' },
    { daysFromNow: 12, userId: travelerIds[2]!, status: 'CANCELLED', refund: true },
    { daysFromNow: 9, userId: travelerIds[5]!, status: 'CONFIRMED', attention: true },
    { daysFromNow: 15, userId: travelerIds[7]!, status: 'PENDING_PAYMENT' },
  );
  plans.sort((a, b) => a.daysFromNow - b.daysFromNow);

  const methods = ['CARD', 'CARD', 'NEQUI', 'PSE', 'DAVIPLATA', 'BANCOLOMBIA_TRANSFER'];
  const monthKey = (d: Date) => ymdBogota(d).slice(0, 7);
  const currentMonth = monthKey(new Date(now));
  type Sale = { bookingId: string; paymentId: string; code: string; participants: number; subtotal: number; commission: number; confirmedAt: Date; month: string };
  const sales: Sale[] = [];
  let reviewIdx = 0;

  for (const [i, p] of plans.entries()) {
    const s = pick(weighted);
    const day = ymdBogota(new Date(now + p.daysFromNow * DAY));
    const startsAt = atBogota(day, serviceHour.get(s.id) ?? 8);
    const participants = Math.min(s.maxParticipantsPerBooking, pick([1, 2, 2, 2, 3, 4, 4, 5]));
    const subtotal = s.priceCop * participants;
    const commission = Math.floor((subtotal * COMMISSION_BPS) / 10_000);
    const createdAt = new Date(Math.min(startsAt.getTime() - between(2, 20) * DAY, now - between(0, 3) * 3_600_000));
    const paid = p.status === 'COMPLETED' || p.status === 'CONFIRMED' || p.refund;
    const confirmedAt = paid ? new Date(createdAt.getTime() + between(3, 40) * 60_000) : null;

    let slot = await prisma.serviceAvailability.findUnique({ where: { serviceId_startsAt: { serviceId: s.id, startsAt } } });
    if (!slot) slot = await prisma.serviceAvailability.create({ data: { serviceId: s.id, startsAt, capacity: 12, createdAt } });
    const holds = p.status === 'COMPLETED' || p.status === 'CONFIRMED' || p.status === 'PENDING_PAYMENT';
    if (holds && slot.reservedCount + participants > slot.capacity) continue;
    if (holds) await prisma.serviceAvailability.update({ where: { id: slot.id }, data: { reservedCount: { increment: participants } } });

    const code = `TC-DEMO${pad(i + 1)}`;
    const booking = await prisma.booking.create({
      data: {
        code, userId: p.userId, serviceId: s.id, providerId: provider.id, availabilityId: slot.id, status: p.status,
        participantsCount: participants, serviceTitle: s.title, startsAt, unitPriceCop: s.priceCop, subtotalCop: subtotal, feesCop: 0,
        totalCop: subtotal, commissionBps: COMMISSION_BPS, commissionCop: commission, providerNetCop: subtotal - commission,
        cancellationPolicy: s.cancellationPolicy, contactPhone: '+573000000000', createdAt, confirmedAt,
        holdExpiresAt: p.status === 'PENDING_PAYMENT' ? new Date(now + 20 * 60_000) : null,
        cancelledAt: p.status === 'CANCELLED' ? new Date(Math.min(now - 3_600_000, createdAt.getTime() + 2 * DAY)) : null,
        cancelReason: p.status === 'CANCELLED' ? (p.refund ? 'El viajero canceló por cambio de planes (demostración).' : 'Pago no completado (demostración).') : null,
        needsAttention: p.attention ?? false,
        participants: { create: Array.from({ length: participants }, (_, k) => ({ fullName: k === 0 ? 'Titular de la reserva (demo)' : `Acompañante ${k} (demo)` })) },
        statusHistory: {
          create: [
            { toStatus: 'PENDING_PAYMENT', createdAt },
            ...(confirmedAt ? [{ fromStatus: 'PENDING_PAYMENT' as const, toStatus: 'CONFIRMED' as const, createdAt: confirmedAt }] : []),
            ...(p.status === 'COMPLETED' ? [{ fromStatus: 'CONFIRMED' as const, toStatus: 'COMPLETED' as const, createdAt: new Date(startsAt.getTime() + s.durationMinutes * 60_000) }] : []),
            ...(p.status === 'CANCELLED' || p.status === 'EXPIRED' ? [{ fromStatus: (paid ? 'CONFIRMED' : 'PENDING_PAYMENT') as 'CONFIRMED' | 'PENDING_PAYMENT', toStatus: p.status, createdAt: new Date(createdAt.getTime() + DAY) }] : []),
          ],
        },
      },
    });
    if (p.status === 'PENDING_PAYMENT') continue;
    const payment = await prisma.payment.create({
      data: {
        bookingId: booking.id, reference: `DEMO-PAY-${pad(i + 1)}`, environment: 'SANDBOX', amountInCents: BigInt(subtotal * 100),
        status: paid ? 'APPROVED' : 'DECLINED', paymentMethodType: pick(methods), providerTransactionId: `demo-tx-${pad(i + 1)}`,
        statusMessage: paid ? null : 'Transacción rechazada por la entidad (demostración)',
        approvedAt: confirmedAt, lastEventAt: confirmedAt ?? new Date(createdAt.getTime() + 15 * 60_000), createdAt,
      },
    });
    if (!paid || !confirmedAt) continue;
    sales.push({ bookingId: booking.id, paymentId: payment.id, code, participants, subtotal, commission, confirmedAt, month: monthKey(startsAt) });
    if (p.refund) {
      await prisma.refund.create({
        data: { bookingId: booking.id, paymentId: payment.id, amountCop: Math.floor(subtotal / 2), refundPercent: 50, status: 'REQUESTED', reason: 'Cancelación del viajero dentro de la política moderada (demostración).', requestedById: p.userId, createdAt: new Date(now - 5 * 3_600_000) },
      });
    }
    if (p.status === 'COMPLETED' && rand() < 0.62) {
      const [rating, comment] = SERVICE_REVIEWS[reviewIdx++ % SERVICE_REVIEWS.length]!;
      await prisma.review.create({
        data: { bookingId: booking.id, userId: p.userId, serviceId: s.id, rating, comment: `${comment} (Reseña de demostración)`, createdAt: new Date(Math.min(now, startsAt.getTime() + between(1, 4) * DAY)) },
      });
    }
  }

  // ---- Libro de movimientos y liquidaciones mensuales ----
  const months = [...new Set(sales.map((s) => s.month))].sort();
  for (const m of months) {
    const items = sales.filter((s) => s.month === m);
    let settlementId: string | undefined;
    if (m < currentMonth) {
      const gross = items.reduce((a, s) => a + s.subtotal, 0);
      const comm = items.reduce((a, s) => a + s.commission, 0);
      const [y, mo] = m.split('-').map(Number) as [number, number];
      const lastDay = new Date(Date.UTC(y, mo, 0)).getUTCDate();
      const periodEnd = new Date(`${m}-${String(lastDay).padStart(2, '0')}T23:59:59.999-05:00`);
      const paidAt = new Date(periodEnd.getTime() + 4 * DAY);
      const settlement = await prisma.providerSettlement.create({
        data: {
          providerId: provider.id, periodEnd, grossCop: gross, commissionCop: comm, refundsCop: 0, netCop: gross - comm, status: 'PAID',
          payoutReference: `DEMO-TRANSF-${m.replace('-', '')}`, notes: 'Liquidación de demostración', createdById: admin.id, paidById: admin.id, paidAt, createdAt: new Date(periodEnd.getTime() + 2 * DAY),
        },
      });
      settlementId = settlement.id;
      await prisma.ledgerEntry.create({
        data: { providerId: provider.id, type: 'PAYOUT', amountCop: -(gross - comm), description: 'Pago de liquidación al proveedor', idempotencyKey: `payout:${settlement.id}`, settlementId, createdById: admin.id, createdAt: paidAt },
      });
    }
    for (const s of items) {
      await prisma.ledgerEntry.createMany({
        data: [
          { providerId: provider.id, type: 'SALE', amountCop: s.subtotal, description: `Venta ${s.code} (${s.participants} pers.)`, idempotencyKey: `sale:${s.bookingId}`, bookingId: s.bookingId, paymentId: s.paymentId, settlementId, createdAt: s.confirmedAt },
          { providerId: provider.id, type: 'COMMISSION', amountCop: -s.commission, description: `Comisión TravelCol ${(COMMISSION_BPS / 100).toFixed(2)} % · ${s.code}`, idempotencyKey: `commission:${s.bookingId}`, bookingId: s.bookingId, paymentId: s.paymentId, settlementId, createdAt: s.confirmedAt },
        ],
      });
    }
  }

  // ---- Hospedaje: estadías pasadas y próximas en los hoteles demo ----
  const rooms = await prisma.lodgingRoom.findMany({ where: { business: { isDemo: true } }, include: { business: { select: { id: true, name: true, lodgingCancellationPolicy: true } } } });
  if (rooms.length) {
    const stays: Array<{ daysFromNow: number; userId: string }> = [];
    for (let i = 0; i < 34; i++) stays.push({ daysFromNow: -(Math.floor(176 * (1 - Math.sqrt(rand()))) + 4), userId: pick(allTravelers) });
    for (let i = 0; i < 7; i++) stays.push({ daysFromNow: between(3, 45), userId: pick(allTravelers) });
    stays.push({ daysFromNow: -45, userId: turista.id }, { daysFromNow: 24, userId: turista.id });
    stays.sort((a, b) => a.daysFromNow - b.daysFromNow);
    const pastCount = stays.filter((s) => s.daysFromNow < 0).length;
    let pastSeen = 0;
    for (const [i, st] of stays.entries()) {
      const room = pick(rooms);
      const nights = pick([1, 2, 2, 2, 3]);
      const inDate = new Date(now + st.daysFromNow * DAY);
      const nightly = Array.from({ length: nights }, (_, k) => {
        const d = new Date(inDate.getTime() + k * DAY);
        const dow = new Date(`${ymdBogota(d)}T12:00:00Z`).getUTCDay();
        return { date: ymdBogota(d), priceCop: dow === 5 || dow === 6 ? Math.round((room.basePriceCop * 1.15) / 1000) * 1000 : room.basePriceCop };
      });
      const total = nightly.reduce((a, n) => a + n.priceCop, 0);
      const future = st.daysFromNow > 0;
      if (future) {
        let fits = true;
        for (const n of nightly) {
          const night = await prisma.lodgingNight.findUnique({ where: { roomId_date: { roomId: room.id, date: new Date(`${n.date}T00:00:00Z`) } } });
          if ((night?.reservedUnits ?? 0) >= room.units || night?.closed) fits = false;
        }
        if (!fits) continue;
        for (const n of nightly) {
          await prisma.lodgingNight.upsert({ where: { roomId_date: { roomId: room.id, date: new Date(`${n.date}T00:00:00Z`) } }, create: { roomId: room.id, date: new Date(`${n.date}T00:00:00Z`), reservedUnits: 1 }, update: { reservedUnits: { increment: 1 } } });
        }
      } else pastSeen++;
      const createdAt = new Date(Math.min(inDate.getTime() - between(3, 25) * DAY, now - 2 * 3_600_000));
      const confirmedAt = new Date(createdAt.getTime() + between(4, 30) * 60_000);
      // Las tres últimas estadías terminadas siguen pendientes de transferir al hotel.
      const payoutPaid = !future && pastSeen <= pastCount - 3;
      const fee = wompiFee(total);
      const checkIn = new Date(`${nightly[0]!.date}T00:00:00Z`);
      const lb = await prisma.lodgingBooking.create({
        data: {
          code: `HS-DEMO${pad(i + 1)}`, userId: st.userId, businessId: room.business.id, roomId: room.id, status: future ? 'CONFIRMED' : 'COMPLETED',
          checkIn, checkOut: new Date(checkIn.getTime() + nights * DAY), nights, guests: Math.min(room.maxGuests, pick([2, 2, 2, 3, 4])),
          roomName: room.name, businessName: room.business.name, nightlyPrices: nightly, totalCop: total, contactPhone: '+573000000000',
          confirmedAt, createdAt, cancellationPolicy: room.business.lodgingCancellationPolicy,
          payoutStatus: payoutPaid ? 'PAID' : 'PENDING', payoutFeeCop: payoutPaid ? fee : null, payoutCop: payoutPaid ? total - fee : null,
          payoutReference: payoutPaid ? `DEMO-HOTEL-${pad(i + 1)}` : null,
          payoutPaidAt: payoutPaid ? new Date(Math.min(now, checkIn.getTime() + (nights + 3) * DAY)) : null, payoutById: payoutPaid ? admin.id : null,
        },
      });
      await prisma.lodgingPayment.create({
        data: { bookingId: lb.id, reference: `DEMO-HS-${pad(i + 1)}`, environment: 'SANDBOX', amountInCents: BigInt(total * 100), status: 'APPROVED', paymentMethodType: pick(methods), providerTransactionId: `demo-hs-tx-${pad(i + 1)}`, approvedAt: confirmedAt, lastEventAt: confirmedAt, createdAt },
      });
    }
  }

  // ---- Historial de cuotas de suscripción (meses anteriores pagados) ----
  const paidInvoices = await prisma.businessInvoice.findMany({ where: { status: 'PAID', business: { isDemo: true } }, orderBy: { createdAt: 'asc' } });
  for (const [bi, inv] of paidInvoices.entries()) {
    const months = 2 + (bi % 4);
    for (let k = 1; k <= months; k++) {
      const periodStart = new Date(inv.periodStart.getTime() - k * 30 * DAY);
      const paidAt = new Date(periodStart.getTime() + between(0, 4) * DAY + 3_600_000);
      await prisma.businessInvoice.upsert({
        where: { businessId_periodStart: { businessId: inv.businessId, periodStart } },
        create: {
          code: `NG-H${pad(bi, 2)}${pad(k, 2)}DEMO`, businessId: inv.businessId, planId: inv.planId, amountCop: inv.amountCop, periodStart,
          periodEnd: new Date(periodStart.getTime() + 30 * DAY), dueAt: new Date(periodStart.getTime() + 5 * DAY), status: 'PAID', paidAt,
          paymentMethod: pick(['TRANSFERENCIA', 'WOMPI', 'DAVIPLATA']), paymentReference: 'DEMO-CUOTA', createdAt: periodStart,
        },
        update: {},
      });
    }
  }

  // ---- Reseñas de negocios de otros viajeros ----
  const touched = new Set<string>();
  for (const [i, [slug, rating, comment]] of BUSINESS_REVIEWS.entries()) {
    const b = await prisma.business.findUnique({ where: { slug }, select: { id: true } });
    const userId = travelerIds[i % travelerIds.length]!;
    if (!b) continue;
    const exists = await prisma.businessReview.findUnique({ where: { businessId_userId: { businessId: b.id, userId } } });
    if (exists) continue;
    await prisma.businessReview.create({ data: { businessId: b.id, userId, rating, comment: `${comment} (Reseña de demostración)`, createdAt: new Date(now - between(2, 150) * DAY) } });
    touched.add(b.id);
  }
  for (const id of touched) {
    const agg = await prisma.businessReview.aggregate({ where: { businessId: id, status: 'PUBLISHED' }, _avg: { rating: true }, _count: true });
    await prisma.business.update({ where: { id }, data: { ratingAvg: (agg._avg.rating ?? 0).toFixed(2), ratingCount: agg._count } });
  }

  // ---- Mensajes de viajeros a los negocios (algunos sin responder) ----
  const convs: Array<[string, number, string, string | null]> = [
    ['demo-hotel-mirador-del-rio', 1, '¿Tienen disponibilidad para 4 personas el puente de Reyes? Viajamos con dos niños.', null],
    ['demo-hotel-hacienda-los-naranjos', 4, 'Buenas tardes, ¿se admiten mascotas pequeñas en la casona?', 'Sí, recibimos mascotas pequeñas sin costo adicional.'],
    ['demo-restaurante-el-fogon-de-la-laguna', 6, '¿Abren el lunes festivo? Somos un grupo de 10.', null],
    ['demo-drogueria-salud-villeta', 8, '¿Hacen domicilio a la vereda Bagazal?', 'Claro, el domicilio a Bagazal vale $5.000.'],
  ];
  for (const [slug, ti, ask, answer] of convs) {
    const b = await prisma.business.findUnique({ where: { slug }, select: { id: true, ownerId: true } });
    const travelerId = travelerIds[ti]!;
    if (!b) continue;
    const t0 = new Date(now - between(3, 60) * 3_600_000);
    const t1 = answer ? new Date(t0.getTime() + between(10, 90) * 60_000) : null;
    const conv = await prisma.businessConversation.upsert({
      where: { businessId_travelerId: { businessId: b.id, travelerId } },
      create: {
        businessId: b.id, travelerId, createdAt: t0, firstTravelerMessageAt: t0, firstOwnerReplyAt: t1, lastMessageAt: t1 ?? t0,
        lastMessagePreview: (answer ?? ask).slice(0, 140), travelerReadAt: t1 ? null : t0, ownerReadAt: t1,
      },
      update: {},
    });
    await prisma.businessMessage.createMany({
      data: [
        { conversationId: conv.id, senderId: travelerId, fromOwner: false, body: `${ask} (Mensaje de demostración)`, createdAt: t0 },
        ...(answer && t1 ? [{ conversationId: conv.id, senderId: b.ownerId, fromOwner: true, body: answer, createdAt: t1 }] : []),
      ],
    });
  }

  // ---- PQR, reportes de negocios y solicitudes de proveedor ----
  const tickets: Array<['PETICION' | 'QUEJA' | 'RECLAMO' | 'SUGERENCIA' | 'DATOS_PERSONALES', 'OPEN' | 'IN_PROGRESS' | 'CLOSED', string, number]> = [
    ['RECLAMO', 'OPEN', 'No me llegó el correo de confirmación de la reserva', 0.3],
    ['PETICION', 'OPEN', '¿Puedo cambiar la fecha de mi caminata?', 0.8],
    ['QUEJA', 'OPEN', 'El punto de encuentro no estaba bien señalizado', 2],
    ['DATOS_PERSONALES', 'IN_PROGRESS', 'Solicito actualizar mi número de teléfono', 3],
    ['RECLAMO', 'IN_PROGRESS', 'Me cobraron dos veces la reserva', 4],
    ['SUGERENCIA', 'CLOSED', 'Sería útil filtrar experiencias aptas para mascotas', 12],
    ['PETICION', 'CLOSED', 'Factura electrónica de mi compra', 20],
    ['QUEJA', 'CLOSED', 'El hotel no tenía agua caliente', 34],
  ];
  for (const [i, [type, status, subject, daysAgo]] of tickets.entries()) {
    const radicado = `PQR-DEMO-${pad(i + 1, 3)}`;
    if (await prisma.supportTicket.findUnique({ where: { radicado } })) continue;
    const userId = travelerIds[(i * 3) % travelerIds.length]!;
    const createdAt = new Date(now - daysAgo * DAY);
    await prisma.supportTicket.create({
      data: {
        radicado, userId, fullName: `${TRAVELERS[(i * 3) % TRAVELERS.length]} (demo)`, email: `viajero${pad(((i * 3) % TRAVELERS.length) + 1, 2)}.demo@travelcol.local`,
        type, subject, message: `${subject}. (PQR de demostración)`, status, createdAt,
        response: status === 'CLOSED' ? 'Gracias por escribirnos. Revisamos tu caso y quedó resuelto. (Respuesta de demostración)' : null,
        closedAt: status === 'CLOSED' ? new Date(createdAt.getTime() + 2 * DAY) : null,
      },
    });
  }
  const reports: Array<[string, 'WRONG_INFO' | 'CLOSED' | 'OVERCHARGE', 'OPEN' | 'RESOLVED', string]> = [
    ['demo-cafe-de-la-plaza', 'CLOSED', 'OPEN', 'Fui el domingo y estaba cerrado aunque el horario dice que abre.'],
    ['demo-licorera-la-cosecha', 'WRONG_INFO', 'OPEN', 'El teléfono publicado no contesta.'],
    ['demo-supermercado-la-economia', 'OVERCHARGE', 'RESOLVED', 'Me cobraron un precio distinto al de la góndola.'],
  ];
  for (const [i, [slug, reason, status, details]] of reports.entries()) {
    const b = await prisma.business.findUnique({ where: { slug }, select: { id: true } });
    if (!b) continue;
    await prisma.businessReport.create({
      data: {
        businessId: b.id, reporterId: travelerIds[i + 3]!, reason, status, details: `${details} (Reporte de demostración)`, createdAt: new Date(now - (i + 1) * 2 * DAY),
        resolutionNote: status === 'RESOLVED' ? 'Se contactó al comercio y corrigió el precio. (demostración)' : null,
        resolvedById: status === 'RESOLVED' ? admin.id : null, resolvedAt: status === 'RESOLVED' ? new Date(now - DAY) : null,
      },
    });
  }
  const dest = await prisma.destination.findMany({ select: { id: true, slug: true } });
  const apps: Array<[number, string, string]> = [
    [9, 'Aventura Gualivá (demo)', 'la-vega'],
    [10, 'Senderos del Panche (demo)', 'sasaima'],
  ];
  for (const [ti, businessName, destSlug] of apps) {
    await prisma.providerApplication.create({
      data: {
        userId: travelerIds[ti]!, businessName, legalName: `${businessName} S.A.S. (demostración)`, taxId: `90000000${ti}-1`, contactPhone: '+573000000000',
        description: 'Solicitud de demostración: guianza de senderismo, canopy y recorridos culturales en la región del Gualivá.',
        destinationId: dest.find((d) => d.slug === destSlug)?.id ?? dest[0]!.id, createdAt: new Date(now - ti * 3_600_000),
      },
    });
  }

  // ---- Favoritos y notificaciones ----
  for (const [i, uid] of allTravelers.entries()) {
    const favs = services.filter((_, k) => (k + i) % 3 === 0).slice(0, 3);
    await prisma.favorite.createMany({ data: favs.map((s) => ({ userId: uid, serviceId: s.id })), skipDuplicates: true });
  }
  const favBiz = await prisma.business.findMany({ where: { isDemo: true, status: 'ACTIVE' }, select: { id: true }, take: 4 });
  for (const [i, uid] of allTravelers.entries()) {
    await prisma.businessFavorite.createMany({ data: favBiz.filter((_, k) => (k + i) % 2 === 0).map((b) => ({ userId: uid, businessId: b.id })), skipDuplicates: true });
  }
  await prisma.notification.createMany({
    data: [
      { userId: turista.id, type: 'BOOKING_REMINDER', title: 'Tu experiencia es en 6 días', body: 'Revisa el punto de encuentro y lleva ropa cómoda. (demostración)', link: '/cuenta/reservas', createdAt: new Date(now - 2 * 3_600_000) },
      { userId: provider.userId, type: 'BOOKING_CONFIRMED', title: 'Nueva reserva confirmada', body: 'Un viajero reservó una de tus experiencias. (demostración)', link: '/proveedor/reservas', createdAt: new Date(now - 5 * 3_600_000) },
      { userId: owner.id, type: 'NEW_MESSAGE', title: 'Tienes mensajes sin responder', body: 'Dos viajeros esperan respuesta de tus negocios. (demostración)', link: '/cuenta/mensajes', createdAt: new Date(now - 3_600_000) },
    ],
  });
}
