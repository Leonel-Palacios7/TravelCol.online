import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { env } from '../../config/env';

const RANGE_API = 'https://api.pwnedpasswords.com/range/';

/**
 * Rechaza contraseñas que aparecen en filtraciones públicas (Have I Been Pwned), como pide
 * OWASP ASVS 5.0 (V6.2). Usa k-anonimato: solo se envían los 5 primeros caracteres del SHA-1,
 * nunca la contraseña ni su hash completo, y se pide relleno (Add-Padding) para ocultar el tamaño
 * de la respuesta.
 *
 * Si el servicio no responde a tiempo, se permite la contraseña (falla abierta) y se registra:
 * una caída externa no debe impedir registrarse; las demás reglas de contraseña siguen aplicando.
 */
@Injectable()
export class PasswordBreachService {
  private readonly logger = new Logger('ContrasenasFiltradas');

  async assertNotBreached(password: string): Promise<void> {
    if (!env().PWNED_PASSWORDS_CHECK) return;
    const count = await this.breachCount(password);
    if (count > 0) {
      throw new BadRequestException(
        'Esta contraseña aparece en filtraciones de datos públicas. Elige otra que no uses en ningún otro sitio.',
      );
    }
  }

  /** Veces que la contraseña aparece en filtraciones; 0 si no aparece o si el servicio falla. */
  async breachCount(password: string): Promise<number> {
    const sha1 = createHash('sha1').update(password, 'utf8').digest('hex').toUpperCase();
    const prefix = sha1.slice(0, 5);
    const suffix = sha1.slice(5);
    try {
      const res = await fetch(RANGE_API + prefix, {
        headers: { 'Add-Padding': 'true', 'User-Agent': 'TravelCol-password-check' },
        signal: AbortSignal.timeout(2_500),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      for (const line of (await res.text()).split('\n')) {
        const [hashSuffix, n] = line.trim().split(':');
        if (hashSuffix === suffix) return Number(n) || 0;
      }
      return 0;
    } catch (err) {
      this.logger.warn({ err }, 'No se pudo consultar Pwned Passwords; se permite la contraseña');
      return 0;
    }
  }
}
