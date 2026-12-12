import { z } from 'zod';
import { weeklyHoursSchema } from './hours-schema';
import {
  SERVICE_DURATIONS,
  SERVICE_DURATION_RANGES,
  BUSINESS_SORTS,
  MAX_BILLING_MONTHS,
  PAYOUT_METHODS,
  PAYOUT_ACCOUNT_TYPES,
  PAYOUT_LEGAL_ID_TYPES,
  ONLINE_COVERAGE,
  dominioDe,
} from './catalog';
import {
  CANCELLATION_POLICIES,
  PQR_TYPES,
  PROVIDER_DOCUMENT_TYPES,
  SERVICE_STATUSES,
  BOOKING_STATUSES,
  PAYMENT_STATUSES,
  USER_ROLES,
  BUSINESS_PAYMENT_METHODS,
  BUSINESS_STATUSES,
  BUSINESS_INVOICE_STATUSES,
} from './enums';

const trimmed = (min: number, max: number) => z.string().trim().min(min).max(max);
const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email({ message: 'Ingresa un correo electrónico válido' }));
/** Teléfono colombiano: móvil (3xx xxx xxxx) o fijo (60x xxx xxxx), con +57 opcional. */
export const colombianPhone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s()-]/g, ''))
  .pipe(
    z
      .string()
      .regex(/^(\+57)?(3\d{9}|60\d{8})$/, 'Ingresa un teléfono colombiano válido, p. ej. 300 123 4567'),
  );

export const passwordSchema = z
  .string()
  .min(10, 'La contraseña debe tener al menos 10 caracteres')
  .max(128, 'La contraseña no puede superar 128 caracteres')
  .refine((v) => /[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(v) && /\d/.test(v), {
    message: 'Incluye al menos una letra y un número',
  });

// ---------- Identidad ----------
export const registerSchema = z
  .object({
    fullName: trimmed(3, 120),
    email,
    password: passwordSchema,
    /** Obligatorio: lo usan los anfitriones y soporte para contactar al viajero. */
    phone: colombianPhone,
    acceptTerms: z.literal(true, { message: 'Debes aceptar los términos y la política de privacidad' }),
    marketingOptIn: z.boolean().default(false),
  })
  .strict();
export type RegisterInput = z.input<typeof registerSchema>;

export const loginSchema = z.object({ email, password: z.string().min(1).max(128) }).strict();
export type LoginInput = z.infer<typeof loginSchema>;

/** Código de 6 dígitos de la app autenticadora o código de recuperación (XXXX-XXXX). */
export const mfaCodeSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^(\d{6}|[A-Z2-9]{4}-?[A-Z2-9]{4})$/, 'Escribe el código de 6 dígitos o un código de recuperación'),
  })
  .strict();
export type MfaCodeInput = z.infer<typeof mfaCodeSchema>;

/** Desactivar el segundo factor exige la contraseña y un código vigente. */
export const mfaDisableSchema = z.object({ password: z.string().min(1).max(128), code: mfaCodeSchema.shape.code }).strict();

export const forgotPasswordSchema = z.object({ email }).strict();
export const resetPasswordSchema = z
  .object({ token: z.string().min(20).max(200), password: passwordSchema })
  .strict();
export const verifyEmailSchema = z.object({ token: z.string().min(20).max(200) }).strict();

export const updateProfileSchema = z
  .object({
    fullName: trimmed(3, 120).optional(),
    /** Se puede cambiar, no borrar: el celular es obligatorio en la cuenta. */
    phone: colombianPhone.optional(),
    marketingOptIn: z.boolean().optional(),
  })
  .strict();

// ---------- Proveedores ----------
const nit = z
  .string()
  .trim()
  .regex(/^\d{6,10}(-\d)?$/, 'NIT o cédula sin puntos, con dígito de verificación opcional (p. ej. 900123456-7)');

export const providerApplicationSchema = z
  .object({
    businessName: trimmed(3, 120),
    legalName: trimmed(3, 160),
    taxId: nit,
    rntNumber: z
      .string()
      .trim()
      .regex(/^\d{3,8}$/, 'El RNT es numérico')
      .optional(),
    contactPhone: colombianPhone,
    description: trimmed(30, 2000),
    destinationSlug: z.string().trim().max(80),
    acceptProviderTerms: z.literal(true, { message: 'Debes aceptar las condiciones para proveedores' }),
  })
  .strict();
