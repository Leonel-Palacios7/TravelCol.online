import 'server-only';
import QRCode from 'qrcode';

/** QR en SVG (vectorial: se imprime nítido a cualquier tamaño). Verde selva sobre blanco, con buen contraste. */
export function qrSvg(url: string) {
  return QRCode.toString(url, { type: 'svg', errorCorrectionLevel: 'Q', margin: 1, color: { dark: '#17403c', light: '#ffffff' } });
}
