import { z } from 'zod';

/**
 * Pagos a proveedores y negocios (Wompi "Pagos a terceros").
 * Códigos ACH según la documentación de Wompi; el bankId real se resuelve con GET /banks.
 */
export const PAYOUT_BANKS = [
  { code: '1507', name: 'Nequi', wallet: true },
  { code: '1551', name: 'Daviplata', wallet: true },
  { code: '1007', name: 'Bancolombia' },
  { code: '1051', name: 'Davivienda' },
  { code: '1001', name: 'Banco de Bogotá' },
  { code: '1013', name: 'BBVA Colombia' },
  { code: '1002', name: 'Banco Popular' },
  { code: '1023', name: 'Banco de Occidente' },
  { code: '1052', name: 'Banco AV Villas' },
  { code: '1032', name: 'Banco Caja Social' },
  { code: '1040', name: 'Banco Agrario' },
  { code: '1019', name: 'Scotiabank Colpatria' },
  { code: '1012', name: 'Banco GNB Sudameris' },
  { code: '1014', name: 'Itaú' },
  { code: '1062', name: 'Banco Falabella' },
  { code: '1060', name: 'Banco Pichincha' },
  { code: '1061', name: 'Bancoomeva' },
  { code: '1063', name: 'Banco Finandina' },
  { code: '1053', name: 'Banco W' },
  { code: '1059', name: 'Bancamía' },
  { code: '1047', name: 'Banco Mundo Mujer' },
  { code: '1066', name: 'Banco Cooperativo Coopcentral' },
  { code: '1069', name: 'Banco Serfinanza' },
  { code: '1070', name: 'Lulo Bank' },
  { code: '1809', name: 'Nu' },
  { code: '1560', name: 'Pibank' },
  { code: '1811', name: 'RappiPay' },
  { code: '1801', name: 'Movii' },
  { code: '1804', name: 'Ualá' },
  { code: '1808', name: 'Bold CF' },
  { code: '1283', name: 'Cooperativa Financiera de Antioquia' },
  { code: '1292', name: 'Confiar Cooperativa Financiera' },
] as const;
export const payoutBankName = (code: string) => PAYOUT_BANKS.find((b) => b.code === code)?.name ?? null;

export const PAYOUT_ACCOUNT_TYPES = ['AHORROS', 'CORRIENTE', 'DEPOSITO_ELECTRONICO'] as const;
export const PAYOUT_ACCOUNT_TYPE_LABELS: Record<(typeof PAYOUT_ACCOUNT_TYPES)[number], string> = {
  AHORROS: 'Ahorros',
  CORRIENTE: 'Corriente',
  DEPOSITO_ELECTRONICO: 'Depósito electrónico (billetera)',
};
export const PAYOUT_LEGAL_ID_TYPES = ['CC', 'CE', 'NIT', 'PP'] as const;
export const PAYOUT_LEGAL_ID_LABELS: Record<(typeof PAYOUT_LEGAL_ID_TYPES)[number], string> = {
  CC: 'Cédula de ciudadanía',
  CE: 'Cédula de extranjería',
  NIT: 'NIT',
  PP: 'Pasaporte',
};

export const DISBURSEMENT_STATUS_LABELS = {
  WAITING_ACCOUNT: 'Falta la cuenta de cobro',
  QUEUED: 'En cola',
  SENT: 'Enviado al banco',
  PAID: 'Pagado',
  FAILED: 'Rechazado por el banco',
  MANUAL: 'Por transferir (manual)',
  CANCELLED: 'Cancelado',
} as const;

const digits = (min: number, max: number, msg: string) =>
  z.preprocess((v) => (typeof v === 'string' ? v.replace(/[\s.-]/g, '') : v), z.string().regex(new RegExp(`^[0-9]{${min},${max}}$`), msg));

export const payoutAccountSchema = z
  .object({
    bankCode: z.enum(PAYOUT_BANKS.map((b) => b.code) as [string, ...string[]], { message: 'Elige tu banco o billetera' }),
    accountType: z.enum(PAYOUT_ACCOUNT_TYPES),
    accountNumber: digits(6, 20, 'El número de cuenta o celular tiene entre 6 y 20 dígitos'),
    holderName: z.string().trim().min(3, 'Escribe el nombre del titular').max(120),
    holderEmail: z.string().trim().toLowerCase().email('Correo no válido').max(254),
    personType: z.enum(['NATURAL', 'JURIDICA']),
    legalIdType: z.enum(PAYOUT_LEGAL_ID_TYPES),
    legalId: digits(5, 15, 'El documento tiene entre 5 y 15 dígitos'),
    /** El dueño confirma que la cuenta está a su nombre (o al de su empresa). */
    confirmOwnership: z.literal(true, { message: 'Confirma que la cuenta es tuya o de tu empresa' }),
  })
  .refine((v) => v.personType !== 'JURIDICA' || v.legalIdType === 'NIT', { path: ['legalIdType'], message: 'Una empresa se identifica con NIT' });
export type PayoutAccountInput = z.infer<typeof payoutAccountSchema>;

export const payoutAccountReviewSchema = z.object({
  decision: z.enum(['VERIFIED', 'REJECTED']),
  notes: z.string().trim().max(500).optional(),
});

export const disbursementManualSchema = z.object({
  reference: z.string().trim().min(3).max(120),
});