export type ProviderApplicationInput = z.input<typeof providerApplicationSchema>;

export const updateProviderSchema = z
  .object({
    businessName: trimmed(3, 120).optional(),
    description: trimmed(30, 2000).optional(),
    contactPhone: colombianPhone.optional(),
    rntNumber: z.string().trim().regex(/^\d{3,8}$/).optional(),
  })
  .strict();

export const providerDocumentTypeSchema = z.enum(PROVIDER_DOCUMENT_TYPES);

// ---------- Catálogo ----------

export const serviceSearchSchema = z
  .object({
    q: z.string().trim().max(80).optional(),
    destination: z.string().trim().max(80).optional(),
    category: z.string().trim().max(80).optional(),
    minPrice: z.coerce.number().int().min(0).max(100_000_000).optional(),
    maxPrice: z.coerce.number().int().min(0).max(100_000_000).optional(),
    date: z.iso.date().optional(),
    participants: z.coerce.number().int().min(1).max(50).optional(),
    /** Duración: hasta 3 h, de 3 a 6 h, más de 6 h en un día, o varios días. */
    duration: z.enum(SERVICE_DURATIONS).optional(),
    /** Calificación mínima (promedio de reseñas publicadas). */
    rating: z.coerce.number().int().min(1).max(5).optional(),
    /** "1" = apta para niños (sin edad mínima o desde 12 años o menos). */
    family: z.enum(['1']).optional(),
    /** Solo estas políticas de cancelación. */
    cancellation: z.enum(CANCELLATION_POLICIES).optional(),
    /** "1" = solo experiencias con oferta vigente. */
    offer: z.enum(['1']).optional(),
    /** "1" = solo anfitriones con RNT verificado. */
    rnt: z.enum(['1']).optional(),
    sort: z.enum(['relevance', 'price_asc', 'price_desc', 'rating', 'newest']).default('relevance'),
    page: z.coerce.number().int().min(1).max(500).default(1),
    pageSize: z.coerce.number().int().min(1).max(48).default(12),
  })
  .strict();
export type ServiceSearchInput = z.input<typeof serviceSearchSchema>;

export const serviceUpsertSchema = z
  .object({
    title: trimmed(8, 120),
    summary: trimmed(20, 240),
    description: trimmed(80, 8000),
    categorySlug: z.string().trim().max(80),
    destinationSlug: z.string().trim().max(80),
    priceCop: z.coerce
      .number()
      .int('El precio debe ser un número entero de pesos')
      .min(5_000, 'El precio mínimo es $5.000')
      .max(20_000_000),
    durationMinutes: z.coerce.number().int().min(30).max(60 * 24 * 14),
    minParticipants: z.coerce.number().int().min(1).max(50).default(1),
    maxParticipantsPerBooking: z.coerce.number().int().min(1).max(50).default(10),
    meetingPoint: trimmed(5, 240),
    latitude: z.coerce.number().min(-4.3).max(13.5).nullable().optional(),
    longitude: z.coerce.number().min(-82).max(-66).nullable().optional(),
    includes: z.array(trimmed(2, 120)).max(20).default([]),
    excludes: z.array(trimmed(2, 120)).max(20).default([]),
    requirements: z.array(trimmed(2, 160)).max(20).default([]),
    cancellationPolicy: z.enum(CANCELLATION_POLICIES),
    minAge: z.coerce.number().int().min(0).max(99).nullable().optional(),
  })
  .strict()
  .refine((v) => v.minParticipants <= v.maxParticipantsPerBooking, {
    message: 'El mínimo de participantes no puede superar el máximo por reserva',
    path: ['minParticipants'],
  });
export type ServiceUpsertInput = z.input<typeof serviceUpsertSchema>;
export const serviceUpdateSchema = serviceUpsertSchema;

export const availabilityCreateSchema = z
  .object({
    /** Fecha-hora local de Colombia en formato ISO sin zona (YYYY-MM-DDTHH:mm). */
    startsAtLocal: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, 'Formato AAAA-MM-DDTHH:mm'),
    capacity: z.coerce.number().int().min(1).max(500),
    repeatDays: z.coerce.number().int().min(0).max(90).default(0),
  })
  .strict();
export type AvailabilityCreateInput = z.input<typeof availabilityCreateSchema>;

