import { addDays, todayInBogota } from '@travelcol/contracts';
import { LodgingService } from '../../src/modules/businesses/lodging.service';
import { baseCatalog, Client, createTestApp, createUser, login, sendWebhook, TestCtx, uniq, wompiEvent } from './helpers';

let ctx: TestCtx;
let refs: { hotelCat: string; otherCat: string; destinationId: string; planId: string };

beforeAll(async () => {
  ctx = await createTestApp();
  const { destination } = await baseCatalog(ctx.prisma);
  const hotel = await ctx.prisma.businessCategory.upsert({
    where: { slug: 'hoteles-y-hospedajes' },
    create: { slug: 'hoteles-y-hospedajes', name: 'Hoteles', description: 'Prueba', icon: 'bed', supportsLodging: true },
    update: { supportsLodging: true },
  });
  const other = await ctx.prisma.businessCategory.create({ data: { slug: `tienda-${uniq()}`, name: 'Tiendas prueba', description: 'Prueba', icon: 'shop' } });
  const plan = await ctx.prisma.subscriptionPlan.upsert({ where: { slug: 'basico' }, create: { slug: 'basico', name: 'Básico', description: 'Prueba', priceCop: 39_900 }, update: {} });
  refs = { hotelCat: hotel.id, otherCat: other.id, destinationId: destination.id, planId: plan.id };
});
afterAll(async () => ctx.close());

async function hotel(categoryId = refs.hotelCat) {
  const owner = await createUser(ctx.prisma);
  const b = await ctx.prisma.business.create({
    data: {
      ownerId: owner.id, slug: `h-${uniq()}`, name: `Hotel ${uniq()}`, categoryId, destinationId: refs.destinationId, planId: refs.planId, rntNumber: '12345', rntVerifiedAt: new Date(),
      description: 'Hotel de prueba con piscina y zonas verdes para descansar.', address: 'Vereda 1', phone: '+573105551234',
      status: 'ACTIVE', paidThrough: new Date(Date.now() + 20 * 86_400_000),
    },
  });
  return { b, owner, ownerC: await login(ctx.app, owner.email) };
}

const room = (extra: object = {}) => ({
  name: 'Doble estándar', description: 'Habitación con aire acondicionado y baño privado con agua caliente.',
  maxGuests: 2, beds: '1 cama doble', units: 1, basePriceCop: 150_000, amenities: ['wifi', 'aire'], ...extra,
});

const hoy = todayInBogota();
const d = (n: number) => addDays(hoy, n);

