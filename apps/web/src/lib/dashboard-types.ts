/** Respuestas de /dashboards/* (ver apps/api/src/modules/dashboards). */

export interface SeriesPoint {
  key: string;
  label: string;
  values: Record<string, number>;
}
export interface SeriesSet {
  monthly: SeriesPoint[];
  weekly: SeriesPoint[];
  daily: SeriesPoint[];
}

export interface MoneyRow {
  id: string;
  kind: 'EXPERIENCIA' | 'HOSPEDAJE' | 'CUOTA';
  code: string;
  title: string;
  who: string;
  at: string;
  status: string;
  amountCop: number;
  method: string | null;
}

export interface Queues {
  applications: number;
  servicesInReview: number;
  bookingsAttention: number;
  refunds: number;
  tickets: number;
  verificationDocs: number;
  reports: number;
  businessesInReview: number;
  lodgingRefunds: number;
}

export interface AdminDashboard {
  kpis: {
    gmvCop30d: number; gmvDelta: number | null; revenueCop30d: number; revenueDelta: number | null;
    commissionCop30d: number; subscriptionsCop30d: number; bookings30d: number; bookingsDelta: number | null;
    experienceBookings30d: number; lodgingBookings30d: number; nightsSold30d: number;
    newUsers30d: number; newUsersDelta: number | null; mrrCop: number; activeBusinesses: number;
    paymentApprovalRate30d: number | null; paymentAttempts30d: number;
    lodgingPayoutsDueCop: number; lodgingPayoutsDue: number; overdueInvoices: number; overdueInvoicesCop: number;
  };
  series: SeriesSet;
  queues: Queues;
  planMix: Array<{ name: string; count: number; mrr: number }>;
  businessesByStatus: Record<string, number>;
  usersByRole: Record<string, number>;
  topServices: Array<{ id: string; title: string; revenueCop: number; bookings: number; travelers: number }>;
  topDestinations: Array<{ name: string; experiencesCop: number; lodgingCop: number; totalCop: number }>;
  recentPayments: MoneyRow[];
}

export interface SupportDashboard {
  kpis: { open: number; inProgress: number; closed: number; oldestOpenHours: number | null; medianResolutionHours: number | null; closed90d: number; reviews7d: number };
  openByType: Record<string, number>;
  queues: Queues;
  series: SeriesSet;
  tickets: Array<{ id: string; radicado: string; fullName: string; type: string; subject: string; status: string; createdAt: string }>;
  reports: Array<{ id: string; reason: string; details: string; createdAt: string; business: { name: string; slug: string } }>;
  attention: Array<{ id: string; code: string; serviceTitle: string; startsAt: string; status: string; traveler: string }>;
  verificationDocs: Array<{ id: string; type: string; createdAt: string; business: { id: string; name: string } }>;
}

export interface ProviderDashboard {
  provider: { businessName: string; slug: string; status: string; rntVerified: boolean };
  kpis: {
    netCop30d: number; netDelta: number | null; grossCop30d: number; grossDelta: number | null; bookings30d: number; bookingsDelta: number | null;
    travelers30d: number; travelersDelta: number | null; upcomingBookings: number; upcomingTravelers: number;
    occupancy30d: number | null; seatsOpen30d: number; ratingAvg: number | null; ratingCount: number; pendingSettlementCop: number; paidOutCop12m: number;
  };
  series: SeriesSet;
  ratingDistribution: Array<{ rating: number; count: number }>;
  upcoming: Array<{ id: string; code: string; serviceTitle: string; startsAt: string; participants: number; totalCop: number; status: string; traveler: string }>;
  topServices: Array<{ id: string; title: string; netCop: number; bookings: number; travelers: number; rating: number | null }>;
  reviews: Array<{ id: string; rating: number; comment: string; createdAt: string; author: string; service: string }>;
  servicesByStatus: Record<string, number>;
  settlements: Array<{ id: string; periodEnd: string; grossCop: number; commissionCop: number; netCop: number; status: string; paidAt: string | null; payoutReference: string | null }>;
  recentPayments: MoneyRow[];
}

export interface BusinessDashboard {
  kpis: {
    businesses: number; active: number; lodgingCop30d: number; lodgingDelta: number | null; nights30d: number; nightsDelta: number | null;
    stays30d: number; upcomingStays: number; occupancy30d: number | null; pendingPayoutCop: number; pendingPayouts: number; receivedCop12m: number;
    ratingAvg: number | null; ratingCount: number; favorites: number; unreadConversations: number; conversations: number; monthlyFeesCop: number; hasLodging: boolean;
  };
  series: SeriesSet;
  businesses: Array<{
    id: string; name: string; slug: string; status: string; paidThrough: string | null; plan: { name: string; priceCop: number }; category: string; destination: string;
    ratingAvg: number; ratingCount: number; verified: boolean; favorites: number; rooms: number; responseRate: number | null; responseMinutes: number | null;
  }>;
  nextInvoice: { id: string; code: string; amountCop: number; dueAt: string; status: string; business: string } | null;
  invoices: Array<{ id: string; code: string; amountCop: number; status: string; periodStart: string; periodEnd: string; paidAt: string | null; dueAt: string; business: string; plan: string }>;
  upcoming: Array<{ id: string; code: string; businessName: string; roomName: string; checkIn: string; checkOut: string; nights: number; guests: number; totalCop: number; guest: string }>;
  reviews: Array<{ id: string; rating: number; comment: string; createdAt: string; author: string; business: string }>;
}

export interface TravelerDashboard {
  kpis: {
    upcoming: number; spentCop12m: number; experiencesDone: number; travelersHosted: number; nightsStayed: number; placesVisited: number; places: string[];
    favorites: number; reviewsWritten: number; unreadMessages: number; pendingPayments: number;
  };
  series: SeriesSet;
  next: TimelineItem | null;
  timeline: TimelineItem[];
  toReview: Array<{ id: string; code: string; title: string; startsAt: string; destination: string }>;
  payments: MoneyRow[];
  suggestions: Array<{ slug: string; title: string; priceCop: number; durationMinutes: number; destination: string; image: { url: string; alt: string } | null }>;
}

export interface TimelineItem {
  kind: 'EXPERIENCIA' | 'HOSPEDAJE';
  id: string;
  code: string;
  title: string;
  at: string;
  status: string;
  destination: string;
  detail: string;
  totalCop: number;
  href: string;
  image: { url: string; alt: string } | null;
  meetingPoint: string | null;
}
