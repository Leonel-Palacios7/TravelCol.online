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
export interface PlanRow { id: string; slug: string; name: string; description: string; priceCop: number; features: string[]; isFeatured: boolean }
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
export interface BusinessPublic {
  id: string; slug: string; name: string; description: string; address: string; neighborhood: string | null;
  phone: string; whatsapp: string | null; openingHours: string | null; website: string | null; isDemo: boolean;
  /** Negocio virtual: vende en línea desde su dominio. */ isOnline?: boolean;
  weeklyHours: WeeklyHours | null; location: GeoPoint | null; rating: { avg: number; count: number };
  lodgingFromCop: number | null;
  verified: boolean; responseRate: number | null; responseMinutes: number | null;
  /** RNT verificado (null si no tiene o está en verificación). */ rnt?: string | null; lodgingEnabled?: boolean;
  category: { slug: string; name: string; icon: string; adultsOnly: boolean; supportsLodging: boolean };
  destination: { slug: string; name: string; department: string };
  plan: { slug: string; name: string; isFeatured: boolean };
}
export interface Paged<T> { items: T[]; total: number; page: number; pageSize: number }
export interface InvoiceRow {
  id: string; code: string; periodStart: string; periodEnd: string; amountCop: number; dueAt: string; status: string;
  months?: number; bonusMonths?: number;
  paidAt: string | null; paymentMethod: string | null; paymentReference: string | null; notes: string | null;
}
export interface MyBusiness {
  id: string; slug: string; name: string; status: string; description: string; address: string; neighborhood: string | null;
  phone: string; whatsapp: string | null; openingHours: string | null; website: string | null; isOnline?: boolean;
  weeklyHours: WeeklyHours | null; location: GeoPoint | null; rating: { avg: number; count: number };
  categoryId: string; destinationId: string; planId: string; billingMonths: number; rntNumber?: string | null; rntVerifiedAt?: string | null;
  paidThrough: string | null; reviewNotes: string | null; createdAt: string;
  verifiedAt?: string | null; responseRate?: number | null; responseMinutes?: number | null;
  category: { name: string; slug: string; supportsLodging?: boolean }; destination: { name: string }; plan: { id: string; name: string; priceCop: number };
  invoices: InvoiceRow[];
}
export interface AdminBusinessRow {
  id: string; slug: string; name: string; status: string; paidThrough: string | null; createdAt: string; isDemo: boolean; description: string;
  billingMonths: number;
  owner: { fullName: string; email: string }; category: { name: string }; plan: { name: string; priceCop: number }; _count: { invoices: number };
}
export interface AdminInvoiceRow extends InvoiceRow {
  business: { id: string; name: string; slug: string; status: string }; plan: { name: string };
}

export interface LodgingRoomPublic {
  id: string; name: string; description: string; maxGuests: number; beds: string; units: number; basePriceCop: number; amenities: string[];
  quote: { nights: Array<{ date: string; priceCop: number; available: number }>; available: number; totalCop: number; fitsGuests: boolean; bookable: boolean } | null;
}
export interface LodgingRoomOwner extends Omit<LodgingRoomPublic, 'quote'> { isActive: boolean; sortOrder: number }
export interface LodgingBookingRow {
  id: string; code: string; status: string; roomId: string; roomName: string; businessName: string; businessSlug?: string;
  checkIn: string; checkOut: string; nights: number; guests: number; nightlyPrices: Array<{ date: string; priceCop: number }>;
  totalCop: number; contactPhone: string; notes: string | null; holdExpiresAt: string | null; confirmedAt: string | null; createdAt: string;
  guest?: { fullName: string };
  payout?: { status: string; payoutCop: number | null; feeCop?: number | null; reference: string | null; paidAt: string | null };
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

// ---------- Pagos a proveedores y negocios ----------
export interface PayoutAccountView {
  id: string; bankCode: string; bankName: string; accountType: 'AHORROS' | 'CORRIENTE' | 'DEPOSITO_ELECTRONICO'; accountLast4: string;
  holderName: string; holderEmail: string; personType: 'NATURAL' | 'JURIDICA'; legalIdType: 'CC' | 'CE' | 'NIT' | 'PP'; legalIdLast4: string;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED'; reviewNotes: string | null; reviewedAt: string | null; updatedAt: string;
}
export type DisbursementStatusName = 'WAITING_ACCOUNT' | 'QUEUED' | 'SENT' | 'PAID' | 'FAILED' | 'MANUAL' | 'CANCELLED';
export interface DisbursementView {
  id: string; reference: string; status: DisbursementStatusName; grossCop: number; feeCop: number; amountCop: number;
  bankName: string | null; accountLast4: string | null; lastError: string | null; attempts: number; manualReference: string | null;
  sentAt: string | null; paidAt: string | null; createdAt: string;
}
export interface MyPayouts { account: PayoutAccountView | null; automatic: boolean; release: 'INMEDIATO' | 'DESPUES_DEL_SERVICIO'; disbursements: DisbursementView[] }
export interface AdminPayoutAccount extends PayoutAccountView {
  owner: { kind: 'PROVIDER' | 'BUSINESS'; name: string; legalName?: string; taxId?: string; slug?: string; user: { fullName: string; email: string } };
}
export interface AdminDisbursement extends DisbursementView { owner: string; kind: 'EXPERIENCIA' | 'HOSPEDAJE'; bookingCode: string | null }