export const availabilityUpdateSchema = z
  .object({ capacity: z.coerce.number().int().min(0).max(500).optional(), closed: z.boolean().optional() })
  .strict();

// ---------- Reservas ----------
export const createBookingSchema = z
  .object({
    availabilityId: z.uuid(),
    participants: z.array(z.object({ fullName: trimmed(3, 120) }).strict()).min(1).max(50),
    contactPhone: colombianPhone,
    notes: z.string().trim().max(500).optional(),
  })
  .strict();
export type CreateBookingInput = z.input<typeof createBookingSchema>;

export const cancelBookingSchema = z.object({ reason: trimmed(5, 500) }).strict();

export const reviewCreateSchema = z
  .object({ rating: z.coerce.number().int().min(1).max(5), comment: trimmed(20, 2000) })
  .strict();

// ---------- Administración ----------
export const adminProviderStatusSchema = z
  .object({ status: z.enum(['APPROVED', 'SUSPENDED']), reason: trimmed(5, 500).optional() })
  .strict();
export const adminServiceModerationSchema = z
  .object({ decision: z.enum(['PUBLISH', 'REJECT', 'ARCHIVE']), reason: trimmed(5, 500).optional() })
  .strict()
  .refine((v) => v.decision === 'PUBLISH' || !!v.reason, {
    message: 'Indica el motivo del rechazo o archivo',
    path: ['reason'],
  });
export const adminDocumentReviewSchema = z
  .object({ status: z.enum(['VERIFIED', 'REJECTED']), notes: z.string().trim().max(500).optional() })
  .strict();
export const adminUserStatusSchema = z
  .object({ status: z.enum(['ACTIVE', 'SUSPENDED']), reason: trimmed(5, 500) })
  .strict();
export const adminUserRoleSchema = z.object({ role: z.enum(USER_ROLES), reason: trimmed(5, 500) }).strict();
export const commissionSettingSchema = z
  .object({ commissionBps: z.coerce.number().int().min(0).max(5000), reason: trimmed(5, 500) })
  .strict();
export const refundDecisionSchema = z
  .object({
    decision: z.enum(['MARK_EXECUTED', 'REJECT']),
    externalReference: z.string().trim().max(120).optional(),
    notes: trimmed(5, 500),
  })
  .strict()
  .refine((v) => v.decision === 'REJECT' || !!v.externalReference, {
    message: 'Registra la referencia del reembolso ejecutado en Wompi',
    path: ['externalReference'],
  });
export const settlementCreateSchema = z
  .object({ providerId: z.uuid(), periodEnd: z.iso.date() })
  .strict();
export const settlementPaySchema = z
  .object({ payoutReference: trimmed(3, 120), notes: z.string().trim().max(500).optional() })
  .strict();
export const reviewModerationSchema = z
  .object({ status: z.enum(['PUBLISHED', 'HIDDEN']), reason: trimmed(5, 300) })
  .strict();

export const paginationSchema = z
  .object({
    page: z.coerce.number().int().min(1).max(1000).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();
export const adminListSchema = paginationSchema.extend({
  status: z.string().trim().max(40).optional(),
  q: z.string().trim().max(80).optional(),
});
export const adminBookingListSchema = paginationSchema.extend({
  status: z.enum(BOOKING_STATUSES).optional(),
});
export const adminPaymentListSchema = paginationSchema.extend({
  status: z.enum(PAYMENT_STATUSES).optional(),
});
export const serviceStatusFilter = z.enum(SERVICE_STATUSES);

// ---------- Directorio de negocios ----------
const optionalText = (min: number, max: number) =>
  z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), trimmed(min, max).optional());
const optionalPhone = z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), colombianPhone.optional());



/** Ajuste manual de meses pagados por la administración (negativo = restar). */
export const monthAdjustSchema = z
  .object({
    months: z.coerce.number().int().min(-MAX_BILLING_MONTHS).max(MAX_BILLING_MONTHS).refine((n) => n !== 0, 'Indica cuántos meses sumar o restar'),
    reason: trimmed(5, 300),
  })
  .strict();

