-- Backfill: copy Patient.allergies (free text) into PatientAllergy rows for
-- patients that already have a ClinicalRecord. Patients without a clinical
-- record are intentionally not backfilled (allergies require a record).
INSERT INTO patient_allergies (
  id,
  "clinicalRecordId",
  allergen,
  severity,
  "isActive",
  "createdById",
  "createdAt",
  "updatedAt"
)
SELECT
  gen_random_uuid(),
  cr.id,
  btrim(p.allergies),
  'UNKNOWN',
  true,
  '00000000-0000-4000-8000-000000000010',
  now(),
  now()
FROM patients p
JOIN clinical_records cr ON cr."patientId" = p.id
WHERE p.allergies IS NOT NULL
  AND btrim(p.allergies) <> '';

-- DropForeignKey
ALTER TABLE "clinical_records" DROP CONSTRAINT "clinical_records_patientId_fkey";

-- AlterTable
ALTER TABLE "patients" DROP COLUMN "allergies";

-- AddForeignKey
ALTER TABLE "clinical_records" ADD CONSTRAINT "clinical_records_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
