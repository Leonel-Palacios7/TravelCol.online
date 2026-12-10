import { aIngles } from '../../src/common/i18n-en';
import '../../src/common/i18n-notificaciones';
import '../../src/modules/notifications/i18n-correos';
import { renderEmail, saleEmail } from '../../src/modules/notifications/email-templates';

describe('textos de la API en inglés', () => {
  it('traduce errores exactos y con datos', () => {
    expect(aIngles('Debes iniciar sesión')).toBe('You must sign in');
    expect(aIngles('Máximo 8 fotos por reseña')).toBe('Up to 8 photos per review');
    expect(aIngles('Un texto que no está')).toBe('Un texto que no está');
  });

  it('traduce notificaciones conservando nombres', () => {
    expect(aIngles('¡Café Río fue aprobado!')).toBe('Café Río was approved!');
    expect(aIngles('Nueva cuota de Panadería Sol')).toBe('New invoice for Panadería Sol');
  });

  it('arma el correo de venta en inglés', () => {
    const m = saleEmail({
      kind: 'PLAN', code: 'C-1', customerName: 'Ana', paidAt: '2026-12-10T12:00:00Z', paymentMethod: 'CARD', paymentReference: null,
      totalCop: 35000, link: '/cuenta/negocios', businessName: 'Panadería Sol', planName: 'Básico', monthlyCop: 35000, months: 1,
      bonusMonths: 0, coverageUntil: '2027-01-10', active: true,
    });
    expect(aIngles(m.subject)).toBe('Payment received: Básico plan for Panadería Sol · C-1');
    const en = renderEmail(m.template, m.subject, { ...m.payload, _locale: 'en' }, 'https://travelcol.online');
    expect(en.html).toContain('Plan payment received');
    expect(en.text).toContain('Debit or credit card');
    const es = renderEmail(m.template, m.subject, m.payload, 'https://travelcol.online');
    expect(es.html).toContain('Pago de tu plan recibido');
  });
});
