-- Treatment catalogs are clinic-owned. Existing global treatments are copied to
-- every clinic so references can be reassigned without losing historical data.
ALTER TABLE "treatments" ADD COLUMN "clinicId" UUID;

DROP INDEX IF EXISTS "treatments_name_key";

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "treatments")
     AND NOT EXISTS (SELECT 1 FROM "clinics") THEN
    RAISE EXCEPTION 'Cannot scope existing treatments because no clinic exists';
  END IF;
END $$;

CREATE TEMP TABLE "_treatment_clinic_map" ON COMMIT DROP AS
SELECT
  treatment."id" AS "oldId",
  clinic."id" AS "clinicId",
  CASE
    WHEN clinic."id" = (
      SELECT first_clinic."id"
      FROM "clinics" AS first_clinic
      ORDER BY first_clinic."id"::text
      LIMIT 1
    ) THEN treatment."id"
    ELSE gen_random_uuid()
  END AS "newId"
FROM "treatments" AS treatment
CROSS JOIN "clinics" AS clinic;

UPDATE "treatments" AS treatment
SET "clinicId" = mapping."clinicId"
FROM "_treatment_clinic_map" AS mapping
WHERE mapping."oldId" = treatment."id"
  AND mapping."newId" = treatment."id";

INSERT INTO "treatments" (
  "id",
  "clinicId",
  "name",
  "description",
  "price",
  "estimatedDuration",
  "isActive",
  "createdAt",
  "updatedAt"
)
SELECT
  mapping."newId",
  mapping."clinicId",
  treatment."name",
  treatment."description",
  treatment."price",
  treatment."estimatedDuration",
  treatment."isActive",
  treatment."createdAt",
  treatment."updatedAt"
FROM "_treatment_clinic_map" AS mapping
JOIN "treatments" AS treatment ON treatment."id" = mapping."oldId"
WHERE mapping."newId" <> mapping."oldId";

UPDATE "appointments" AS appointment
SET "treatmentId" = mapping."newId"
FROM "_treatment_clinic_map" AS mapping
WHERE appointment."treatmentId" = mapping."oldId"
  AND appointment."clinicId" = mapping."clinicId";

UPDATE "treatment_plan_items" AS item
SET "treatmentId" = mapping."newId"
FROM "treatment_plans" AS plan,
     "_treatment_clinic_map" AS mapping
WHERE item."treatmentPlanId" = plan."id"
  AND item."treatmentId" = mapping."oldId"
  AND plan."clinicId" = mapping."clinicId";

UPDATE "laboratory_orders" AS laboratory_order
SET "treatmentId" = mapping."newId"
FROM "_treatment_clinic_map" AS mapping
WHERE laboratory_order."treatmentId" = mapping."oldId"
  AND laboratory_order."clinicId" = mapping."clinicId";

ALTER TABLE "treatments" ALTER COLUMN "clinicId" SET NOT NULL;

ALTER TABLE "treatments"
ADD CONSTRAINT "treatments_clinicId_fkey"
FOREIGN KEY ("clinicId") REFERENCES "clinics"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE UNIQUE INDEX "treatments_clinicId_name_key"
ON "treatments"("clinicId", "name");

CREATE INDEX "treatments_clinicId_isActive_idx"
ON "treatments"("clinicId", "isActive");

-- Inventory category names are likewise unique within a clinic, not globally.
DROP INDEX IF EXISTS "inventory_categories_name_key";

CREATE UNIQUE INDEX "inventory_categories_clinicId_name_key"
ON "inventory_categories"("clinicId", "name");
