/** Datos legales de la empresa que opera TravelCol (variables EMPRESA_*, iguales a las de la API). */
export interface Empresa {
  razonSocial: string;
  nit: string;
  rnt: string;
  direccion: string;
}

export function empresa(): Empresa | null {
  const e = {
    razonSocial: (process.env.EMPRESA_RAZON_SOCIAL ?? '').trim(),
    nit: (process.env.EMPRESA_NIT ?? '').trim(),
    rnt: (process.env.EMPRESA_RNT ?? '').trim(),
    direccion: (process.env.EMPRESA_DIRECCION ?? '').trim(),
  };
  // Solo se muestra cuando al menos razón social y NIT están definidos (sin datos a medias).
  return e.razonSocial && e.nit ? e : null;
}

/** Correo público de contacto (EMPRESA_CORREO o, mientras no esté, el que pidió publicar el dueño). */
export function correoContacto(): string {
  return (process.env.EMPRESA_CORREO ?? '').trim() || 'leovanx5@gmail.com';
}
