import { createUser, createTestApp, login, TestCtx, uniq } from './helpers';

let ctx: TestCtx;
beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(async () => ctx.close());

/** Publica una versión nueva (vigente desde ya) de un documento legal. */
async function publicar(type: 'TERMS' | 'PRIVACY' | 'PROVIDER_TERMS') {
  return ctx.prisma.legalDocumentVersion.create({
    data: { type, version: `t-${uniq()}`.slice(0, 20), title: `Documento ${type}`, content: 'Texto de prueba', publishedAt: new Date() },
  });
}

describe('Aceptación de versiones nuevas de los documentos legales', () => {
  it('pide aceptar la versión nueva y deja de pedirla al aceptarla', async () => {
    const terms = await publicar('TERMS');
    const privacy = await publicar('PRIVACY');
    const u = await createUser(ctx.prisma, 'TOURIST');
    const c = await login(ctx.app, u.email);

    const pend = await c.get('/users/me/legal-pending');
    expect(pend.status).toBe(200);
    expect(pend.body.map((d: { id: string }) => d.id).sort()).toEqual([terms.id, privacy.id].sort());

    const ok = await c.post('/users/me/legal-accept', { documentIds: [terms.id, privacy.id] });
    expect(ok.status).toBe(200);
    expect(ok.body.accepted).toBe(2);
    expect((await c.get('/users/me/legal-pending')).body).toEqual([]);

    const rec = await ctx.prisma.consentRecord.findMany({ where: { userId: u.id } });
    expect(rec.every((r) => r.granted && r.ipHash)).toBe(true);
  });

  it('no acepta documentos viejos ni ajenos a su rol', async () => {
    const providerTerms = await publicar('PROVIDER_TERMS');
    await publicar('TERMS');
    const u = await createUser(ctx.prisma, 'TOURIST');
    const c = await login(ctx.app, u.email);
    const r = await c.post('/users/me/legal-accept', { documentIds: [providerTerms.id] });
    expect(r.status).toBe(400);
  });

  it('el proveedor también debe aceptar las condiciones para proveedores', async () => {
    const providerTerms = await publicar('PROVIDER_TERMS');
    const u = await createUser(ctx.prisma, 'PROVIDER');
    const c = await login(ctx.app, u.email);
    const ids = (await c.get('/users/me/legal-pending')).body.map((d: { id: string }) => d.id);
    expect(ids).toContain(providerTerms.id);
  });
});
