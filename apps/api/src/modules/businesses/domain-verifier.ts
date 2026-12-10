import { Injectable } from '@nestjs/common';
import { Resolver } from 'node:dns/promises';
import { DOMAIN_TXT_PREFIX } from '@travelcol/contracts';

/**
 * Verificación de propiedad de un dominio por DNS (registro TXT), como hacen Google Search Console
 * o los proveedores de correo. Solo consulta DNS: no visita el sitio, así no hay riesgo de SSRF.
 * Se acepta el registro en el dominio raíz o en el subdominio _travelcol.
 */
@Injectable()
export class DomainVerifier {
  instructions(domain: string, token: string) {
    const txtValue = `${DOMAIN_TXT_PREFIX}${token}`;
    return { txtHost: `_travelcol.${domain}`, txtHostAlt: domain, txtValue };
  }

  /** found: el registro existe. error: no se pudo consultar (no se debe concluir nada). */
  async check(domain: string, txtValue: string): Promise<{ found: boolean; error?: string }> {
    // Las pruebas automáticas no dependen de DNS reales.
    const fake = process.env.DOMAIN_VERIFY_FAKE;
    if (fake && process.env.NODE_ENV !== 'production') return { found: fake === 'found' };
    const resolver = new Resolver({ timeout: 4000, tries: 2 });
    let anyAnswer = false;
    for (const host of [`_travelcol.${domain}`, domain]) {
      try {
        const records = await resolver.resolveTxt(host);
        anyAnswer = true;
        if (records.some((parts) => parts.join('').trim() === txtValue)) return { found: true };
      } catch (e) {
        const code = (e as { code?: string }).code ?? '';
        if (code === 'ENODATA' || code === 'ENOTFOUND') {
          anyAnswer = true;
          continue;
        }
        if (!anyAnswer && host === domain) return { found: false, error: code || 'DNS' };
      }
    }
    return { found: false };
  }
}
