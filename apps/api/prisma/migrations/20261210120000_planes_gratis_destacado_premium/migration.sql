-- Tres planes: Gratis (sin costo, sin cuotas), Destacado (recomendado) y Premium.
-- El antiguo plan Básico se retira: sus negocios pasan al plan Gratis y sus cuotas abiertas se anulan.

-- Un plan puede costar 0 (el plan Gratis no genera cuotas).
ALTER TABLE "subscription_plans" DROP CONSTRAINT IF EXISTS "subscription_plans_price_chk";
ALTER TABLE "subscription_plans" ADD CONSTRAINT "subscription_plans_price_chk" CHECK ("price_cop" >= 0);
-- Un negocio del plan Gratis está publicado sin fecha de pago (paid_through nulo).
ALTER TABLE "businesses" DROP CONSTRAINT IF EXISTS "businesses_active_paid_chk";

INSERT INTO "subscription_plans" ("id", "slug", "name", "description", "price_cop", "features", "is_featured", "sort_order", "is_active")
VALUES (
  gen_random_uuid(), 'gratis', 'Gratis',
  'Para que todo negocio de la región exista en internet, sin pagar nada.',
  0,
  ARRAY[
    'Ficha completa: dirección, horario y teléfono',
    'Ubicación en el mapa y botón «Cómo llegar»',
    'Botones directos de WhatsApp y llamada',
    'Fotos profesionales de tu categoría en la ficha',
    'Reseñas de clientes y mensajes de viajeros',
    'Sello «Verificado» gratis (RUT, Cámara de Comercio o RNT)',
    'Tus eventos en la agenda de TravelCol, sin costo',
    'Reservas en línea con pago Wompi para hospedajes con RNT',
    'Panel con las cifras de tu negocio'
  ],
  false, 1, true
)
ON CONFLICT ("slug") DO NOTHING;

UPDATE "subscription_plans" SET
  "name" = 'Destacado', "price_cop" = 29900, "is_featured" = true, "sort_order" = 2, "is_active" = true,
  "description" = 'Aparece antes que los demás y convierte más visitas en clientes.',
  "features" = ARRAY[
    'Todo lo del plan Gratis',
    'Aparece antes que el plan Gratis en tu categoría, búsquedas y mapa',
    'Sello «Destacado» en tu ficha y en tu tarjeta',
    'Enlace a tu sitio web o red social en tu ficha',
    'Soporte por WhatsApp en horario laboral',
    '1 mes de regalo en tu primer pago',
    'Paga 12 meses y recibe 3 de regalo',
    'Sin permanencia: cambias o cancelas cuando quieras'
  ]
WHERE "slug" = 'destacado';

UPDATE "subscription_plans" SET
  "name" = 'Premium', "price_cop" = 69900, "is_featured" = true, "sort_order" = 3, "is_active" = true,
  "description" = 'Todo incluido: siempre primero y con un equipo que trabaja tu marca.',
  "features" = ARRAY[
    'Todo lo del plan Destacado',
    'Siempre primero: por encima de todos los demás planes',
    'Diseño de tu logo si aún no tienes',
    'Sesión de fotos profesional de tu negocio una vez al año',
    'Prioridad para que tus eventos salgan destacados en la agenda',
    'Prioridad en campañas del destino y redes de TravelCol',
    'Asesor dedicado y reporte mensual de mensajes, reseñas y reservas',
    'Soporte preferente: respuesta en menos de 4 horas hábiles'
  ]
WHERE "slug" = 'premium';

-- Negocios del plan Básico → Gratis. Las cuotas abiertas se anulan y los que esperaban pago se publican.
UPDATE "business_invoices" SET "status" = 'VOID', "notes" = 'Plan Básico retirado: el negocio pasó al plan Gratis'
WHERE "status" IN ('PENDING', 'OVERDUE')
  AND "business_id" IN (SELECT b."id" FROM "businesses" b JOIN "subscription_plans" p ON p."id" = b."plan_id" WHERE p."slug" = 'basico');

UPDATE "businesses" SET "status" = 'ACTIVE', "suspended_at" = NULL
WHERE "status" = 'PENDING_PAYMENT'
  AND "plan_id" IN (SELECT "id" FROM "subscription_plans" WHERE "slug" = 'basico');

UPDATE "businesses" SET "plan_id" = (SELECT "id" FROM "subscription_plans" WHERE "slug" = 'gratis')
WHERE "plan_id" IN (SELECT "id" FROM "subscription_plans" WHERE "slug" = 'basico');

UPDATE "subscription_plans" SET "is_active" = false, "sort_order" = 0 WHERE "slug" = 'basico';
