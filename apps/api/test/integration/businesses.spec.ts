import { BusinessesService } from '../../src/modules/businesses/businesses.service';
import { baseCatalog, Client, createTestApp, createUser, login, sendWebhook, TestCtx, uniq, wompiEvent } from './helpers';

let ctx: TestCtx;
let refs: { categoryId: string; destinationId: string; planId: string };

beforeAll(async () => {
  ctx = await createTestApp();
  const { destination } = await baseCatalog(ctx.prisma);
  const category = await ctx.prisma.businessCategory.upsert({
    where: { slug: 'droguerias' },
    create: { slug: 'droguerias', name: 'Droguerías', description: 'Prueba', icon: 'pill' },
    update: {},
  });
  const plan = await ctx.prisma.subscriptionPlan.upsert({
    where: { slug: 'basico' },
    create: { slug: 'basico', name: 'Básico', description: 'Prueba', priceCop: 39_900 },
    update: {},
  });
  refs = { categoryId: category.id, destinationId: destination.id, planId: plan.id };
});
afterAll(async () => ctx.close());

const body = (name: string) => ({
  ...refs,
  name,
  description: 'Medicamentos, cuidado personal y domicilios en el barrio desde hace años.',
  address: 'Calle 5 # 4-20, Villeta',
  phone: '310 555 1234',
  acceptTerms: true,
});

async function ownerAndAdmin() {
  const owner = await createUser(ctx.prisma);
  const admin = await createUser(ctx.prisma, 'ADMIN');
  return { owner, ownerC: await login(ctx.app, owner.email), adminC: await login(ctx.app, admin.email) };
}

