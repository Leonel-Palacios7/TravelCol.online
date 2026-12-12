import type { WeeklyHours } from '@travelcol/contracts';
export interface DestinationRow {
  id: string;
  slug: string;
  name: string;
  department: string;
  summary: string;
  isPilot: boolean;
  /** `businesses` (comercios publicados) solo viene en el listado de destinos. */
  _count: { services: number; businesses?: number };
}

export interface CategoryRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  _count: { services: number };
}

export interface ReviewRow {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  authorName: string;
  verifiedBooking: boolean;
}
export interface ProviderMe {
  id: string; slug: string; businessName: string; legalName: string; taxId: string; rntNumber: string | null; rntVerified: boolean;
  contactPhone: string; description: string; status: string;
  documents: Array<{ id: string; type: string; originalName: string; status: string; reviewNotes: string | null; createdAt: string; sizeBytes?: number }>;
}
export interface ProviderBookingRow {
  id: string; code: string; status: string; serviceTitle: string; startsAt: string; participants: number; participantNames: string[];
  customerName: string; contactPhone: string; notes: string | null; subtotalCop: number; commissionCop: number; providerNetCop: number;
}
export interface LedgerRow { id: string; type: string; amountCop: number; description: string; createdAt: string; settlementId: string | null; booking: { code: string } | null }

// ---------- Directorio de negocios ----------
export interface BusinessCategoryRow {
  id: string; slug: string; name: string; description: string; icon: string; adultsOnly: boolean; supportsLodging?: boolean;
  _count: { businesses: number };
}
export interface PlanRow {
  id: string; slug: string; name: string; nameEn?: string | null; description: string; descriptionEn?: string | null; priceCop: number; features: string[]; isFeatured: boolean;
  maxPhotos?: number; statsEnabled?: boolean; linksEnabled?: boolean; hybridEnabled?: boolean;
}
export interface GeoPoint { lat: number; lng: number }
export interface BusinessReviewItem {
  id: string; rating: number; comment: string; createdAt: string; author: string; photos: Array<{ id: string; url: string }>;
  /** El autor tuvo una estadía confirmada reservada por TravelCol. */
  stayed?: boolean;
}
export interface BusinessReviewPage extends Paged<BusinessReviewItem> { distribution: Record<string, number> }
export interface AdminBusinessReviewRow extends BusinessReviewItem {
  status: string; moderationNote: string | null; business: { name: string; slug: string };
}
export interface BusinessPin {
  slug: string; name: string; lat: number; lng: number; address: string; rating: { avg: number; count: number };
  category: { slug: string; name: string; icon: string };
}
export interface MediaItem { id: string; url: string; alt: string; credit: string | null; sortOrder?: number }
export interface BusinessPublic {
  photos: MediaItem[]; cover: MediaItem | null; rntNumber: string | null;
  /** Logo propio (solo plan Premium). */ logoUrl?: string | null;
  /** Impulso de temporada vigente: sale primero en el directorio con «Patrocinado». */ sponsored?: boolean;
  id: string; slug: string; name: string; description: string; address: string; neighborhood: string | null;
  phone: string; whatsapp: string | null; openingHours: string | null; website: string | null; isDemo: boolean;
  weeklyHours: WeeklyHours | null; location: GeoPoint | null; rating: { avg: number; count: number };
  lodgingFromCop: number | null;
  verified: boolean; responseRate: number | null; responseMinutes: number | null;
  /** RNT verificado por la administración; sin él no se venden habitaciones. */ rntVerified?: boolean; lodgingEnabled?: boolean;
  category: { slug: string; name: string; icon: string; adultsOnly: boolean; supportsLodging: boolean };
  destination: { slug: string; name: string; department: string };
  plan: { slug: string; name: string; isFeatured: boolean };
  /** Negocio en línea con dominio propio. */
  isOnline?: boolean; isHybrid?: boolean; domain?: string | null; domainVerified?: boolean; onlineCoverage?: 'MUNICIPIO' | 'DEPARTAMENTO' | 'NACIONAL' | null;
}
export interface Paged<T> { items: T[]; total: number; page: number; pageSize: number }
export interface InvoiceRow {
  id: string; code: string; periodStart: string; periodEnd: string; amountCop: number; dueAt: string; status: string;
  paidAt: string | null; paymentMethod: string | null; paymentReference: string | null; notes: string | null;
  months?: number; bonusMonths?: number;
}
export interface MyBusiness {
  id: string; slug: string; name: string; status: string; description: string; address: string; neighborhood: string | null;
  phone: string; whatsapp: string | null; openingHours: string | null; website: string | null;
  weeklyHours: WeeklyHours | null; location: GeoPoint | null; rating: { avg: number; count: number };
  categoryId: string; destinationId: string; planId: string;
  rntNumber?: string | null; rntVerifiedAt?: string | null; billingMonths?: number;
  isOnline?: boolean; isHybrid?: boolean; domain?: string | null; domainVerifiedAt?: string | null; onlineCoverage?: 'MUNICIPIO' | 'DEPARTAMENTO' | 'NACIONAL' | null;
  referralCode?: string | null; referralCreditMonths?: number; referrals?: { invited: number; rewarded: number; max: number; months: number };
  paidThrough: string | null; trialEndsAt?: string | null; reviewNotes: string | null; createdAt: string;
  verifiedAt?: string | null; responseRate?: number | null; responseMinutes?: number | null;
  category: { name: string; slug: string; supportsLodging?: boolean }; destination: { name: string }; plan: { id: string; name: string; priceCop: number };
  invoices: InvoiceRow[];
}
export interface MonthAdjustmentRow {
  id: string; months: number; reason: string; actorId: string; paidThroughBefore: string | null; paidThroughAfter: string; createdAt: string;
}
export interface AdminBusinessRow {
  billingMonths?: number; isOnline?: boolean; isHybrid?: boolean; domain?: string | null; domainVerifiedAt?: string | null;
  id: string; slug: string; name: string; status: string; paidThrough: string | null; createdAt: string; isDemo: boolean; description: string;
  owner: { fullName: string; email: string }; category: { name: string }; plan: { name: string; priceCop: number }; _count: { invoices: number };
}
export interface AdminInvoiceRow extends InvoiceRow {
  business: { id: string; name: string; slug: string; status: string }; plan: { name: string };
}

