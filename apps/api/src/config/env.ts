import { randomBytes } from 'node:crypto';
import { z } from 'zod';

/**
 * Validación estricta de variables de entorno al arrancar. Si falta algo crítico,
 * la API no inicia (fail-fast). Ver docs/variables-de-entorno.md.
 */
const bool = z
  .enum(['true', 'false'])
  .transform((v) => v === 'true');

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().default(4000),
    DATABASE_URL: z.string().min(1),
    WEB_URL: z.url().default('http://localhost:3000'),
    /** Orígenes permitidos para CORS, separados por coma. */
    CORS_ORIGINS: z.string().default('http://localhost:3000'),
    COOKIE_SECURE: bool.optional(),
    COOKIE_DOMAIN: z.string().optional(),
    SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(24 * 60).default(24 * 7),
    /** Sal para seudonimizar IP en auditoría (hash). Obligatoria en producción. */
    IP_HASH_SALT: z.string().min(16).default('dev-only-ip-salt-change-me'),
    TRUST_PROXY: bool.default(false),
    THROTTLE_TTL_MS: z.coerce.number().int().default(60_000),
    THROTTLE_LIMIT: z.coerce.number().int().default(120),
    AUTH_THROTTLE_LIMIT: z.coerce.number().int().default(10),
    BOOKING_HOLD_MINUTES: z.coerce.number().int().min(5).max(120).default(20),
    DEFAULT_COMMISSION_BPS: z.coerce.number().int().min(0).max(5000).default(1200),
    /** Valkey/Redis para el limitador de peticiones compartido (redis://usuario:clave@host:6379/0). */
    REDIS_URL: z
      .string()
      .regex(/^rediss?:\/\//, 'Debe empezar por redis:// o rediss://')
      .optional(),
    JOBS_ENABLED: bool.default(true),
    /** Llave AES-256 (32 bytes en base64) para cifrar los secretos TOTP. Obligatoria en producción. */
    MFA_ENCRYPTION_KEY: z
      .string()
      .refine((v) => Buffer.from(v, 'base64').length === 32, 'Debe ser de 32 bytes en base64 (openssl rand -base64 32)')
      .optional(),
    /** Exige segundo factor a ADMIN y SUPPORT. Solo se puede desactivar fuera de producción (pruebas E2E). */
    MFA_REQUIRED_FOR_STAFF: bool.default(true),
    /** Rechaza contraseñas filtradas (Have I Been Pwned, k-anonimato). */
    PWNED_PASSWORDS_CHECK: bool.default(true),
    /** Días de gracia para pagar la cuota mensual de un negocio antes de desactivarlo. */
    BUSINESS_GRACE_DAYS: z.coerce.number().int().min(0).max(30).default(5),
    /** Días de anticipación con los que se emite la cuota del mes siguiente. */
    BUSINESS_RENEWAL_NOTICE_DAYS: z.coerce.number().int().min(1).max(30).default(7),
    STORAGE_DIR: z.string().default('./storage'),
    SWAGGER_ENABLED: bool.optional(),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
    // ---- Wompi ----
    WOMPI_ENV: z.enum(['SANDBOX', 'PRODUCTION']).default('SANDBOX'),
    WOMPI_PUBLIC_KEY: z.string().default(''),
    WOMPI_PRIVATE_KEY: z.string().default(''),
    WOMPI_INTEGRITY_SECRET: z.string().default(''),
    WOMPI_EVENTS_SECRET: z.string().default(''),
    WOMPI_API_URL: z.url().default('https://sandbox.wompi.co/v1'),
    WOMPI_CHECKOUT_URL: z.url().default('https://checkout.wompi.co/p/'),
    /** Consulta el estado de la transacción en la API de Wompi antes de confirmar. */
    WOMPI_VERIFY_WITH_API: bool.default(false),
    // ---- PayPal (opcional: pago de planes de negocios) ----
    /** Wompi "Pagos a terceros": dispersión automática a proveedores y negocios. Sin llaves, los pagos quedan para transferencia manual. */
    WOMPI_PAYOUTS_ENV: z.enum(['SANDBOX', 'PRODUCTION']).default('SANDBOX'),
    WOMPI_PAYOUTS_API_KEY: z.string().default(''),
    WOMPI_PAYOUTS_USER_ID: z.string().default(''),
    /** Cuenta origen (GET /accounts). Si se deja vacía se usa la primera cuenta activa. */
    WOMPI_PAYOUTS_ACCOUNT_ID: z.string().default(''),
    /** INMEDIATO: se paga apenas se aprueba el cobro. DESPUES_DEL_SERVICIO: el día de la experiencia o de la llegada. */
    PAYOUT_RELEASE: z.enum(['INMEDIATO', 'DESPUES_DEL_SERVICIO']).default('INMEDIATO'),
    /** Costo estimado de la pasarela que se descuenta a los hoteles (sin comisión de TravelCol): % en puntos básicos + fijo, más IVA. */
    WOMPI_FEE_BPS: z.coerce.number().int().min(0).max(1000).default(265),
    WOMPI_FEE_FIXED_COP: z.coerce.number().int().min(0).max(10_000).default(700),
    PAYPAL_ENV: z.enum(['SANDBOX', 'LIVE']).default('SANDBOX'),
    PAYPAL_CLIENT_ID: z.string().default(''),
    PAYPAL_CLIENT_SECRET: z.string().default(''),
    /** Moneda del cobro en PayPal. Con USD se convierte desde pesos con PAYPAL_COP_PER_USD. */
    PAYPAL_CURRENCY: z.enum(['USD', 'COP']).default('USD'),
    /** Pesos por dólar que se usan para cobrar en USD (ajústala a la tasa del día). */
    PAYPAL_COP_PER_USD: z.coerce.number().positive().default(4000),
    /**
     * SOLO DESARROLLO: simulador de pagos de prueba cuando no hay llaves de Wompi Sandbox.
     * Muestra una pasarela de prueba propia (/pago-prueba) con las tarjetas de prueba de Wompi.
     * Prohibido en producción.
     */
    PAYMENTS_SIMULATOR: bool.default(false),
    // ---- Correo ----
    /** log = solo desarrollo (vista previa en archivos); resend o postmark = envío real por API. */
    MAIL_DRIVER: z.enum(['log', 'disabled', 'resend', 'postmark']).default('log'),
    MAIL_FROM: z.string().default('TravelCol.online <no-responder@travelcol.online>'),
    MAIL_API_KEY: z.string().default(''),
    MAIL_REPLY_TO: z.string().email().optional().or(z.literal('').transform(() => undefined)),
    /**
     * Pruebas y preproducción: TODOS los correos se entregan a esta dirección (el destinatario
     * original va en el asunto). Vacío = cada correo va a su destinatario real.
     */
    MAIL_REDIRECT_TO: z.string().email().optional().or(z.literal('').transform(() => undefined)),
    // ---- Alertas de operación ----
    /**
     * URL de un webhook entrante (Slack, Discord, Google Chat o Microsoft Teams) que recibe
     * avisos de pagos atascados, firmas de webhook inválidas, correos fallidos y pagos a
     * proveedores rechazados. Vacía: las alertas solo llegan a las notificaciones de administración.
     */
    OPS_ALERT_WEBHOOK_URL: z.string().url().optional().or(z.literal('').transform(() => undefined)),
  })
  .superRefine((env, ctx) => {
    if ((env.MAIL_DRIVER === 'resend' || env.MAIL_DRIVER === 'postmark') && !env.MAIL_API_KEY) {
      ctx.addIssue({ code: 'custom', path: ['MAIL_API_KEY'], message: `Obligatoria con MAIL_DRIVER=${env.MAIL_DRIVER}` });
    }
    if (env.NODE_ENV !== 'production') return;
    if (env.PAYMENTS_SIMULATOR) {
      ctx.addIssue({ code: 'custom', path: ['PAYMENTS_SIMULATOR'], message: 'El simulador de pagos no se puede usar en producción' });
    }
    const required: Array<keyof typeof env> = [
      'WOMPI_PUBLIC_KEY',
      'WOMPI_PRIVATE_KEY',
      'WOMPI_INTEGRITY_SECRET',
      'WOMPI_EVENTS_SECRET',
    ];
    for (const key of required) {
      if (!env[key]) ctx.addIssue({ code: 'custom', path: [key], message: 'Obligatoria en producción' });
    }
    if (!env.MFA_ENCRYPTION_KEY) {
      ctx.addIssue({ code: 'custom', path: ['MFA_ENCRYPTION_KEY'], message: 'Obligatoria en producción' });
    }
    if (env.COOKIE_SECURE === false) {
      ctx.addIssue({ code: 'custom', path: ['COOKIE_SECURE'], message: 'Las cookies deben ser Secure en producción' });
    }
    if (!env.MFA_REQUIRED_FOR_STAFF) {
      ctx.addIssue({ code: 'custom', path: ['MFA_REQUIRED_FOR_STAFF'], message: 'No se puede desactivar en producción' });
    }
    if (!env.REDIS_URL) {
      // Con varias réplicas, un límite en memoria se multiplica por el número de instancias.
      ctx.addIssue({ code: 'custom', path: ['REDIS_URL'], message: 'Obligatoria en producción (limitador compartido)' });
    }
    if (env.IP_HASH_SALT.startsWith('dev-only')) {
      ctx.addIssue({ code: 'custom', path: ['IP_HASH_SALT'], message: 'Define una sal propia en producción' });
    }
    if (env.WOMPI_ENV === 'PRODUCTION' && env.WOMPI_PUBLIC_KEY.startsWith('pub_test_')) {
      ctx.addIssue({ code: 'custom', path: ['WOMPI_PUBLIC_KEY'], message: 'Llave de sandbox con WOMPI_ENV=PRODUCTION' });
    }
    if (env.WOMPI_ENV === 'SANDBOX' && env.WOMPI_PUBLIC_KEY.startsWith('pub_prod_')) {
      ctx.addIssue({ code: 'custom', path: ['WOMPI_PUBLIC_KEY'], message: 'Llave de producción con WOMPI_ENV=SANDBOX' });
    }
  });

