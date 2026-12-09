import { addDays, todayInBogota } from '@travelcol/contracts';
import { baseCatalog, bookingBody, createProvider, createService, createTestApp, createUser, login, TestCtx, uniq } from './helpers';

let ctx: TestCtx;
const d = (n: number) => addDays(todayInBogota(), n);

beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(async () => ctx.close());

describe('Ofertas en experiencias', () => {
  it('el anfitrión crea la oferta, se muestra con precio antes y después y se cobra al reservar', async () => {
    const { provider, user } = await createProvider(ctx.prisma);
    const { service, slot } = await createService(ctx.prisma, provider.id, { priceCop: 80_000 });
    const pc = await login(ctx.app, user.email);

    // Validación: % fuera de rango, fecha pasada o a más de 90 días.
    expect((await pc.put(`/provider/services/${service.id}/promo`, { percent: 4, endsOn: d(5) })).status).toBe(400);
    expect((await pc.put(`/provider/services/${service.id}/promo`, { percent: 71, endsOn: d(5) })).status).toBe(400);
    expect((await pc.put(`/provider/services/${service.id}/promo`, { percent: 20, endsOn: d(-1) })).status).toBe(400);
    expect((await pc.put(`/provider/services/${service.id}/promo`, { percent: 20, endsOn: d(91) })).status).toBe(400);
    // Otro proveedor no puede tocar la oferta.
    const otro = await createProvider(ctx.prisma);
    expect((await (await login(ctx.app, otro.user.email)).put(`/provider/services/${service.id}/promo`, { percent: 20, endsOn: d(5) })).status).toBe(404);

    const ok = await pc.put(`/provider/services/${service.id}/promo`, { percent: 25, endsOn: d(10) });
    expect(ok.status).toBe(200);
    // La oferta no devuelve la experiencia a revisión.
    expect((await ctx.prisma.tourismService.findUniqueOrThrow({ where: { id: service.id } })).status).toBe('PUBLISHED');

    const card = (await pc.get(`/services/${service.slug}`)).body;
    expect(card.priceCop).toBe(60_000);
    expect(card.promo).toMatchObject({ percent: 25, listPriceCop: 80_000 });
    const offers = (await pc.get('/offers?tipo=experiencias')).body;
    expect(offers.experiences.some((s: { id: string }) => s.id === service.id)).toBe(true);
    expect(offers.lodging).toEqual([]);

    const tourist = await createUser(ctx.prisma);
    const tc = await login(ctx.app, tourist.email);
    const b = await tc.post('/bookings', bookingBody(slot.id, 2));
    expect(b.status).toBe(201);
    expect(b.body.price).toMatchObject({ unitPriceCop: 60_000, subtotalCop: 120_000, totalCop: 120_000, listUnitPriceCop: 80_000, discountPercent: 25 });
    const db = await ctx.prisma.booking.findUniqueOrThrow({ where: { id: b.body.id } });
    expect(db.commissionCop).toBe(14_400); // 12 % sobre el valor con descuento

    // Terminar la oferta: nuevas reservas al precio normal; la anterior conserva su precio.
    expect((await pc.delete(`/provider/services/${service.id}/promo`)).status).toBe(200);
    const sin = (await pc.get(`/services/${service.slug}`)).body;
    expect(sin.priceCop).toBe(80_000);
    expect(sin.promo).toBeNull();
    expect((await tc.get(`/bookings/${b.body.id}`)).body.price.totalCop).toBe(120_000);
  });

  it('una oferta vencida no se muestra ni se cobra', async () => {
    const { provider } = await createProvider(ctx.prisma);
    const { service, slot } = await createService(ctx.prisma, provider.id, { priceCop: 50_000 });
    await ctx.prisma.tourismService.update({ where: { id: service.id }, data: { promoPercent: 30, promoEndsAt: new Date(Date.now() - 60_000) } });
    const anon = await login(ctx.app, (await createUser(ctx.prisma)).email);
    expect((await anon.get(`/services/${service.slug}`)).body.promo).toBeNull();
    expect(((await anon.get('/offers')).body.experiences as Array<{ id: string }>).some((s) => s.id === service.id)).toBe(false);
    const b = await anon.post('/bookings', bookingBody(slot.id, 1));
    expect(b.body.price).toMatchObject({ unitPriceCop: 50_000, discountPercent: null });
  });
});

