/**
 * Datos legales de la empresa que opera la plataforma (Ley 1480 de 2011, art. 50: información
 * mínima del vendedor en comercio electrónico). Se configuran por variables de entorno del
 * servidor al constituir la empresa; mientras falten, el sitio no muestra datos inventados.
 */
export interface Empresa {
  razonSocial?: string;
  nit?: string;
  rnt?: string;
  domicilio?: string;
  correo?: string;
  telefono?: string;
}

export function empresa(e: NodeJS.ProcessEnv = process.env): Empresa {
  const v = (k: string) => e[k]?.trim() || undefined;
  return {
    razonSocial: v('EMPRESA_RAZON_SOCIAL'),
    nit: v('EMPRESA_NIT'),
    rnt: v('EMPRESA_RNT'),
    domicilio: v('EMPRESA_DOMICILIO'),
    correo: v('EMPRESA_CORREO'),
    telefono: v('EMPRESA_TELEFONO'),
  };
}

/** Línea legal para el pie: solo con los datos que existan. */
export function lineaLegal(x: Empresa): string[] {
  return [
    x.razonSocial,
    x.nit && `NIT ${x.nit}`,
    x.rnt && `RNT ${x.rnt}`,
    x.domicilio,
    x.correo,
    x.telefono,
  ].filter((p): p is string => !!p);
}