export interface LodgingRoomPublic {
  id: string; name: string; description: string; maxGuests: number; beds: string; units: number; basePriceCop: number; amenities: string[];
  photos?: MediaItem[];
  promo: { percent: number; endsAt: string; priceFromCop: number } | null;
  quote: {
    nights: Array<{ date: string; priceCop: number; listPriceCop: number; available: number }>; available: number; totalCop: number;
    listTotalCop: number; discountPercent: number; fitsGuests: boolean; bookable: boolean;
  } | null;
}
export interface LodgingRoomOwner extends Omit<LodgingRoomPublic, 'quote' | 'promo'> { isActive: boolean; sortOrder: number; promoPercent: number | null; promoEndsAt: string | null }

/** Respuesta de GET /offers. */
export interface OffersResponse {
  experiences: import('@travelcol/contracts').ServiceCardDto[];
  lodging: Array<{
    business: {
      id: string; slug: string; name: string; neighborhood: string | null; isDemo: boolean; verified: boolean; rating: { avg: number; count: number };
      category: { slug: string; name: string; icon: string }; destination: { slug: string; name: string; department: string };
    };
    room: { id: string; name: string; maxGuests: number };
    cover: { url: string; alt: string } | null;
    promo: { percent: number; endsAt: string; listPriceCop: number; priceFromCop: number };
  }>;
}
export interface LodgingBookingRow {
  id: string; code: string; status: string; roomId: string; roomName: string; businessName: string; businessSlug?: string;
  checkIn: string; checkOut: string; nights: number; guests: number; nightlyPrices: Array<{ date: string; priceCop: number }>;
  totalCop: number; discountPercent?: number | null; contactPhone: string; notes: string | null; holdExpiresAt: string | null; confirmedAt: string | null; createdAt: string;
  guest?: { fullName: string };
  payout?: { status: string; payoutCop: number | null; feeCop?: number | null; commissionBps?: number; commissionCop?: number | null; reference: string | null; paidAt: string | null };
  business?: { name: string; slug: string; phone: string };
  payment?: { reference: string; providerTransactionId: string | null; paymentMethodType: string | null } | null;
  cancellationPolicy?: 'FLEXIBLE' | 'MODERATE' | 'STRICT';
  cancelledAt?: string | null;
  refund?: { percent: number | null; cop: number; status: string | null; reference: string | null; refundedAt: string | null } | null;
  /** Lo que se devolvería si el huésped cancela ahora (reservas pagadas que no han empezado). */
  cancelQuote?: { refundPercent: number; refundCop: number } | null;
}
export interface LodgingCancellation { policy: 'FLEXIBLE' | 'MODERATE' | 'STRICT'; description: string }

