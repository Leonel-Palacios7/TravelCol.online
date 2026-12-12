/** Hoja imprimible con un QR: cartel grande o 12 adhesivos. Solo se imprime esta hoja (ver @media print). */
export function HojaQr({ svg, formato, titulo, subtitulo, instruccion, detalle, enlace, adhesivo }: {
  svg: string; formato: 'cartel' | 'adhesivos'; titulo: string; subtitulo?: string; instruccion: string; detalle: string; enlace: string; adhesivo: React.ReactNode;
}) {
  return (
    <div className="hoja-qr" data-testid="hoja-qr" data-formato={formato}>
      {formato === 'adhesivos' ? (
        <div className="grid grid-cols-3 gap-4 print:gap-2" data-testid="qr-adhesivos">
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className="flex flex-col items-center rounded-2xl bg-white p-3 text-center ring-1 ring-selva-900/15 [break-inside:avoid]">
              <div className="w-full max-w-[9rem] [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
              <p className="mt-1 text-[11px] leading-tight font-bold text-selva-900">{adhesivo}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="mx-auto max-w-xl rounded-3xl bg-white p-8 text-center ring-1 ring-selva-900/15 sm:p-10" data-testid="qr-cartel">
          <p className="text-lg font-bold text-selva-900">Travel<span className="text-naranja-600">Col</span><span className="text-sm font-medium text-pizarra">.online</span></p>
          <h2 className="mt-4 text-3xl font-bold text-selva-900 [overflow-wrap:anywhere]">{titulo}</h2>
          {subtitulo && <p className="mt-2 text-xl font-semibold text-naranja-700 [overflow-wrap:anywhere]">{subtitulo}</p>}
          <div className="mx-auto mt-6 w-full max-w-[18rem] [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
          <p className="mt-5 text-base font-medium text-selva-900">{instruccion}</p>
          <p className="text-sm text-pizarra">{detalle}</p>
          <p className="mt-4 text-xs break-all text-pizarra">{enlace}</p>
        </div>
      )}
    </div>
  );
}
