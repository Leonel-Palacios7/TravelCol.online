# Sistema de diseño

## Cómo se combinaron las referencias

Se entregaron dos referencias visuales. Ninguna se copió: se tomaron sus ideas y se adaptaron a una identidad propia para Colombia.

| Referencia | Qué se tomó | Cómo se adaptó |
|---|---|---|
| «Discover The World» (verde azulado y amarillo, papel rasgado) | Bloques de color intensos, bordes de papel rasgado entre secciones, contraste fuerte entre fondo oscuro y acento cálido | Verde **selva** andino como color principal y amarillo **sol** como acento. El borde rasgado es un SVG propio (`components/ui/TornEdge.tsx`) usado en el héroe, los encabezados de página y el pie |
| «triply» (tarjetas ovaladas, letra caligráfica, acentos naranja) | Categorías en tarjetas ovaladas, títulos con un acento manuscrito, botones redondeados y tarjetas limpias con sombra suave | Categorías con forma de píldora vertical en el inicio, acento caligráfico con **Caveat** sobre títulos en **Poppins**, naranja **tierra** para llamados secundarios |
| Portales de viaje (Airbnb, Booking.com) | Patrones de uso, no su marca | Buscador superpuesto al héroe, tarjetas con foto protagonista y calificación visible, galerías por experiencia |

## Paleta «atardecer pastel» (diciembre de 2026)

A pedido del dueño del producto se retiraron los colores de la bandera (franja tricolor, azul y rojo patrios). El color principal es un **naranja cálido**; lo acompañan pasteles y un verde petróleo profundo para el texto.

| Token | Valor | Uso |
|---|---|---|
| `naranja-50…800` | `#fff6ee` … `#9a4316` | Marca y acción: `btn-primary` y `btn-miel` (`naranja-500` con texto `tinta`, contraste 6,6:1), enlaces y `eyebrow` (`naranja-700`, 4,5:1 sobre blanco) |
| `selva-950…50` | `#10302d` … `#eaf7f1` | Títulos y pie de página (oscuros); `selva-50/100` es menta pastel |
| `miel-500…100` | `#f2b93b` … `#fff6d6` | Mantequilla: estrellas, resaltados, consejos |
| `anil-700…100` | `#48439a` … `#ecebfb` | Lavanda: información y distintivos («Nuevo», DEMO) |
| `cielo-300/100` | `#b5daf4`, `#e1f0fb` | Cielo pastel para fondos |
| `coral-600…100` | `#b9473a` … `#fde8e4` | Errores y acciones destructivas |
| `tierra-*` | alias del naranja | Compatibilidad con componentes existentes |
| `crema`, `arena` | `#fffaf5`, `#fbf0e4` | Fondo general y secciones alternas |
| `tinta`, `pizarra` | `#2a1e17`, `#66574d` | Texto principal y secundario |

`franja-atardecer` reemplaza a la antigua franja tricolor: degradado menta → mantequilla → naranja → lavanda.

Tipografía: Poppins 400–700 para texto e interfaz, Caveat 700 solo para acentos cortos. Ambas se sirven desde el propio sitio (`@fontsource`), sin llamadas a Google Fonts, lo que permite una CSP `font-src 'self'`.

Utilidades: `btn-primary`, `btn-miel`, `btn-tierra`, `btn-ghost`, `btn-danger`, `card`, `input`, `label`, `field-error`, `eyebrow`, `container-tc`, `table-tc`, `franja-atardecer` y `esqueleto`.

## Fotografías

Fotos de Unsplash (licencia gratuita de uso comercial) catalogadas en `apps/web/src/lib/fotos.ts`, con autor y texto alternativo; la página `/creditos` las atribuye. Se sirven por `next/image` (AVIF/WebP, `srcset` por dispositivo), así que el navegador solo habla con nuestro dominio. **El servidor web necesita salida HTTPS a `images.unsplash.com`** para optimizarlas. Las fotos que suben los anfitriones se muestran tal cual.

## Movimiento