describe('Directorio de negocios con suscripción mensual', () => {
  it('ciclo completo: registro → revisión → primer pago → publicado → mora → desactivado → pago → reactivado', async () => {
    const { owner, ownerC, adminC } = await ownerAndAdmin();
    const name = `Droguería Prueba ${uniq()}`;
    const created = await ownerC.post('/me/businesses', body(name));
    expect(created.status).toBe(201);
    expect(created.body.status).toBe('PENDING_REVIEW');
    const id: string = created.body.id;
    const slug: string = created.body.slug;

    // No es público mientras no esté aprobado y pagado.
    const anon = await new Client(ctx.app).init();
    expect((await anon.get(`/businesses/${slug}`)).status).toBe(404);

    // Aprobación: emite la primera cuota; sigue sin ser público.
    expect((await adminC.post(`/admin/businesses/${id}/review`, { decision: 'APPROVE', notes: 'Datos verificados' })).status).toBe(200);
    expect((await adminC.post(`/admin/businesses/${id}/review`, { decision: 'APPROVE', notes: 'Otra vez' })).status).toBe(409);
    const approved = await ctx.prisma.business.findUniqueOrThrow({ where: { id }, include: { invoices: true } });
    expect(approved.status).toBe('PENDING_PAYMENT');
    expect(approved.invoices).toHaveLength(1);
    expect(approved.invoices[0]!.amountCop).toBe(39_900);
    expect((await anon.get(`/businesses/${slug}`)).status).toBe(404);

    // Pago registrado por la administración: se publica.
    const first = approved.invoices[0]!;
    const paid = await adminC.post(`/admin/business-invoices/${first.id}/pay`, { method: 'TRANSFERENCIA', reference: 'TRX-0001' });
    expect(paid.status).toBe(200);
    expect(paid.body.status).toBe('ACTIVE');
    // El mismo pago no se registra dos veces.
    expect((await adminC.post(`/admin/business-invoices/${first.id}/pay`, { method: 'TRANSFERENCIA', reference: 'TRX-0001' })).status).toBe(409);
    const pub = await anon.get(`/businesses/${slug}`);
    expect(pub.status).toBe(200);
    expect(pub.body.name).toBe(name);
    // La ficha pública no expone dueño, notas internas ni pagos.
    expect(pub.body).not.toHaveProperty('ownerId');
    expect(pub.body).not.toHaveProperty('paidThrough');
    expect(pub.body).not.toHaveProperty('reviewNotes');

    // Simulamos que el mes pagado termina: la facturación emite la siguiente cuota.
    const billing = ctx.app.get(BusinessesService);
    let b = await ctx.prisma.business.findUniqueOrThrow({ where: { id } });
    const almostDue = new Date(b.paidThrough!.getTime() - 2 * 86_400_000);
    await billing.runBilling(almostDue);
    const renewal = await ctx.prisma.businessInvoice.findFirstOrThrow({ where: { businessId: id, status: 'PENDING' } });
    expect(renewal.periodStart.getTime()).toBe(b.paidThrough!.getTime());
    // Idempotente: correr otra vez no duplica la cuota.
    await billing.runBilling(almostDue);
    expect(await ctx.prisma.businessInvoice.count({ where: { businessId: id } })).toBe(2);

    // Pasa la fecha de vencimiento sin pago: cuota vencida y negocio desactivado.
    const afterDue = new Date(renewal.dueAt.getTime() + 3_600_000);
    const r = await billing.runBilling(afterDue);
    expect(r.suspended).toBeGreaterThanOrEqual(1);
    b = await ctx.prisma.business.findUniqueOrThrow({ where: { id } });
    expect(b.status).toBe('SUSPENDED');
    expect((await anon.get(`/businesses/${slug}`)).status).toBe(404);
    const notes = await ctx.prisma.notification.findMany({ where: { userId: owner.id, type: 'BUSINESS_SUSPENDED' } });
    expect(notes).toHaveLength(1);

    // No se puede reactivar a mano con deuda pendiente.
    expect((await adminC.patch(`/admin/businesses/${id}/status`, { status: 'ACTIVE', reason: 'Intento sin pago' })).status).toBe(409);

    // Se pone al día: vuelve a publicarse.
    const reactivated = await adminC.post(`/admin/business-invoices/${renewal.id}/pay`, { method: 'EFECTIVO', reference: 'RECIBO-77' });
    expect(reactivated.body.status).toBe('ACTIVE');
    expect((await anon.get(`/businesses/${slug}`)).status).toBe(200);
    const audit = await ctx.prisma.auditLog.count({ where: { entityType: 'BusinessInvoice', action: 'BUSINESS_INVOICE_PAID' } });
    expect(audit).toBeGreaterThanOrEqual(2);
  });

  it('el dueño no puede forzar estado ni pagos, y no ve ni edita negocios ajenos', async () => {
    const { ownerC } = await ownerAndAdmin();
    expect((await ownerC.post('/me/businesses', { ...body(`Tienda ${uniq()}`), status: 'ACTIVE' })).status).toBe(400);
    const mine = await ownerC.post('/me/businesses', body(`Tienda ${uniq()}`));
    const other = await login(ctx.app, (await createUser(ctx.prisma)).email);
    expect((await other.patch(`/me/businesses/${mine.body.id}`, { name: 'Tienda robada' })).status).toBe(404);
    expect((await other.get('/me/businesses')).body).toHaveLength(0);
    expect((await ownerC.patch(`/me/businesses/${mine.body.id}`, { paidThrough: '2099-01-01' })).status).toBe(400);
    // Un usuario normal no accede a la administración del directorio.
    expect((await ownerC.get('/admin/businesses')).status).toBe(403);
    const inv = await ctx.prisma.businessInvoice.findFirst();
    if (inv) expect((await ownerC.post(`/admin/business-invoices/${inv.id}/pay`, { method: 'OTRO', reference: 'yo-mismo' })).status).toBe(403);
  });

  it('exige correo verificado para registrar un negocio', async () => {
    const u = await createUser(ctx.prisma, 'TOURIST', { verified: false });
    const c = await login(ctx.app, u.email);
    expect((await c.post('/me/businesses', body(`Panadería ${uniq()}`))).status).toBe(403);
  });

  it('soporte revisa pero no registra pagos', async () => {
    const support = await createUser(ctx.prisma, 'SUPPORT');
    const sc = await login(ctx.app, support.email);
    expect((await sc.get('/admin/businesses')).status).toBe(200);
    const inv = await ctx.prisma.businessInvoice.findFirst({ where: { status: { in: ['PENDING', 'OVERDUE'] } } });
    if (inv) expect((await sc.post(`/admin/business-invoices/${inv.id}/pay`, { method: 'OTRO', reference: 'soporte' })).status).toBe(403);
    expect((await sc.post('/admin/businesses/billing/run')).status).toBe(403);
  });

  it('paga la cuota con el link de Wompi: firma de integridad, webhook firmado y reactivación', async () => {
    const { ownerC, adminC } = await ownerAndAdmin();
    const created = await ownerC.post('/me/businesses', body(`Panadería Wompi ${uniq()}`));
    const id: string = created.body.id;

    expect((await adminC.post(`/admin/businesses/${id}/review`, { decision: 'APPROVE', notes: 'Datos verificados' })).status).toBe(200);
    const inv = await ctx.prisma.businessInvoice.findFirstOrThrow({ where: { businessId: id } });

    // Otro usuario no puede pagar ni ver la cuota ajena.
    const other = await login(ctx.app, (await createUser(ctx.prisma)).email);
    expect((await other.post(`/me/businesses/invoices/${inv.id}/checkout`)).status).toBe(404);

    const co = await ownerC.post(`/me/businesses/invoices/${inv.id}/checkout`);
    expect(co.status).toBe(200);
    const params = co.body.params as Record<string, string> & { reference: string };
    expect(params['amount-in-cents']).toBe(String(inv.amountCop * 100));
    expect(params.reference.startsWith(inv.code)).toBe(true);
    expect(params['signature:integrity']).toMatch(/^[a-f0-9]{64}$/);
    expect(params['redirect-url']).toContain(`/cuenta/negocios?cuota=${inv.id}`);

    // Importe alterado: no se acepta y la cuota sigue abierta.
    const bad = await sendWebhook(ctx.app, wompiEvent({ id: `tx-bad-${uniq()}`, reference: params.reference, status: 'APPROVED', amount_in_cents: 100 }));
    expect(bad.status).toBe(200);
    expect((await ctx.prisma.businessInvoice.findUniqueOrThrow({ where: { id: inv.id } })).status).toBe('PENDING');

    // Firma inválida: rechazado.
    const forged = wompiEvent({ id: `tx-f-${uniq()}`, reference: params.reference, status: 'APPROVED', amount_in_cents: inv.amountCop * 100 }, { secret: 'otro' });
    expect((await sendWebhook(ctx.app, forged)).status).toBe(401);

    // Aprobado y firmado: cuota pagada por WOMPI y negocio publicado.
    const txId = `tx-ok-${uniq()}`;
    const ok = await sendWebhook(ctx.app, wompiEvent({ id: txId, reference: params.reference, status: 'APPROVED', amount_in_cents: inv.amountCop * 100 }));
    expect(ok.status).toBe(200);
    const paid = await ctx.prisma.businessInvoice.findUniqueOrThrow({ where: { id: inv.id } });
    expect(paid.status).toBe('PAID');
    expect(paid.paymentMethod).toBe('WOMPI');
    expect(paid.paymentReference).toBe(txId);
    expect((await ctx.prisma.business.findUniqueOrThrow({ where: { id } })).status).toBe('ACTIVE');

    // El mismo evento otra vez no cobra ni cambia nada.
    await sendWebhook(ctx.app, wompiEvent({ id: txId, reference: params.reference, status: 'APPROVED', amount_in_cents: inv.amountCop * 100 }));
    expect(await ctx.prisma.businessInvoice.count({ where: { businessId: id, status: 'PAID' } })).toBe(1);

    // Cuota ya pagada: no se genera otro link.
    expect((await ownerC.post(`/me/businesses/invoices/${inv.id}/checkout`)).status).toBe(409);
  });
});

