-- CreateEnum
CREATE TYPE "AgencyOrderStatus" AS ENUM ('REQUESTED', 'QUOTED', 'PAID', 'DELIVERED', 'CANCELLED');

-- CreateTable
CREATE TABLE "agency_services" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "name_en" VARCHAR(120),
    "description" VARCHAR(600) NOT NULL,
    "description_en" VARCHAR(600),
    "includes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "includes_en" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "icon" VARCHAR(40) NOT NULL DEFAULT 'sparkles',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "agency_services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "agency_orders" (
    "id" UUID NOT NULL,
    "code" VARCHAR(20) NOT NULL,
    "business_id" UUID NOT NULL,
    "service_id" UUID NOT NULL,
    "requested_by_id" UUID NOT NULL,
    "notes" VARCHAR(2000) NOT NULL,
    "status" "AgencyOrderStatus" NOT NULL DEFAULT 'REQUESTED',
    "quote_cop" INTEGER,
    "quote_notes" VARCHAR(1000),
    "quoted_at" TIMESTAMPTZ(3),
    "paid_at" TIMESTAMPTZ(3),
    "payment_method" VARCHAR(40),
    "payment_reference" VARCHAR(120),
    "delivered_at" TIMESTAMPTZ(3),
    "delivery_notes" VARCHAR(1000),
    "cancelled_at" TIMESTAMPTZ(3),
    "cancel_reason" VARCHAR(500),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "agency_orders_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "agency_services_slug_key" ON "agency_services"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "agency_orders_code_key" ON "agency_orders"("code");

-- CreateIndex
CREATE INDEX "agency_orders_business_id_created_at_idx" ON "agency_orders"("business_id", "created_at");

-- CreateIndex
CREATE INDEX "agency_orders_status_created_at_idx" ON "agency_orders"("status", "created_at");

-- CreateIndex
CREATE INDEX "agency_orders_requested_by_id_idx" ON "agency_orders"("requested_by_id");

-- AddForeignKey
ALTER TABLE "agency_orders" ADD CONSTRAINT "agency_orders_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agency_orders" ADD CONSTRAINT "agency_orders_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "agency_services"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agency_orders" ADD CONSTRAINT "agency_orders_requested_by_id_fkey" FOREIGN KEY ("requested_by_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;



-- Catálogo inicial de la agencia digital (se cotiza por pedido; sin precios fijos).
INSERT INTO "agency_services" ("id", "slug", "name", "name_en", "description", "description_en", "includes", "includes_en", "icon", "sort_order") VALUES
(gen_random_uuid(), 'fotografia-profesional', 'Fotografía profesional', 'Professional photography', 'Un fotógrafo visita tu negocio y te entrega fotos editadas para tu ficha de TravelCol, tus redes y tu página.', 'A photographer visits your business and delivers edited photos for your TravelCol page, social media and website.', ARRAY['Sesión en tu negocio', 'Fotos editadas y optimizadas', 'Listas para tu ficha y redes']::TEXT[], ARRAY['Session at your business', 'Edited, optimized photos', 'Ready for your page and social media']::TEXT[], 'camera', 1),
(gen_random_uuid(), 'redes-sociales', 'Manejo de redes sociales', 'Social media management', 'Planeamos, diseñamos y publicamos contenido para tus redes con la voz de tu negocio.', 'We plan, design and post content for your social media in your business’s voice.', ARRAY['Calendario de publicaciones', 'Diseño de piezas', 'Informe mensual de resultados']::TEXT[], ARRAY['Posting calendar', 'Post design', 'Monthly results report']::TEXT[], 'megaphone', 2),
(gen_random_uuid(), 'pagina-web', 'Página web para tu negocio', 'Website for your business', 'Una página web sencilla y rápida, con tu información, fotos, ubicación y botón de WhatsApp.', 'A simple, fast website with your information, photos, location and WhatsApp button.', ARRAY['Diseño adaptable a celular', 'Configuración de tu dominio', 'Botón de WhatsApp y mapa']::TEXT[], ARRAY['Mobile-friendly design', 'Your domain set up', 'WhatsApp button and map']::TEXT[], 'globe', 3),
(gen_random_uuid(), 'google-maps', 'Perfil de Google Maps', 'Google Maps profile', 'Creamos o recuperamos tu perfil de negocio en Google para que te encuentren en Maps y en el buscador.', 'We create or recover your Google Business Profile so people find you on Maps and Search.', ARRAY['Creación o recuperación del perfil', 'Fotos, horario y categorías', 'Guía para responder reseñas']::TEXT[], ARRAY['Profile creation or recovery', 'Photos, hours and categories', 'Guide to answering reviews']::TEXT[], 'map-pin', 4),
(gen_random_uuid(), 'logo-e-identidad', 'Logo e identidad visual', 'Logo and visual identity', 'Diseñamos el logo de tu negocio, sus colores y versiones para redes, letreros y la ficha de TravelCol.', 'We design your business logo, its colors and versions for social media, signs and your TravelCol page.', ARRAY['Logo y paleta de colores', 'Versiones para redes y letreros', 'Archivos listos para imprimir']::TEXT[], ARRAY['Logo and color palette', 'Versions for social media and signs', 'Print-ready files']::TEXT[], 'palette', 5)
ON CONFLICT ("slug") DO NOTHING;
