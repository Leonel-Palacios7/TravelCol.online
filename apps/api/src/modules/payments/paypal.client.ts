import { Injectable, Logger } from '@nestjs/common';
import { env } from '../../config/env';

export interface PaypalOrder {
  id: string;
  status: string;
  links?: Array<{ href: string; rel: string; method?: string }>;
  purchase_units?: Array<{
    reference_id?: string;
    custom_id?: string;
    amount?: { currency_code: string; value: string };
    payments?: { captures?: Array<{ id: string; status: string; custom_id?: string; amount: { currency_code: string; value: string } }> };
  }>;
}

/**
 * Cliente mínimo de la API REST de PayPal (Orders v2). Solo se usa en el servidor: el secreto
 * nunca llega al navegador. Token OAuth en memoria hasta poco antes de vencer.
 */
@Injectable()
export class PaypalClient {
  private readonly logger = new Logger('PayPal');
  private token: { value: string; until: number } | null = null;

  get configured() {
    const e = env();
    return !!(e.PAYPAL_CLIENT_ID && e.PAYPAL_CLIENT_SECRET);
  }

  private async accessToken(): Promise<string> {
    if (this.token && this.token.until > Date.now()) return this.token.value;
    const e = env();
    const res = await fetch(`${e.PAYPAL_API_URL}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${e.PAYPAL_CLIENT_ID}:${e.PAYPAL_CLIENT_SECRET}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`OAuth de PayPal respondió ${res.status}`);
    const body = (await res.json()) as { access_token: string; expires_in: number };
    this.token = { value: body.access_token, until: Date.now() + (body.expires_in - 120) * 1000 };
    return body.access_token;
  }

  private async call<T>(method: 'GET' | 'POST', path: string, body?: unknown, requestId?: string): Promise<T> {
    const res = await fetch(`${env().PAYPAL_API_URL}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${await this.accessToken()}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
        // Idempotencia del lado de PayPal: reintentar con el mismo id no duplica la operación.
        ...(requestId ? { 'PayPal-Request-Id': requestId } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    const text = await res.text();
    if (!res.ok) {
      this.logger.warn(`${method} ${path} → ${res.status}: ${text.slice(0, 300)}`);
      throw new Error(`PayPal respondió ${res.status}`);
    }
    return (text ? JSON.parse(text) : {}) as T;
  }

  createOrder(input: { reference: string; description: string; amountUsd: string; returnUrl: string; cancelUrl: string }) {
    return this.call<PaypalOrder>('POST', '/v2/checkout/orders', {
      intent: 'CAPTURE',
      purchase_units: [{
        reference_id: input.reference,
        custom_id: input.reference,
        invoice_id: input.reference,
        description: input.description.slice(0, 127),
        amount: { currency_code: 'USD', value: input.amountUsd },
      }],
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
    }, `create-${input.reference}`);
  }

  getOrder(orderId: string) {
    return this.call<PaypalOrder>('GET', `/v2/checkout/orders/${encodeURIComponent(orderId)}`);
  }

  captureOrder(orderId: string, reference: string) {
    return this.call<PaypalOrder>('POST', `/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {}, `capture-${reference}`);
  }

  /** Verifica la firma de un webhook con la API de PayPal (no se confía en el cuerpo sin esto). */
  async verifyWebhook(headers: Record<string, string | undefined>, event: unknown): Promise<boolean> {
    const e = env();
    if (!e.PAYPAL_WEBHOOK_ID) return false;
    try {
      const r = await this.call<{ verification_status: string }>('POST', '/v1/notifications/verify-webhook-signature', {
        auth_algo: headers['paypal-auth-algo'],
        cert_url: headers['paypal-cert-url'],
        transmission_id: headers['paypal-transmission-id'],
        transmission_sig: headers['paypal-transmission-sig'],
        transmission_time: headers['paypal-transmission-time'],
        webhook_id: e.PAYPAL_WEBHOOK_ID,
        webhook_event: event,
      });
      return r.verification_status === 'SUCCESS';
    } catch {
      return false;
    }
  }
}