describe('Negocios en línea (con su propio dominio)', () => {
  it('exige el dominio, permite omitir la dirección y aparece en el filtro «en línea»', async () => {
    const { ownerC, adminC } = await ownerAndAdmin();
    const base = { ...body(`Tienda virtual ${uniq()}`), address: '', isOnline: true };
    // Sin sitio web no se registra.
    const sinWeb = await ownerC.post('/me/businesses', base);
    expect(sinWeb.status).toBe(400);
    // Presencial sin dirección tampoco.
    expect((await ownerC.post('/me/businesses', { ...base, isOnline: false, website: 'https://tienda.example.com' })).status).toBe(400);

    const created = await ownerC.post('/me/businesses', { ...base, website: 'https://tienda.example.com' });
    expect(created.status).toBe(201);
    const id: string = created.body.id;
    expect((await adminC.post(`/admin/businesses/${id}/review`, { decision: 'APPROVE', notes: 'Dominio verificado' })).status).toBe(200);
    const inv = await ctx.prisma.businessInvoice.findFirstOrThrow({ where: { businessId: id } });
    expect((await adminC.post(`/admin/business-invoices/${inv.id}/pay`, { method: 'TRANSFERENCIA', reference: `TRX-${uniq()}` })).status).toBe(200);

    const anon = await new Client(ctx.app).init();
    const online = await anon.get('/businesses?enLinea=1&pageSize=48');
    expect(online.status).toBe(200);
    const hit = online.body.items.find((b: { id: string }) => b.id === id);
    expect(hit).toMatchObject({ isOnline: true, website: 'https://tienda.example.com' });
    expect(online.body.items.every((b: { isOnline: boolean }) => b.isOnline)).toBe(true);

    // Al pasarlo a presencial, la dirección se vuelve obligatoria.
    const r = await ownerC.patch(`/me/businesses/${id}`, { isOnline: false });
    expect(r.status).toBe(400);
    expect(r.body.message).toMatch(/dirección/);
  });
});