// ---------------------------------------------------------------- Mensajes y confianza
export interface ConversationRow {
  id: string; title: string; subtitle: string; preview: string; lastMessageAt: string; unread: boolean; blocked: boolean;
  business: { name: string; slug: string; categorySlug: string };
}
export interface ChatMessage { id: string; body: string; hasLink: boolean; createdAt: string; mine: boolean }
export interface ConversationDetail {
  id: string; role: 'viajero' | 'negocio'; blocked: boolean; counterpart: string;
  business: { name: string; slug: string; categoryName: string; categorySlug: string; verified: boolean; responseMinutes: number | null };
  stays: Array<{ code: string; checkIn: string; checkOut: string; status: string }>;
  messages: ChatMessage[];
}
export interface VerificationDoc { id: string; type: 'RUT' | 'CAMARA_COMERCIO' | 'RNT'; originalName: string; status: string; reviewNotes: string | null; createdAt: string }
export interface MyVerification { verified: boolean; verifiedAt: string | null; docs: VerificationDoc[] }
export interface AdminVerificationRow extends VerificationDoc {
  mimeType: string; sizeBytes: number; reviewedAt: string | null;
  business: { id: string; name: string; slug: string; address: string; phone: string; verifiedAt: string | null; owner: { fullName: string }; destination: { name: string } };
}
export interface AdminReportRow {
  id: string; reason: string; details: string; status: string; resolutionNote: string | null; createdAt: string; resolvedAt: string | null;
  business: { id: string; name: string; slug: string; status: string; verified: boolean; openReports: number };
  reporter: { fullName: string; email: string };
}

export interface EventPublic {
  id: string; slug: string; title: string; description: string; category: import('@travelcol/contracts').EventCategory;
  venue: string; address: string | null; lat: number | null; lng: number | null; startsAt: string; endsAt: string | null;
  priceText: string | null; organizerName: string; organizerWhatsapp: string; organizerEmail: string | null; externalUrl: string | null;
  isDemo: boolean; destination: { slug: string; name: string };
  tickets?: { slug: string; title: string; priceCop: number } | null;
  /** Evento destacado pagado y vigente. */
  featured?: boolean;
}

/** Agencia digital: servicio del catálogo y pedido de un negocio. */
export interface AgencyServiceRow {
  slug: string; name: string; nameEn: string | null; description: string; descriptionEn: string | null;
  includes: string[]; includesEn: string[]; icon: string;
}
export interface AgencyOrderRow {
  id: string; code: string; status: import('@travelcol/contracts').AgencyOrderStatus; notes: string;
  quoteCop: number | null; quoteNotes: string | null; quotedAt: string | null; paidAt: string | null;
  paymentMethod: string | null; paymentReference: string | null; deliveredAt: string | null; deliveryNotes: string | null;
  cancelledAt: string | null; cancelReason: string | null; createdAt: string; updatedAt: string;
  service: { slug: string; name: string; nameEn: string | null; icon: string };
  business: { id: string; slug: string; name: string };
  requestedBy?: { fullName: string; email: string; phone: string | null };
}

/** Extras a la carta: impulso de temporada o evento destacado. */
export interface PromoExtraRow {
  id: string; code: string; type: import('@travelcol/contracts').ExtraType; status: import('@travelcol/contracts').ExtraStatus;
  startsAt: string; endsAt: string; weeks: number; priceCop: number; paidAt: string | null;
  paymentMethod: string | null; paymentReference: string | null; cancelledAt: string | null; cancelReason: string | null; createdAt: string;
  business: { id: string; slug: string; name: string } | null;
  event: { id: string; slug: string; title: string } | null;
  destination: { slug: string; name: string };
  requestedBy?: { fullName: string; email: string; phone: string | null };
}

/** Precios vigentes de los extras (los fija la administración) y cupos por semana de las vitrinas. */
export type ExtrasPrecios = Record<import('@travelcol/contracts').ExtraType, { priceCop: number; porSemana: boolean }> & { cupos: number };
/** Semana de temporada para una vitrina, con cupos libres. */
export interface SemanaVitrina { inicio: string; fin: string; motivos: string[]; cupos: number; libres: number; priceCop: number }

/** Convenio con una alcaldía o patrocinio. */
export interface ConvenioRow {
  id: string; code: string; kind: import('@travelcol/contracts').AgreementKind; entityName: string; contactName: string | null; contactEmail: string | null;
  sponsorName: string | null; sponsorUrl: string | null; startsAt: string; endsAt: string; valueCop: number | null; notes: string | null;
  reportToken: string | null; status: 'ACTIVE' | 'CANCELLED'; createdAt: string; destination: { slug: string; name: string };
}
export interface InformeConvenio {
  entidad: string; municipio: { slug: string; name: string }; vigencia: { desde: string; hasta: string };
  periodo: { dias: number; desde: string; hasta: string }; negociosActivos: number; totalVistas: number;
  visitas: Array<{ dia: string; vistas: number }>;
  contactos: { whatsapp: number; llamadas: number; comoLlegar: number; web: number };
  masVistos: Array<{ nombre: string; slug: string | null; vistas: number }>;
  eventos: Array<{ title: string; slug: string; startsAt: string }>;
}
