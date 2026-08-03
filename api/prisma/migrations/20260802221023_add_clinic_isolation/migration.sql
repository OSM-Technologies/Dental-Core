/*
  Multi-clinic isolation (H-001).

  Strategy for tables with existing data:
    1. Add "clinicId" as NULLABLE.
    2. Backfill every existing row with the first clinic's id.
    3. Set NOT NULL (except audit_logs / laboratories, which are nullable by design).
*/

-- AlterTable (nullable first)
ALTER TABLE "appointments" ADD COLUMN     "clinicId" UUID;
ALTER TABLE "audit_logs" ADD COLUMN     "clinicId" UUID;
ALTER TABLE "clinical_records" ADD COLUMN     "clinicId" UUID;
ALTER TABLE "inventory_categories" ADD COLUMN     "clinicId" UUID;
ALTER TABLE "inventory_items" ADD COLUMN     "clinicId" UUID;
ALTER TABLE "laboratories" ADD COLUMN     "clinicId" UUID;
ALTER TABLE "laboratory_orders" ADD COLUMN     "clinicId" UUID;
ALTER TABLE "patients" ADD COLUMN     "clinicId" UUID;
ALTER TABLE "treatment_plans" ADD COLUMN     "clinicId" UUID;

-- Data migration: assign existing rows to a clinic.
-- If no clinic exists yet (e.g. fresh test/CI databases where migrations run
-- before seeds), create the root clinic with the canonical seed id so the
-- seed's upsert reuses it.
INSERT INTO "clinics" ("id", "name", "timezone", "theme", "createdAt", "updatedAt")
SELECT '00000000-0000-0000-0000-000000000001', 'DentalCore', 'America/Mexico_City', 'light', NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM "clinics");

DO $$
DECLARE
    first_clinic_id UUID;
BEGIN
    SELECT id INTO first_clinic_id FROM "clinics" ORDER BY "createdAt" ASC LIMIT 1;

    IF first_clinic_id IS NULL THEN
        RAISE EXCEPTION 'Cannot backfill clinicId: no clinic exists. Seed a clinic before migrating.';
    END IF;

    UPDATE "appointments"      SET "clinicId" = first_clinic_id WHERE "clinicId" IS NULL;
    UPDATE "clinical_records"  SET "clinicId" = first_clinic_id WHERE "clinicId" IS NULL;
    UPDATE "inventory_categories" SET "clinicId" = first_clinic_id WHERE "clinicId" IS NULL;
    UPDATE "inventory_items"   SET "clinicId" = first_clinic_id WHERE "clinicId" IS NULL;
    UPDATE "laboratories"      SET "clinicId" = first_clinic_id WHERE "clinicId" IS NULL;
    UPDATE "laboratory_orders" SET "clinicId" = first_clinic_id WHERE "clinicId" IS NULL;
    UPDATE "patients"          SET "clinicId" = first_clinic_id WHERE "clinicId" IS NULL;
    UPDATE "treatment_plans"   SET "clinicId" = first_clinic_id WHERE "clinicId" IS NULL;
    UPDATE "audit_logs"        SET "clinicId" = first_clinic_id WHERE "clinicId" IS NULL;
END $$;

-- NOT NULL on tenant-scoped tables (audit_logs and laboratories remain nullable).
ALTER TABLE "appointments" ALTER COLUMN "clinicId" SET NOT NULL;
ALTER TABLE "clinical_records" ALTER COLUMN "clinicId" SET NOT NULL;
ALTER TABLE "inventory_categories" ALTER COLUMN "clinicId" SET NOT NULL;
ALTER TABLE "inventory_items" ALTER COLUMN "clinicId" SET NOT NULL;
ALTER TABLE "laboratory_orders" ALTER COLUMN "clinicId" SET NOT NULL;
ALTER TABLE "patients" ALTER COLUMN "clinicId" SET NOT NULL;
ALTER TABLE "treatment_plans" ALTER COLUMN "clinicId" SET NOT NULL;

-- CreateIndex
CREATE INDEX "appointments_clinicId_idx" ON "appointments"("clinicId");
CREATE INDEX "audit_logs_clinicId_idx" ON "audit_logs"("clinicId");
CREATE INDEX "clinical_records_clinicId_idx" ON "clinical_records"("clinicId");
CREATE INDEX "inventory_categories_clinicId_idx" ON "inventory_categories"("clinicId");
CREATE INDEX "inventory_items_clinicId_idx" ON "inventory_items"("clinicId");
CREATE INDEX "laboratories_clinicId_idx" ON "laboratories"("clinicId");
CREATE INDEX "laboratory_orders_clinicId_idx" ON "laboratory_orders"("clinicId");
CREATE INDEX "patients_clinicId_idx" ON "patients"("clinicId");
CREATE INDEX "treatment_plans_clinicId_idx" ON "treatment_plans"("clinicId");

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "clinical_records" ADD CONSTRAINT "clinical_records_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "treatment_plans" ADD CONSTRAINT "treatment_plans_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "laboratories" ADD CONSTRAINT "laboratories_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "laboratory_orders" ADD CONSTRAINT "laboratory_orders_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "inventory_categories" ADD CONSTRAINT "inventory_categories_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "inventory_items" ADD CONSTRAINT "inventory_items_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "patients" ADD CONSTRAINT "patients_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
