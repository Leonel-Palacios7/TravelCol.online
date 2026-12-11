-- Nueva categoría del directorio: taxis de cada municipio (sección «Moverte en el pueblo»).
INSERT INTO "business_categories" ("id", "slug", "name", "description", "icon", "sort_order")
VALUES (gen_random_uuid(), 'taxis', 'Taxi', 'Taxis del municipio: carreras urbanas, a fincas, veredas y la terminal, y servicio por horas.', 'car', 17)
ON CONFLICT ("slug") DO NOTHING;