const businessFields = {
  name: trimmed(3, 120),
  categoryId: z.uuid(),
  destinationId: z.uuid(),
  planId: z.uuid(),
  description: trimmed(30, 2000),
  /** Obligatoria para negocios con local; los negocios en línea pueden dejarla vacía. */
  address: optionalText(5, 200),
  neighborhood: optionalText(2, 120),
  /** Negocio que vende o atiende solo por internet, con su propio dominio (website). */
  isOnline: z.boolean().optional(),
  /** Negocio en línea que también tiene local físico (solo planes con hybridEnabled: Premium). */
  isHybrid: z.boolean().optional(),
  onlineCoverage: z.enum(ONLINE_COVERAGE).optional(),
  phone: colombianPhone,
  whatsapp: optionalPhone,
  openingHours: optionalText(3, 200),
  /** Horario estructurado por día; null lo borra. */
  weeklyHours: weeklyHoursSchema.nullable().optional(),
  /** Ubicación en el mapa (dentro de Colombia); null la borra. */
  location: z
    .object({ lat: z.number().min(-4.3).max(13.6), lng: z.number().min(-82).max(-66) })
    .strict()
    .nullable()
    .optional(),
  website: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.url({ protocol: /^https$/, message: 'Usa una dirección https:// válida' }).max(200).optional(),
  ),
  /** Registro Nacional de Turismo: obligatorio para hoteles y hospedajes (lo valida la API según la categoría). */
  rntNumber: z.preprocess(
    (v) => (typeof v === 'string' ? (v.replace(/\D/g, '') || undefined) : v),
    z.string().regex(/^\d{3,10}$/, 'El RNT tiene entre 3 y 10 dígitos').optional(),
  ),
  /** Meses que cubre cada cuota: 1, 6, 12, 24, 36, 48 o el número que quieras (1–48). */
  billingMonths: z.coerce.number().int('Meses enteros').min(1, 'Mínimo 1 mes').max(MAX_BILLING_MONTHS, `Máximo ${MAX_BILLING_MONTHS} meses`).optional(),
};

/** Registro de un negocio por su dueño: queda en revisión hasta que la administración lo apruebe. */
export const businessCreateSchema = z
  .object({
    ...businessFields,
    acceptTerms: z.literal(true, { message: 'Debes aceptar las condiciones de la suscripción mensual' }),
    /** Código de otro negocio que te invitó a TravelCol (opcional). */
    referralCode: z.preprocess((v) => (typeof v === 'string' ? v.trim().toUpperCase() || undefined : v), z.string().regex(/^[A-Z0-9]{6,10}$/, 'El código de referido no es válido').optional()),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (v.isOnline) {
      if (!dominioDe(v.website)) ctx.addIssue({ code: 'custom', path: ['website'], message: 'Escribe la dirección de tu tienda en línea con tu dominio (https://tudominio.com)' });
    }
    if ((!v.isOnline || v.isHybrid) && !v.address) {
      ctx.addIssue({ code: 'custom', path: ['address'], message: 'Escribe la dirección del local' });
    }
  });
export type BusinessCreateInput = z.input<typeof businessCreateSchema>;

/** Edición por el dueño (el plan se cambia desde la próxima cuota). */
export const businessUpdateSchema = z.object(businessFields).partial().strict();

export const businessSearchSchema = z
  .object({
    q: z.string().trim().max(80).optional(),
    category: z.string().trim().max(80).optional(),
    destination: z.string().trim().max(80).optional(),
    /** "1" = solo negocios abiertos en este momento (hora de Colombia). */
    abierto: z.enum(['1']).optional(),
    /** "1" = solo negocios con WhatsApp. */
    whatsapp: z.enum(['1']).optional(),
    /** Calificación mínima (promedio de reseñas publicadas). */
    calificacion: z.coerce.number().int().min(1).max(5).optional(),
    /** "1" = solo negocios verificados por la administración. */
    verificado: z.enum(['1']).optional(),
    /** "1" = solo negocios en línea (con su dominio); "0" = solo con local. */
    enLinea: z.enum(['0', '1']).optional(),
    /** "1" = solo negocios en línea con dominio verificado. */
    dominio: z.enum(['1']).optional(),
    /** Hospedaje con cupo para estas fechas (AAAA-MM-DD; noches de llegada a salida − 1). */
    llegada: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha no válida').optional(),
    salida: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha no válida').optional(),
    huespedes: z.coerce.number().int().min(1).max(30).optional(),
    orden: z.enum(BUSINESS_SORTS).default('destacados'),
    page: z.coerce.number().int().min(1).max(1000).default(1),
    pageSize: z.coerce.number().int().min(1).max(48).default(24),
  })
  .strict()
  .refine((v) => !v.llegada === !v.salida, { message: 'Indica llegada y salida', path: ['salida'] })
  .refine((v) => {
    if (!v.llegada || !v.salida) return true;
    const noches = (Date.parse(`${v.salida}T00:00:00Z`) - Date.parse(`${v.llegada}T00:00:00Z`)) / 86_400_000;
    return Number.isInteger(noches) && noches >= 1 && noches <= 30;
  }, { message: 'Entre 1 y 30 noches', path: ['salida'] });