describe('Ofertas en hospedaje', () => {
  it('el hotel pone oferta a una habitación y se aplica a cada noche de la estadía', async () => {
    const { destination } = await baseCatalog(ctx.prisma);
    const hotel = await ctx.prisma.businessCategory.upsert({
      where: { slug: 'hoteles-y-hospedajes' },
      create: { slug: 'hoteles-y-hospedajes', name: 'Hoteles', description: 'Prueba', icon: 'bed', supportsLodging: true },
      update: { supportsLodging: true },
    });
    const plan = await ctx.prisma.subscriptionPlan.upsert({ where: { slug: 'basico' }, create: { slug: 'basico', name: 'Básico', description: 'Prueba', priceCop: 39_900 }, update: {} });
    const owner = await createUser(ctx.prisma);
    const b = await ctx.prisma.business.create({
      data: {
        ownerId: owner.id, slug: `h-${uniq()}`, name: `Hotel ${uniq()}`, categoryId: hotel.id, destinationId: destination.id, planId: plan.id, rntNumber: '12345', rntVerifiedAt: new Date(),
        description: 'Hotel de prueba con piscina y buena atención.', address: 'Calle 1', phone: '+573105551234',
        status: 'ACTIVE', paidThrough: new Date(Date.now() + 20 * 86_400_000),
      },
    });
    const oc = await login(ctx.app, owner.email);
    const room = (await oc.post(`/me/businesses/${b.id}/rooms`, { name: 'Doble', description: 'Habitación doble de prueba con baño privado.', maxGuests: 2, beds: '1 cama doble', units: 2, basePriceCop: 200_000, amenities: [] })).body;
    // Noche con precio especial: el descuento también la cubre.
    await oc.put(`/me/businesses/${b.id}/rooms/${room.id}/calendar`, { from: d(31), to: d(31), priceCop: 300_000 });

    const intruso = await login(ctx.app, (await createUser(ctx.prisma)).email);
    expect((await intruso.put(`/me/businesses/${b.id}/rooms/${room.id}/promo`, { percent: 10, endsOn: d(5) })).status).toBe(404);
    expect((await oc.put(`/me/businesses/${b.id}/rooms/${room.id}/promo`, { percent: 10, endsOn: d(5) })).status).toBe(200);

    const pub = (await intruso.get(`/businesses/${b.slug}/rooms?checkIn=${d(30)}&checkOut=${d(32)}&guests=2`)).body;
    const r = pub.rooms[0];
    expect(r.promo).toMatchObject({ percent: 10, priceFromCop: 180_000 });
    expect(r).not.toHaveProperty('promoPercent');
    expect(r.quote).toMatchObject({ totalCop: 450_000, listTotalCop: 500_000, discountPercent: 10 });

    const offers = (await intruso.get('/offers?tipo=hospedaje')).body;
    expect(offers.lodging.find((o: { business: { slug: string } }) => o.business.slug === b.slug)).toMatchObject({ promo: { percent: 10, priceFromCop: 180_000, listPriceCop: 200_000 } });

    const reserva = await intruso.post('/lodging-bookings', { roomId: room.id, checkIn: d(30), checkOut: d(32), guests: 2, contactPhone: '310 555 1234' });
    expect(reserva.status).toBe(201);
    expect(reserva.body).toMatchObject({ totalCop: 450_000, discountPercent: 10 });
    expect(reserva.body.nightlyPrices).toEqual([{ date: d(30), priceCop: 180_000 }, { date: d(31), priceCop: 270_000 }]);

    expect((await oc.delete(`/me/businesses/${b.id}/rooms/${room.id}/promo`)).status).toBe(200);
    expect((await intruso.get(`/businesses/${b.slug}/rooms`)).body.rooms[0].promo).toBeNull();
  });
});
