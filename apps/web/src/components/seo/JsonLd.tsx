/**
 * Datos estructurados schema.org. Se escapa "<" para que un texto con "</script>" (por ejemplo,
 * el título de una experiencia escrito por un proveedor) no pueda cerrar la etiqueta.
 */
export function JsonLd({ data, nonce }: { data: object | object[]; nonce?: string }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return <script type="application/ld+json" nonce={nonce} dangerouslySetInnerHTML={{ __html: json }} />;
}
