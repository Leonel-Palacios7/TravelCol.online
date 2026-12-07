import { BadRequestException, ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { Secret, TOTP } from 'otpauth';
import * as QRCode from 'qrcode';
import type { MfaEnabledDto, MfaSetupDto } from '@travelcol/contracts';
import { AuditService } from '../../common/audit.service';
import { humanCode, randomToken, sha256 } from '../../common/crypto';
import { PrismaService } from '../../common/prisma.service';
import { open, seal } from '../../common/secret-box';
import { SessionService } from './session.service';

const ISSUER = 'TravelCol.online';
const PERIOD = 30;
const RECOVERY_CODES = 10;
const CHALLENGE_TTL_MS = 5 * 60_000;
/** Fallos seguidos (contraseña o código) antes de bloquear la cuenta, igual que en el ingreso. */
const MAX_FAILED = 5;
const LOCK_MINUTES = 15;
/** Roles que deben usar segundo factor para entrar al panel. */
export const STAFF_ROLES = new Set(['ADMIN', 'SUPPORT']);

interface Meta {
  ip?: string;
  userAgent?: string;
  requestId?: string;
}

const normalizeRecovery = (code: string) => code.toUpperCase().replace(/[^A-Z2-9]/g, '');

/**
 * Segundo factor con TOTP (RFC 6238, compatible con Google Authenticator, Microsoft Authenticator,
 * 1Password, Aegis…) y códigos de recuperación de un solo uso.
 *
 * - El secreto se guarda cifrado (AES-256-GCM) y solo se descifra para validar.
 * - Un código ya aceptado no se puede volver a usar (se guarda el último intervalo).
 * - Los códigos de recuperación se guardan como SHA-256 y se marcan al usarse.
 * - El ingreso con segundo factor pasa por un desafío de 5 minutos en cookie HttpOnly.
 */
@Injectable()
export class MfaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionService,
    private readonly audit: AuditService,
  ) {}

  private totp(email: string, secret: Secret) {
    return new TOTP({ issuer: ISSUER, label: email, algorithm: 'SHA1', digits: 6, period: PERIOD, secret });
  }

  /** Paso 1: genera un secreto nuevo (pendiente hasta confirmarlo con un código). */
  async setup(userId: string): Promise<MfaSetupDto> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (user.mfaEnabledAt) throw new ConflictException('El segundo factor ya está activo');
    const secret = new Secret({ size: 20 });
    await this.prisma.user.update({ where: { id: userId }, data: { mfaSecretEnc: seal(secret.base32), mfaLastStep: null } });
    const otpauthUri = this.totp(user.email, secret).toString();
    const qrDataUrl = await QRCode.toDataURL(otpauthUri, { errorCorrectionLevel: 'M', margin: 1, width: 240 });
    return { otpauthUri, qrDataUrl, secret: secret.base32 };
  }

  /** Paso 2: confirma el secreto con un código, activa el factor y entrega códigos de recuperación. */
  async enable(userId: string, code: string, currentSessionId: string, meta: Meta): Promise<MfaEnabledDto> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (user.mfaEnabledAt) throw new ConflictException('El segundo factor ya está activo');
    if (!user.mfaSecretEnc) throw new BadRequestException('Primero genera el código QR');
    const step = this.matchTotp(user.email, user.mfaSecretEnc, code, user.mfaLastStep);
    if (step === null) throw new BadRequestException('El código no es válido. Revisa la hora de tu teléfono e inténtalo de nuevo.');
    const recoveryCodes = Array.from({ length: RECOVERY_CODES }, () => {
      const c = humanCode(8);
      return `${c.slice(0, 4)}-${c.slice(4)}`;
    });
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: userId }, data: { mfaEnabledAt: new Date(), mfaLastStep: step } });
      await tx.mfaRecoveryCode.deleteMany({ where: { userId } });
      await tx.mfaRecoveryCode.createMany({
        data: recoveryCodes.map((c) => ({ userId, codeHash: sha256(normalizeRecovery(c)) })),
      });
      // Cierra las demás sesiones: pudieron abrirse antes de proteger la cuenta.
      await tx.authSession.updateMany({ where: { userId, revokedAt: null, id: { not: currentSessionId } }, data: { revokedAt: new Date() } });
      await this.audit.log({ actorId: userId, action: 'MFA_ENABLED', entityType: 'User', entityId: userId, ip: meta.ip, requestId: meta.requestId }, tx);
    });
    return { recoveryCodes };
  }

  async disable(userId: string, role: string, password: string, code: string, meta: Meta) {
    if (STAFF_ROLES.has(role)) throw new ForbiddenException('El personal de administración y soporte debe mantener el segundo factor activo');
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!user.mfaEnabledAt) throw new BadRequestException('El segundo factor no está activo');
    const okPassword = await argon2.verify(user.passwordHash, password).catch(() => false);
    if (!okPassword || !(await this.verifyAndConsume(userId, code))) {
      throw new UnauthorizedException('Contraseña o código incorrectos');
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: userId }, data: { mfaEnabledAt: null, mfaSecretEnc: null, mfaLastStep: null } });
      await tx.mfaRecoveryCode.deleteMany({ where: { userId } });
      await this.audit.log({ actorId: userId, action: 'MFA_DISABLED', entityType: 'User', entityId: userId, ip: meta.ip, requestId: meta.requestId }, tx);
    });
  }

  /** Crea el desafío del ingreso (contraseña ya verificada). Devuelve el token para la cookie. */
  async createChallenge(userId: string): Promise<{ token: string; expiresAt: Date }> {
    const token = randomToken();
    const expiresAt = new Date(Date.now() + CHALLENGE_TTL_MS);
    await this.prisma.authToken.create({ data: { userId, type: 'MFA_CHALLENGE', tokenHash: sha256(token), expiresAt } });
    return { token, expiresAt };
  }

  /** Completa el ingreso: valida el desafío y el código, y abre la sesión. */
  async completeChallenge(challengeToken: string | undefined, code: string, meta: Meta) {
    const invalid = new UnauthorizedException('El código no es válido o el ingreso expiró. Vuelve a ingresar tu contraseña si es necesario.');
    if (!challengeToken || challengeToken.length > 100) throw invalid;
    const challenge = await this.prisma.authToken.findUnique({ where: { tokenHash: sha256(challengeToken) } });
    if (!challenge || challenge.type !== 'MFA_CHALLENGE' || challenge.usedAt || challenge.expiresAt <= new Date()) throw invalid;
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: challenge.userId } });
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new UnauthorizedException('Cuenta bloqueada temporalmente por intentos fallidos. Inténtalo más tarde.');
    }
    const ok = await this.verifyAndConsume(challenge.userId, code);
    if (!ok) {
      // Los códigos fallidos cuentan para el bloqueo: limita la fuerza bruta de 6 dígitos.
      const failed = user.failedLoginCount + 1;
      const lock = failed >= MAX_FAILED;
      await this.prisma.user.update({
        where: { id: user.id },
        data: { failedLoginCount: lock ? 0 : failed, lockedUntil: lock ? new Date(Date.now() + LOCK_MINUTES * 60_000) : user.lockedUntil },
      });
      if (lock) await this.prisma.authToken.updateMany({ where: { id: challenge.id, usedAt: null }, data: { usedAt: new Date() } });
      await this.audit.log({ actorId: user.id, action: lock ? 'LOGIN_LOCKED' : 'MFA_FAILED', entityType: 'User', entityId: user.id, ip: meta.ip, requestId: meta.requestId });
      throw invalid;
    }
    const used = await this.prisma.authToken.updateMany({ where: { id: challenge.id, usedAt: null }, data: { usedAt: new Date() } });
    if (used.count !== 1) throw invalid;
    await this.prisma.user.update({ where: { id: challenge.userId }, data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() } });
    const session = await this.sessions.create(challenge.userId, meta);
    await this.audit.log({ actorId: challenge.userId, action: 'LOGIN_SUCCESS', entityType: 'User', entityId: challenge.userId, ip: meta.ip, requestId: meta.requestId, metadata: { mfa: true } });
    return { userId: challenge.userId, session };
  }

  /** Acepta un TOTP vigente (no repetido) o un código de recuperación sin usar. */
  async verifyAndConsume(userId: string, code: string): Promise<boolean> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!user.mfaEnabledAt || !user.mfaSecretEnc) return false;
    if (/^\d{6}$/.test(code)) {
      const step = this.matchTotp(user.email, user.mfaSecretEnc, code, user.mfaLastStep);
      if (step === null) return false;
      // Actualización condicional: dos peticiones simultáneas con el mismo código no pasan ambas.
      const updated = await this.prisma.user.updateMany({
        where: { id: userId, OR: [{ mfaLastStep: null }, { mfaLastStep: { lt: step } }] },
        data: { mfaLastStep: step },
      });
      return updated.count === 1;
    }
    const used = await this.prisma.mfaRecoveryCode.updateMany({
      where: { userId, codeHash: sha256(normalizeRecovery(code)), usedAt: null },
      data: { usedAt: new Date() },
    });
    if (used.count === 1) {
      await this.audit.log({ actorId: userId, action: 'MFA_RECOVERY_CODE_USED', entityType: 'User', entityId: userId });
    }
    return used.count === 1;
  }

  /** Devuelve el intervalo TOTP del código (ventana ±1, es decir ±30 s) o null. */
  private matchTotp(email: string, secretEnc: string, code: string, lastStep: number | null): number | null {
    const totp = this.totp(email, Secret.fromBase32(open(secretEnc)));
    const delta = totp.validate({ token: code, window: 1 });
    if (delta === null) return null;
    const step = Math.floor(Date.now() / 1000 / PERIOD) + delta;
    if (lastStep !== null && step <= lastStep) return null;
    return step;
  }
}
