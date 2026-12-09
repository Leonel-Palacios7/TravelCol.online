import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { env } from '../../config/env';

/** Resultado de capturar una orden de PayPal (solo los campos que verificamos). */
export interface PayPalCapture {
  orderId: string;
  status: string;
  captureId: string | null;
  captureStatus: string | null;
  currency: string | null;
  value: string | null;
  customId: string | null;
}

/**
 * Cliente mínimo de la API REST de PayPal (Orders v2), solo desde el servidor.
 * La plataforma nunca confía en el navegador: el pago se da por hecho únicamente si la
 * captura responde COMPLETED con el mismo importe y moneda que guardamos al crear la orden.
 */
@Injectable()
export class PayPalClient {
  private readonly logger = new Logger('PayPal');
  private token: { value: string; expiresAt: number } | null = null;

  static configured() {
    const e = env();
    return !!(e.PAYPAL_CLIENT_ID && e.PAYPAL_CLIENT_SECRET);
  }

  private base() {
    return env().PAYPAL_ENV === 'LIVE' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
  }

  private async accessToken(): Promise<string> {
    if (!PayPalClient.configured()) throw new ServiceUnavailableException('PayPal no está configurado en este entorno.');
    if (this.token && this.token.expiresAt > Date.now() + 60_000) return this.token.value;
    const e = env();
    const res = await fetch(`${this.base()}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${e.PAYPAL_CLIENT_ID}:${e.PAYPAL_CLIENT_SECRET}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      this.logger.warn(`PayPal rechazó la autenticación (${res.status})`);
      throw new ServiceUnavailableException('No fue posible conectar con PayPal. Intenta más tarde.');
    }
    const body = (await res.json()) as { access_token: string; expires_in: number };
    this.token = { value: body.access_token, expiresAt: Date.now() + body.expires_in * 1000 };
    return body.access_token;
  }

  /** Convierte pesos al importe que se cobra en PayPal según la moneda configurada. */
  static amountFor(cop: number): { currency: 'USD' | 'COP'; value: string } {
    const e = env();
    if (e.PAYPAL_CURRENCY === 'COP') return { currency: 'COP', value: String(Math.round(cop)) };
    return { currency: 'USD', value: (Math.ceil((cop / e.PAYPAL_COP_PER_USD) * 100) / 100).toFixed(2) };
  }

  async createOrder(input: {
    reference: string;
    description: string;
    amount: { currency: string; value: string };
    returnUrl: string;
    cancelUrl: string;
  }): Promise<{ id: string; approveUrl: string }> {
    const res = await fetch(`${this.base()}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${await this.accessToken()}`,
        'Content-Type': 'application/json',
        'PayPal-Request-Id': input.reference,
      },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [
          {
            reference_id: input.reference,
            custom_id: input.reference,
            description: input.description.slice(0, 127),
            amount: { currency_code: input.amount.currency, value: input.amount.value },
          },
        ],
        payment_source: {
          paypal: {
            experience_context: {
              brand_name: 'TravelCol.online',
              locale: 'es-CO',
              shipping_preference: 'NO_SHIPPING',
              user_action: 'PAY_NOW',
              return_url: input.returnUrl,
              cancel_url: input.cancelUrl,
            },
          },
        },
      }),
      signal: AbortSignal.timeout(15_000),
    });
    const body = (await res.json().catch(() => ({}))) as { id?: string; links?: Array<{ rel: string; href: string }>; message?: string };
    const approve = body.links?.find((l) => l.rel === 'payer-action' || l.rel === 'approve');
    if (!res.ok || !body.id || !approve) {
      this.logger.warn(`PayPal no creó la orden (${res.status}): ${body.message ?? ''}`);
      throw new ServiceUnavailableException('PayPal no pudo crear el pago. Intenta de nuevo o usa Wompi.');
    }
    return { id: body.id, approveUrl: approve.href };
  }

  async captureOrder(orderId: string): Promise<PayPalCapture> {
    if (!/^[A-Z0-9]{5,40}$/.test(orderId)) throw new ServiceUnavailableException('Orden de PayPal no válida');
    const res = await fetch(`${this.base()}/v2/checkout/orders/${orderId}/capture`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${await this.accessToken()}`, 'Content-Type': 'application/json', 'PayPal-Request-Id': `cap-${orderId}` },
      signal: AbortSignal.timeout(20_000),
    });
    type Cap = { id: string; status: string; amount?: { currency_code: string; value: string }; custom_id?: string };
    const body = (await res.json().catch(() => ({}))) as {
      id?: string; status?: string; name?: string;
      purchase_units?: Array<{ payments?: { captures?: Cap[] } }>;
    };
    if (!res.ok && body.name !== 'UNPROCESSABLE_ENTITY') {
      this.logger.warn(`Captura de la orden ${orderId} respondió ${res.status} ${body.name ?? ''}`);
    }
    const cap = body.purchase_units?.[0]?.payments?.captures?.[0];
    return {
      orderId,
      status: body.status ?? (res.ok ? 'UNKNOWN' : 'FAILED'),
      captureId: cap?.id ?? null,
      captureStatus: cap?.status ?? null,
      currency: cap?.amount?.currency_code ?? null,
      value: cap?.amount?.value ?? null,
      customId: cap?.custom_id ?? null,
    };
  }
}