- **Precarga** (`components/motion/Splash.tsx`): telón con el logo animado en la primera visita de la sesión; se retira al cargar la página y, si falla JavaScript, por CSS a los ~3 s.
- **Aparición al hacer scroll**: clase `reveal` (+ `data-reveal="left|right|zoom"` y `--reveal-delay`), activada por un único `IntersectionObserver` (`components/motion/RevealObserver.tsx`). Sin JavaScript el contenido queda visible.
- **Transición entre páginas**: `<ViewTransition default="pagina">` de React 19 en el layout raíz; los navegadores sin View Transitions navegan sin animación.
- Héroe con acercamiento lento de la foto, botones y tarjetas con elevación al pasar el cursor, esqueletos con brillo.
- Todo se desactiva con `prefers-reduced-motion`.

## Componentes base

| Componente | Archivo | Nota |
|---|---|---|
| Borde rasgado | `ui/TornEdge.tsx` | Decorativo (`aria-hidden`) |
| Encabezado de página | `ui/PageHeader.tsx` | Banda durazno pastel con borde rasgado |
| Foto | `ui/Foto.tsx` | `next/image` para Unsplash, `<img>` para imágenes propias |
| Datos estructurados | `seo/JsonLd.tsx` | Escapa `<` para evitar cierre de etiqueta |
| Insignia DEMO | `ui/DemoBadge.tsx` | Marca obligatoria en todo dato de demostración |
| Estado | `ui/StatusBadge.tsx` | Estados de reserva, pago y servicio con texto, no solo color |
| Vacío | `ui/EmptyState.tsx` | Siempre con una acción real o sin botón |
| Paneles | `panel/*` | Navegación lateral, tarjetas de indicadores, tablas, paginación y diálogos nativos `<dialog>` |

## Imágenes

No se usaron fotografías de terceros sin licencia ni imágenes que aparenten ser de proveedores reales. Las ilustraciones de `public/illustrations/*.svg` son originales y livianas ([ADR 0009](adr/0009-ilustraciones.md)). Las fotos de cada experiencia las sube su proveedor.

## Accesibilidad

- HTML semántico: un `h1` por página, `nav` con `aria-label`, `main` y enlace para saltar al contenido.
- Foco visible en amarillo sol con contorno de 3 px.
- Formularios con `label`, errores asociados con `aria-invalid` y `role="alert"`.
- El estado nunca se comunica solo con color.
- `prefers-reduced-motion` desactiva animaciones y desplazamiento suave.
- Diseño móvil primero; las pruebas E2E verifican que no haya desplazamiento horizontal a 412 px.

Pendiente: auditoría con lector de pantalla (NVDA/VoiceOver) y medición formal de contraste en todos los estados.

## Reglas de interfaz

- No hay botones decorativos: cada botón ejecuta una operación real de la API o navega a una página que existe.
- Las fechas y horas se muestran en `es-CO` y `America/Bogota`; el dinero en COP sin decimales.
- Los textos usan tú, frases cortas y verbos de acción.

## Modo oscuro, idiomas e instalación (dic-2026)

- **Modo oscuro:** `<html data-theme="dark|light">` lo pone el script inicial de `app/layout.tsx` (elección guardada en `localStorage.tc_tema` o, si no hay, la del sistema), sin parpadeo. Botón `ThemeToggle` en el encabezado. Los estilos están al final de `globals.css`: solo cambian fondos claros y textos oscuros; fotos, degradados oscuros y botones naranja quedan iguales.
- **Idiomas (ES/EN):** cookie `tc_idioma`. Servidor: `getT()` de `lib/i18n/server.ts`; cliente: `useT()` de `lib/i18n/cliente.tsx`. Textos en `lib/i18n/diccionario.ts` (TypeScript exige las mismas claves en ambos idiomas). Fase 1 traducida: menú, pie, inicio, ingreso, registro, contacto y encabezados de listados. Pendiente: paneles, fichas, legal, correos y mensajes de la API. Lo que escriben los negocios no se traduce.
- **Instalar como app (PWA):** `InstalarApp` muestra una ventana modal a los 15 s (Chrome/Edge/Android con el diálogo nativo; iPhone con los pasos de Safari). No aparece dentro de la app instalada y, si se cierra, vuelve a los 30 días. También se abre desde "Instalar TravelCol" en el pie.
