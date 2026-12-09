/** "https://www.mitienda.com.co/inicio" → "mitienda.com.co". Si no es una URL válida, null. */
export function dominio(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}
