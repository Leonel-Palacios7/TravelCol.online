/** Preguntas frecuentes compartidas por /preguntas-frecuentes y el inicio (con datos estructurados FAQPage). */
export const FAQ_VIAJE: Array<[string, string]> = [
  ['¿A cuánto quedan Villeta, Sasaima y La Vega de Bogotá?', 'En carro, La Vega queda a cerca de 1 hora de Bogotá, Sasaima a 1 hora y 30 minutos y Villeta a unas 2 horas. Las tres están en Cundinamarca, sobre la región del Gualivá y sus alrededores.'],
  ['¿Qué hacer en Villeta, Sasaima y La Vega?', 'Cascadas y pozos naturales, caminatas, parapente, rutas en bicicleta, fincas cafeteras, trapiches paneleros, avistamiento de aves, historia del Camino Real y planes en familia. En TravelCol encuentras experiencias con anfitriones locales y los negocios de cada municipio.'],
  ['¿Hay descuentos?', 'Sí. En la sección Ofertas ves las experiencias y hospedajes con descuento vigente. El descuento lo define el anfitrión o el hotel y se aplica automáticamente al pagar, sin cupones.'],
];

export const FAQ: Array<[string, string]> = [
  ...FAQ_VIAJE,
  ['¿Cuándo queda confirmada mi reserva?', 'Cuando Wompi nos notifica que el pago fue aprobado y nuestro sistema verifica la firma del evento, el valor y la referencia. Verás el estado “Confirmada” en tu cuenta.'],
  ['¿Cuánto tiempo tengo para pagar?', 'Apartamos tus cupos durante unos minutos (20 por defecto). Si el pago no se completa en ese tiempo, la reserva expira y los cupos se liberan.'],
  ['¿Qué medios de pago aceptan?', 'Tarjetas débito y crédito, PSE, Nequi y Daviplata, a través de la pasarela Wompi del Grupo Bancolombia. TravelCol no guarda los datos de tu tarjeta.'],
  ['¿Puedo cancelar?', 'Sí. El reembolso depende de la política de cada experiencia (flexible, moderada o estricta), que se muestra antes de pagar. Si el anfitrión cancela, recibes el 100 %.'],
  ['¿Tengo derecho de retracto?', 'Sí, en compras a distancia tienes 5 días hábiles para retractarte, siempre que la experiencia no haya comenzado con tu acuerdo (Ley 1480 de 2011, artículo 47). Te devolvemos el dinero en máximo 30 días calendario.'],
  ['¿Qué hago si hay un fraude o no me prestan el servicio?', 'Puedes pedir la reversión del pago dentro de los 5 días hábiles siguientes a cuando supiste del problema: escríbenos y avisa a tu banco, Nequi o Daviplata. Los participantes del pago tienen 15 días hábiles para devolverte el dinero (Decreto 587 de 2016).'],
  ['¿Cómo recibo el reembolso?', 'Por el mismo medio de pago o por transferencia a una cuenta a tu nombre. Cada reembolso queda registrado con su referencia; los tiempos dependen de tu entidad financiera.'],
  ['¿Los anfitriones están verificados?', 'Revisamos documentos como el Registro Nacional de Turismo (RNT) antes de publicar. La ficha de cada anfitrión indica si su RNT fue verificado.'],
  ['¿Cuánto cuesta publicar mi negocio?', 'Hay tres planes mensuales (Básico, Destacado y Premium), sin permanencia y sin comisión por venta. Los precios están en la página Publica tu negocio.'],
  ['¿Qué significa “DEMO”?', 'Son experiencias y negocios de demostración usados en entornos de prueba. No corresponden a anfitriones reales y sus precios son ilustrativos.'],
  ['¿Cómo ejerzo mis derechos sobre mis datos personales?', 'Desde “Mi cuenta” puedes corregir y descargar tus datos o pedir su supresión. También puedes radicar una solicitud en la página de contacto; respondemos consultas en 10 días hábiles y reclamos en 15 (Ley 1581 de 2012).'],
];

export const faqJsonLd = (items: Array<[string, string]>) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});