describe('Hospedaje: habitaciones, calendario y reservas por noche', () => {
  it('solo los hoteles publican habitaciones; el dueño ajusta precios y cierres', async () => {
    const tienda = await hotel(refs.otherCat);
    expect((await tienda.ownerC.post(`/me/businesses/${tienda.b.id}/rooms`, room())).status).toBe(409);

    const { b, ownerC } = await hotel();
    const otro = await createUser(ctx.prisma);
    const otroC = await login(ctx.app, otro.email);
    expect((await otroC.post(`/me/businesses/${b.id}/rooms`, room())).status).toBe(404);
    expect((await ownerC.post(`/me/businesses/${b.id}/rooms`, room({ basePriceCop: 500 }))).status).toBe(400);
    expect((await ownerC.post(`/me/businesses/${b.id}/rooms`, room({ amenities: ['jacuzzi-de-oro'] }))).status).toBe(400);
    const r = await ownerC.post(`/me/businesses/${b.id}/rooms`, room({ units: 2 }));
    expect(r.status).toBe(201);

    // Noche 10 a precio especial; noche 11 cerrada.
    expect((await ownerC.put(`/me/businesses/${b.id}/rooms/${r.body.id}/calendar`, { from: d(10), to: d(10), priceCop: 200_000 })).status).toBe(200);
    expect((await ownerC.put(`/me/businesses/${b.id}/rooms/${r.body.id}/calendar`, { from: d(11), to: d(11), closed: true })).status).toBe(200);
    expect((await ownerC.put(`/me/businesses/${b.id}/rooms/${r.body.id}/calendar`, { from: d(-3), to: d(1), closed: true })).status).toBe(400);
    const cal = await ownerC.get(`/me/businesses/${b.id}/rooms/${r.body.id}/calendar?from=${d(9)}&to=${d(11)}`);
    expect(cal.body.days).toEqual([
      { date: d(9), priceCop: null, closed: false, reserved: 0 },
      { date: d(10), priceCop: 200_000, closed: false, reserved: 0 },
      { date: d(11), priceCop: null, closed: true, reserved: 0 },
    ]);

    // Cotización pública: 9 y 10 → 150.000 + 200.000; incluir la 11 la deja sin cupo.
    const anon = await new Client(ctx.app).init();
    const q = await anon.get(`/businesses/${b.slug}/rooms?checkIn=${d(9)}&checkOut=${d(11)}&guests=2`);
    expect(q.status).toBe(200);
    expect(q.body.rooms[0].quote).toMatchObject({ totalCop: 350_000, available: 2, bookable: true });
    const q2 = await anon.get(`/businesses/${b.slug}/rooms?checkIn=${d(10)}&checkOut=${d(12)}&guests=2`);
    expect(q2.body.rooms[0].quote).toMatchObject({ available: 0, bookable: false });
    const q3 = await anon.get(`/businesses/${b.slug}/rooms?checkIn=${d(9)}&checkOut=${d(10)}&guests=3`);
    expect(q3.body.rooms[0].quote.fitsGuests).toBe(false);
    expect((await anon.get(`/businesses/${b.slug}/rooms?checkIn=${d(-2)}&checkOut=${d(1)}&guests=2`)).status).toBe(400);
    expect((await anon.get(`/businesses/${b.slug}/rooms?checkIn=${d(5)}&checkOut=${d(40)}&guests=2`)).status).toBe(400);
    // La ficha pública del hotel muestra la tarifa "desde".
    expect((await anon.get(`/businesses/${b.slug}`)).body.lodgingFromCop).toBe(150_000);
  });

  it('el dueño puede reservar en su propio hotel (Leonel, 9-dic-2026)', async () => {
    const { b, ownerC } = await hotel();
    const r = (await ownerC.post(`/me/businesses/${b.id}/rooms`, room({ units: 1 }))).body;
    const propia = await ownerC.post('/lodging-bookings', { roomId: r.id, checkIn: d(30), checkOut: d(31), guests: 1, contactPhone: '310 555 1234' });
    expect(propia.status).toBe(201);
  });

  it('dos huéspedes compiten por la última habitación: solo uno la obtiene; cancelar y vencer liberan el cupo', async () => {
    const { b, ownerC } = await hotel();
    const r = (await ownerC.post(`/me/businesses/${b.id}/rooms`, room({ units: 1 }))).body;
    const body = { roomId: r.id, checkIn: d(20), checkOut: d(23), guests: 2, contactPhone: '310 555 1234' };

    const [u1, u2] = await Promise.all([createUser(ctx.prisma), createUser(ctx.prisma)]);
    const [c1, c2] = await Promise.all([login(ctx.app, u1.email), login(ctx.app, u2.email)]);
    expect((await c1.post('/lodging-bookings', { ...body, guests: 3 })).status).toBe(400);

    const [a, bb] = await Promise.all([c1.post('/lodging-bookings', body), c2.post('/lodging-bookings', { ...body, checkIn: d(22), checkOut: d(24) })]);
    const statuses = [a.status, bb.status].sort();
    expect(statuses).toEqual([201, 409]);
    const winner = a.status === 201 ? { c: c1, res: a } : { c: c2, res: bb };
    expect(winner.res.body.status).toBe('PENDING_PAYMENT');
    expect(winner.res.body.code).toMatch(/^HS-/);
    expect(winner.res.body.totalCop).toBe(winner.res.body.nights * 150_000);

    // El dueño ve la reserva con nombre y celular, sin el correo del huésped.
    const own = await ownerC.get(`/me/businesses/${b.id}/lodging-bookings`);
    expect(own.body).toHaveLength(1);
    expect(own.body[0].guest).toEqual({ fullName: expect.any(String) });

    // Cancelar libera las noches: el otro huésped ya puede reservar.
    expect((await winner.c.post(`/me/lodging-bookings/${winner.res.body.id}/cancel`)).status).toBe(200);
    const again = await c2.post('/lodging-bookings', { ...body, checkIn: d(22), checkOut: d(24) });
    expect(again.status).toBe(201);
    const nights = await ctx.prisma.lodgingNight.findMany({ where: { roomId: r.id }, orderBy: { date: 'asc' } });
    // Según quién ganó la carrera existen o no las filas de las noches 20 y 21: se compara por fecha.
    const porNoche = Object.fromEntries(nights.map((n) => [n.date.toISOString().slice(0, 10), n.reservedUnits]));
    expect(porNoche).toMatchObject({ [d(22)]: 1, [d(23)]: 1 });
    expect(nights.reduce((s, n) => s + n.reservedUnits, 0)).toBe(2);

    // El apartado vence: el trabajo periódico lo marca EXPIRED y libera el cupo.
    await ctx.prisma.lodgingBooking.update({ where: { id: again.body.id }, data: { holdExpiresAt: new Date(Date.now() - 1000) } });
    expect(await ctx.app.get(LodgingService).expireHolds()).toBeGreaterThanOrEqual(1);
    expect((await ctx.prisma.lodgingBooking.findUniqueOrThrow({ where: { id: again.body.id } })).status).toBe('EXPIRED');
    const after = await ctx.prisma.lodgingNight.findMany({ where: { roomId: r.id } });
    expect(after.every((n) => n.reservedUnits === 0)).toBe(true);
    const mine = await c2.get('/me/lodging-bookings');
    expect(mine.body[0]).toMatchObject({ status: 'EXPIRED', businessSlug: b.slug });
  });

  it('no se reserva una noche cerrada ni sin correo verificado', async () => {
    const { b, ownerC } = await hotel();
    const r = (await ownerC.post(`/me/businesses/${b.id}/rooms`, room({ units: 3 }))).body;
    await ownerC.put(`/me/businesses/${b.id}/rooms/${r.id}/calendar`, { from: d(31), to: d(31), closed: true });
    const u = await createUser(ctx.prisma);
    const c = await login(ctx.app, u.email);
    const res = await c.post('/lodging-bookings', { roomId: r.id, checkIn: d(30), checkOut: d(33), guests: 1, contactPhone: '3105551234' });
    expect(res.status).toBe(409);
    expect(await ctx.prisma.lodgingNight.count({ where: { roomId: r.id, reservedUnits: { gt: 0 } } })).toBe(0);
    const nv = await createUser(ctx.prisma, 'TOURIST', { verified: false });
    const nvC = await login(ctx.app, nv.email);
    expect((await nvC.post('/lodging-bookings', { roomId: r.id, checkIn: d(40), checkOut: d(41), guests: 1, contactPhone: '3105551234' })).status).toBe(403);
  });

  it('pago con Wompi: confirma por webhook, el admin liquida al hotel (total − comisión − costo Wompi)', async () => {
    const { b, ownerC } = await hotel();
    const r = (await ownerC.post(`/me/businesses/${b.id}/rooms`, room({ units: 2 }))).body;
    const u = await createUser(ctx.prisma);
    const c = await login(ctx.app, u.email);
    const bk = (await c.post('/lodging-bookings', { roomId: r.id, checkIn: d(50), checkOut: d(52), guests: 2, contactPhone: '3105551234' })).body;
    expect(bk.totalCop).toBe(300_000);

    // Otro usuario no puede pagar la reserva ajena.
    const otro = await createUser(ctx.prisma);
    expect((await (await login(ctx.app, otro.email)).post(`/me/lodging-bookings/${bk.id}/checkout`)).status).toBe(404);
    const co = await c.post(`/me/lodging-bookings/${bk.id}/checkout`);
    expect(co.status).toBe(200);
    expect(co.body.params['amount-in-cents']).toBe('30000000');
    expect(co.body.reference).toMatch(new RegExp(`^${bk.code}-`));

    // Importe alterado: no confirma.
    await sendWebhook(ctx.app, wompiEvent({ id: `tx-bad-${uniq()}`, reference: co.body.reference, status: 'APPROVED', amount_in_cents: 100 }));
    expect((await ctx.prisma.lodgingBooking.findUniqueOrThrow({ where: { id: bk.id } })).status).toBe('PENDING_PAYMENT');

    // Aprobado y firmado: confirmada, liquidación pendiente; el reenvío del mismo evento no duplica.
    const ev = wompiEvent({ id: `tx-ok-${uniq()}`, reference: co.body.reference, status: 'APPROVED', amount_in_cents: 30_000_000 });
    expect((await sendWebhook(ctx.app, ev)).status).toBe(200);
    expect((await sendWebhook(ctx.app, ev)).status).toBe(200);
    const paid = await ctx.prisma.lodgingBooking.findUniqueOrThrow({ where: { id: bk.id } });
    expect(paid).toMatchObject({ status: 'CONFIRMED', payoutStatus: 'PENDING', holdExpiresAt: null });
    expect(await ctx.prisma.notification.count({ where: { userId: b.ownerId, type: 'LODGING_BOOKED' } })).toBe(1);
    // Confirmada ya no vence (la cancelación con reembolso se prueba en trust.spec).
    await ctx.app.get(LodgingService).expireHolds(new Date(Date.now() + 86_400_000));
    expect((await ctx.prisma.lodgingBooking.findUniqueOrThrow({ where: { id: bk.id } })).status).toBe('CONFIRMED');

    // Liquidación: soporte consulta pero no registra; el admin registra total − comisión − costo Wompi.
    const sup = await createUser(ctx.prisma, 'SUPPORT');
    const supC = await login(ctx.app, sup.email);
    const pend = await supC.get('/admin/lodging-bookings?payout=PENDING');
    expect(pend.body.map((x: { id: string }) => x.id)).toContain(bk.id);
    expect((await supC.post(`/admin/lodging-bookings/${bk.id}/payout`, { feeCop: 9_000, reference: 'TRF-1' })).status).toBe(403);
    const admin = await createUser(ctx.prisma, 'ADMIN');
    const adminC = await login(ctx.app, admin.email);
    expect((await adminC.post(`/admin/lodging-bookings/${bk.id}/payout`, { feeCop: 400_000, reference: 'TRF-1' })).status).toBe(400);
    const po = await adminC.post(`/admin/lodging-bookings/${bk.id}/payout`, { feeCop: 9_317, reference: 'TRF-BANCOLOMBIA-1' });
    expect(po.status).toBe(200);
    // 300.000 − 8 % (24.000) − 9.317 de Wompi.
    expect(po.body.payoutCop).toBe(266_683);
    expect((await adminC.post(`/admin/lodging-bookings/${bk.id}/payout`, { feeCop: 9_317, reference: 'TRF-2' })).status).toBe(409);
    const own = await ownerC.get(`/me/businesses/${b.id}/lodging-bookings`);
    expect(own.body[0].payout).toMatchObject({ status: 'PAID', payoutCop: 266_683, reference: 'TRF-BANCOLOMBIA-1' });
  });
});
