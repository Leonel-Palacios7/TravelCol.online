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
    /** Eventos que una misma IP puede proponer por hora (evita spam). */
    EVENTS_THROTTLE_LIMIT: z.coerce.number().int().min(1).default(10),
    BOOKING_HOLD_MINUTES: z.coerce.number().int().min(5).max(120).default(20),
    DEFAULT_COMMISSION_BPS: z.coerce.number().int().min(0).max(5000).default(1200),
    /** Comisión de hospedaje para hoteles SIN plan pago (800 = 8 %). Con Destacado o Premium es 0 %. */
    LODGING_COMMISSION_BPS: z.coerce.number().int().min(0).max(5000).default(800),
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
    /** Prueba gratis de Destacado/Premium (una vez por negocio). 0 la desactiva. */
    BUSINESS_TRIAL_DAYS: z.coerce.number().int().min(0).max(60).default(10),
    STORAGE_DIR: z.string().default('./storage'),
    /** local: disco (STORAGE_DIR); s3: Amazon S3, Cloudflare R2, MinIO o cualquier servicio compatible. */
    STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
    S3_BUCKET: z.string().default(''),
    S3_REGION: z.string().default('auto'),
    /** Vacío para AWS; https://<cuenta>.r2.cloudflarestorage.com para R2; http://localhost:9000 para MinIO. */
    S3_ENDPOINT: z.string().default(''),
    S3_ACCESS_KEY_ID: z.string().default(''),
    S3_SECRET_ACCESS_KEY: z.string().default(''),
    /** Prefijo dentro del bucket (p. ej. prod/), útil si varios entornos comparten bucket. */
    S3_PREFIX: z.string().default(''),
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
    /**
     * Pasarela simulada SOLO para desarrollo: si está en true y no hay llaves de Wompi, el botón
     * "Pagar con Wompi" lleva a /pago-simulado (tarjetas de prueba de Wompi, sin cobro real).
     * Prohibida con NODE_ENV=production o WOMPI_ENV=PRODUCTION.
     */
    WOMPI_SIMULATOR: bool.default(false),
    // ---- Módulos (interruptores de lanzamiento) ----
    /** Experiencias con anfitriones: catálogo, reservas, pagos y panel de proveedor. */
    MODULO_EXPERIENCIAS: bool.default(true),
    /** Hospedaje: habitaciones, calendario y reservas pagadas de hoteles del directorio. */
    MODULO_HOSPEDAJE: bool.default(true),
    /** Pago con PayPal (USD). Además necesita PAYPAL_CLIENT_ID y PAYPAL_CLIENT_SECRET. */
    MODULO_PAYPAL: bool.default(true),
    // ---- Datos legales de la empresa (pie de página, correos, facturas) ----
    EMPRESA_RAZON_SOCIAL: z.string().max(160).default(''),
    EMPRESA_NIT: z.string().max(20).default(''),
    EMPRESA_RNT: z.string().max(20).default(''),
    EMPRESA_DIRECCION: z.string().max(200).default(''),
    EMPRESA_CORREO: z.string().max(160).default(''),
    EMPRESA_TELEFONO: z.string().max(30).default(''),
    // ---- Alertas de operación ----
    /** Correo que recibe alertas (pagos atascados, fallos del worker). Vacío = sin alertas por correo. */
    ALERTAS_CORREO: z.string().default(''),
    /** Bot de Telegram para alertas (crea uno con @BotFather). Ambos vacíos = sin Telegram. */
    TELEGRAM_BOT_TOKEN: z.string().default(''),
    TELEGRAM_CHAT_ID: z.string().default(''),
    /** Webhook entrante de Slack, Discord, Google Chat o Microsoft Teams para las alertas. */
    OPS_ALERT_WEBHOOK_URL: z.string().default(''),
    /** Revisa cada 15 min con Wompi los pagos que siguen pendientes tras 30 min (por si el webhook no llegó). */
    CONCILIACION_PAGOS: bool.default(true),
    // ---- Correo ----
    /**
     * log: solo registra (desarrollo); smtp: envía con SMTP_URL (SES, Brevo, Gmail Workspace…);
     * resend / postmark: envía por la API HTTP del proveedor con MAIL_API_KEY (sin SMTP).
     */
    MAIL_DRIVER: z.enum(['log', 'smtp', 'resend', 'postmark', 'disabled']).default('log'),
    /** Llave de API de Resend (re_…) o token de servidor de Postmark. */
    MAIL_API_KEY: z.string().default(''),
    MAIL_FROM: z.string().default('TravelCol.online <no-responder@travelcol.online>'),
    /** smtps://usuario:clave@servidor:465 o smtp://usuario:clave@servidor:587 */
    SMTP_URL: z.string().default(''),
    /** Carpeta donde, en desarrollo, se guarda el HTML de cada correo para revisarlo en el navegador. */
    MAIL_PREVIEW_DIR: z.string().default(''),
    /**
     * Solo desarrollo y pruebas: TODOS los correos (de cualquier usuario) se envían a esta dirección,
     * con el destinatario original en el asunto. Sirve para probar registros y ventas con un solo buzón.
     */
    MAIL_REDIRECT_TO: z.union([z.literal(''), z.email()]).default(''),
    // ---- PayPal (reservas de turistas extranjeros, cobro en USD) ----
    PAYPAL_CLIENT_ID: z.string().default(''),
    PAYPAL_CLIENT_SECRET: z.string().default(''),
    PAYPAL_WEBHOOK_ID: z.string().default(''),
    PAYPAL_API_URL: z.url().default('https://api-m.sandbox.paypal.com'),
    PAYPAL_ENV: z.enum(['SANDBOX', 'PRODUCTION']).default('SANDBOX'),
    /** Pesos por dólar con los que se convierte el total. Actualízalo con la TRM vigente + margen cambiario. */
    PAYPAL_COP_PER_USD: z.coerce.number().min(1000).max(20000).default(4200),
    // ---- Pago directo a negocios y proveedores (Wompi Pagos a terceros) ----
    /** disabled: las transferencias quedan programadas y la administración las registra a mano; wompi: se envían solas. */
    PAYOUTS_DRIVER: z.enum(['disabled', 'wompi']).default('disabled'),
    WOMPI_PAYOUTS_API_URL: z.url().default('https://api.sandbox.payouts.wompi.co/v1'),
    WOMPI_PAYOUTS_API_KEY: z.string().default(''),
    WOMPI_PAYOUTS_PRINCIPAL_ID: z.string().default(''),
    /** Cuenta de origen en Wompi (GET /accounts). */
    WOMPI_PAYOUTS_ACCOUNT_ID: z.string().default(''),
    /** Secreto de integración técnica de Pagos a terceros (firma de eventos). */
    WOMPI_PAYOUTS_EVENTS_SECRET: z.string().default(''),
    /**
     * Cuándo se transfiere: AFTER_SERVICE (24 h después de la experiencia o de la llegada al hotel),
     * ON_APPROVAL (apenas se aprueba el pago) o AFTER_CANCEL_WINDOW (al cerrar el plazo de reembolso).
     */
    PAYOUT_TIMING: z.enum(['AFTER_SERVICE', 'ON_APPROVAL', 'AFTER_CANCEL_WINDOW']).default('AFTER_SERVICE'),
    /** Costo estimado de la pasarela que se descuenta al hotel (tarifa Wompi: % + fijo, más IVA). */
    GATEWAY_FEE_BPS: z.coerce.number().int().min(0).max(1000).default(265),
    GATEWAY_FEE_FIXED_COP: z.coerce.number().int().min(0).max(10000).default(700),
    GATEWAY_FEE_VAT_BPS: z.coerce.number().int().min(0).max(3000).default(1900),
  })
  .superRefine((env, ctx) => {
    if (env.STORAGE_DRIVER === 's3') {
      for (const k of ['S3_BUCKET', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY'] as const) {
        if (!env[k]) ctx.addIssue({ code: 'custom', path: [k], message: `STORAGE_DRIVER=s3 requiere ${k}` });
      }
    }
    if (Boolean(env.TELEGRAM_BOT_TOKEN) !== Boolean(env.TELEGRAM_CHAT_ID)) {
      ctx.addIssue({ code: 'custom', path: ['TELEGRAM_CHAT_ID'], message: 'Las alertas de Telegram requieren TELEGRAM_BOT_TOKEN y TELEGRAM_CHAT_ID' });
    }
    if ((env.MAIL_DRIVER === 'resend' || env.MAIL_DRIVER === 'postmark') && !env.MAIL_API_KEY) {
      ctx.addIssue({ code: 'custom', path: ['MAIL_API_KEY'], message: `MAIL_DRIVER=${env.MAIL_DRIVER} requiere MAIL_API_KEY` });
    }
    if (env.OPS_ALERT_WEBHOOK_URL && !/^https:\/\//.test(env.OPS_ALERT_WEBHOOK_URL)) {
      ctx.addIssue({ code: 'custom', path: ['OPS_ALERT_WEBHOOK_URL'], message: 'OPS_ALERT_WEBHOOK_URL debe ser https://' });
    }
    if (env.MAIL_DRIVER === 'smtp' && !env.SMTP_URL) ctx.addIssue({ code: 'custom', path: ['SMTP_URL'], message: 'MAIL_DRIVER=smtp requiere SMTP_URL' });
    if (env.PAYOUTS_DRIVER === 'wompi') {
      for (const key of ['WOMPI_PAYOUTS_API_KEY', 'WOMPI_PAYOUTS_PRINCIPAL_ID', 'WOMPI_PAYOUTS_ACCOUNT_ID', 'WOMPI_PAYOUTS_EVENTS_SECRET'] as const) {
        if (!env[key]) ctx.addIssue({ code: 'custom', path: [key], message: 'PAYOUTS_DRIVER=wompi la requiere' });
      }
    }
    if (env.WOMPI_SIMULATOR && (env.NODE_ENV === 'production' || env.WOMPI_ENV === 'PRODUCTION')) {
      ctx.addIssue({ code: 'custom', path: ['WOMPI_SIMULATOR'], message: 'La pasarela simulada solo se permite en desarrollo y pruebas' });
    }
    if (env.MAIL_REDIRECT_TO && env.NODE_ENV === 'production') {
      ctx.addIssue({ code: 'custom', path: ['MAIL_REDIRECT_TO'], message: 'Desviar todos los correos solo se permite en desarrollo y pruebas' });
    }
    if (env.NODE_ENV !== 'production') return;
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
  // Alias: algunos .env de desarrollo usan PAYMENTS_SIMULATOR; el nombre oficial es WOMPI_SIMULATOR.
  const raw = source.WOMPI_SIMULATOR === undefined && source.PAYMENTS_SIMULATOR !== undefined ? { ...source, WOMPI_SIMULATOR: source.PAYMENTS_SIMULATOR } : source;
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n  ');
    throw new Error(`Configuración inválida:\n  ${issues}`);
  }
  return withSimulator(parsed.data);
}

/** Llaves fijas de la pasarela simulada (no son secretas: solo sirven en local, sin dinero). */
export const SIMULATOR_KEYS = {
  public: 'pub_test_SIMULADOR_LOCAL',
  private: 'prv_test_SIMULADOR_LOCAL',
  integrity: 'test_integrity_SIMULADOR_LOCAL',
  events: 'test_events_SIMULADOR_LOCAL',
} as const;

function withSimulator(e: Env): Env {
  if (!e.WOMPI_SIMULATOR || e.WOMPI_PUBLIC_KEY) return e;
  return {
    ...e,
    WOMPI_PUBLIC_KEY: SIMULATOR_KEYS.public,
    WOMPI_PRIVATE_KEY: SIMULATOR_KEYS.private,
    WOMPI_INTEGRITY_SECRET: SIMULATOR_KEYS.integrity,
    WOMPI_EVENTS_SECRET: SIMULATOR_KEYS.events,
    WOMPI_CHECKOUT_URL: `${e.WEB_URL.replace(/\/$/, '')}/pago-simulado`,
    WOMPI_VERIFY_WITH_API: false,
  };
}

/** true cuando los pagos Wompi van a la pasarela simulada local. */
export const simulatorActive = () => env().WOMPI_PUBLIC_KEY === SIMULATOR_KEYS.public;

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