export type Env = z.infer<typeof envSchema>;

let cached: Env | null = null;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n  ');
    throw new Error(`Configuración inválida:\n  ${issues}`);
  }
  return withSimulator(parsed.data);
}

/** Secretos del simulador: aleatorios y solo en memoria (nunca son llaves reales de Wompi). */
const SIM_SECRET = randomBytes(24).toString('hex');

/** ¿Está activo el simulador de pagos? (desarrollo, sandbox y sin llaves reales). */
export function simulatorActive(e: Env = env()): boolean {
  return e.PAYMENTS_SIMULATOR && e.NODE_ENV !== 'production' && e.WOMPI_ENV === 'SANDBOX' && e.WOMPI_PUBLIC_KEY === SIM_PUBLIC_KEY;
}
export const SIM_PUBLIC_KEY = 'pub_test_simulador_travelcol';

function withSimulator(e: Env): Env {
  if (!e.PAYMENTS_SIMULATOR || e.NODE_ENV === 'production' || e.WOMPI_ENV !== 'SANDBOX' || e.WOMPI_PUBLIC_KEY) return e;
  return {
    ...e,
    WOMPI_PUBLIC_KEY: SIM_PUBLIC_KEY,
    WOMPI_PRIVATE_KEY: 'prv_test_simulador',
    WOMPI_INTEGRITY_SECRET: `sim_integrity_${SIM_SECRET}`,
    WOMPI_EVENTS_SECRET: `sim_events_${SIM_SECRET}`,
    WOMPI_CHECKOUT_URL: `${e.WEB_URL.replace(/\/$/, '')}/pago-prueba`,
  };
}

export function env(): Env {
  if (!cached) cached = loadEnv();
  return cached;
}

/** Solo para pruebas: fuerza recargar variables. */
export function resetEnvCache(): void {
  cached = null;
}

export const isProduction = () => env().NODE_ENV === 'production';
export const cookieSecure = () => env().COOKIE_SECURE ?? isProduction();