/** Ubicaciones para el mapa de un municipio. */
export const businessMapSchema = z
  .object({
    destination: z.string().trim().max(80).optional(),
    category: z.string().trim().max(80).optional(),
  })
  .strict();

/** Reseña de un negocio. Llega como multipart (con hasta 3 fotos), por eso la calificación se convierte. */
export const businessReviewCreateSchema = z
  .object({ rating: z.coerce.number().int().min(1).max(5), comment: trimmed(15, 1500) })
  .strict();

export const adminBusinessReviewListSchema = paginationSchema.extend({
  status: z.enum(['PUBLISHED', 'HIDDEN']).optional(),
});

export const adminBusinessListSchema = paginationSchema.extend({
  status: z.enum(BUSINESS_STATUSES).optional(),
  q: z.string().trim().max(80).optional(),
});
export const adminInvoiceListSchema = paginationSchema.extend({
  status: z.enum(BUSINESS_INVOICE_STATUSES).optional(),
});
export const adminBusinessReviewSchema = z
  .object({ decision: z.enum(['APPROVE', 'REJECT']), notes: trimmed(5, 500) })
  .strict();
export const adminBusinessStatusSchema = z
  .object({ status: z.enum(['SUSPENDED', 'ACTIVE']), reason: trimmed(5, 500) })
  .strict();
export const invoicePaySchema = z
  .object({
    method: z.enum(BUSINESS_PAYMENT_METHODS),
    reference: trimmed(3, 120),
    notes: optionalText(3, 500),
  })
  .strict();
export const invoiceVoidSchema = z.object({ reason: trimmed(5, 500) }).strict();

// ---------- Contacto / PQR ----------
export const contactSchema = z
  .object({
    fullName: trimmed(3, 120),
    email,
    phone: colombianPhone,
    type: z.enum(PQR_TYPES),
    subject: trimmed(5, 160),
    message: trimmed(20, 4000),
    acceptPrivacy: z.literal(true, { message: 'Debes autorizar el tratamiento de datos para responderte' }),
  })
  .strict();
export type ContactInput = z.input<typeof contactSchema>;

// ---------------------------------------------------------------- Pago directo (Wompi Pagos a terceros)

/** Cuenta donde un negocio o proveedor recibe sus ventas. Nequi y Daviplata usan el celular como número. */
export const payoutAccountSchema = z
  .object({
    method: z.enum(PAYOUT_METHODS),
    bankId: z.string().trim().min(1).max(64),
    bankName: trimmed(2, 80),
    accountType: z.enum(PAYOUT_ACCOUNT_TYPES),
    accountNumber: z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s-]/g, ''))
      .pipe(z.string().regex(/^\d{6,20}$/, 'Escribe solo los números de la cuenta (6 a 20 dígitos)')),
    holderName: trimmed(3, 120),
    legalIdType: z.enum(PAYOUT_LEGAL_ID_TYPES),
    legalId: z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s.-]/g, ''))
      .pipe(z.string().regex(/^[0-9A-Za-z]{5,15}$/, 'Documento no válido')),
    email: z.email().max(254),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (v.method !== 'BANK' && !/^3\d{9}$/.test(v.accountNumber)) {
      ctx.addIssue({ code: 'custom', path: ['accountNumber'], message: 'Para Nequi o Daviplata escribe el celular de 10 dígitos' });
    }
  });
export type PayoutAccountInput = z.infer<typeof payoutAccountSchema>;

export const payoutAccountReviewSchema = z
  .object({ decision: z.enum(['VERIFY', 'REJECT']), notes: z.string().trim().max(300).optional() })
  .strict()
  .refine((v) => v.decision === 'VERIFY' || (v.notes?.length ?? 0) >= 5, { path: ['notes'], message: 'Explica por qué la rechazas' });
