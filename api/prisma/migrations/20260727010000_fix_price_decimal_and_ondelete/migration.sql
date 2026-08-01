-- AlterTable: Fix Treatment.price from Float to Decimal
ALTER TABLE "treatments" ALTER COLUMN "price" SET DATA TYPE DECIMAL(10,2);

-- AddForeignKey: ClinicalRecord.patientId -> Patient
ALTER TABLE "clinical_records" DROP CONSTRAINT IF EXISTS "clinical_records_patientId_fkey";
ALTER TABLE "clinical_records" ADD CONSTRAINT "clinical_records_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey: MedicalHistoryEntry -> ClinicalRecord
ALTER TABLE "medical_history_entries" DROP CONSTRAINT IF EXISTS "medical_history_entries_clinicalRecordId_fkey";
ALTER TABLE "medical_history_entries" ADD CONSTRAINT "medical_history_entries_clinicalRecordId_fkey" FOREIGN KEY ("clinicalRecordId") REFERENCES "clinical_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey: PatientAllergy -> ClinicalRecord
ALTER TABLE "patient_allergies" DROP CONSTRAINT IF EXISTS "patient_allergies_clinicalRecordId_fkey";
ALTER TABLE "patient_allergies" ADD CONSTRAINT "patient_allergies_clinicalRecordId_fkey" FOREIGN KEY ("clinicalRecordId") REFERENCES "clinical_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey: PatientMedication -> ClinicalRecord
ALTER TABLE "patient_medications" DROP CONSTRAINT IF EXISTS "patient_medications_clinicalRecordId_fkey";
ALTER TABLE "patient_medications" ADD CONSTRAINT "patient_medications_clinicalRecordId_fkey" FOREIGN KEY ("clinicalRecordId") REFERENCES "clinical_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey: Odontogram -> ClinicalRecord
ALTER TABLE "odontograms" DROP CONSTRAINT IF EXISTS "odontograms_clinicalRecordId_fkey";
ALTER TABLE "odontograms" ADD CONSTRAINT "odontograms_clinicalRecordId_fkey" FOREIGN KEY ("clinicalRecordId") REFERENCES "clinical_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey: ToothRecord -> Odontogram
ALTER TABLE "tooth_records" DROP CONSTRAINT IF EXISTS "tooth_records_odontogramId_fkey";
ALTER TABLE "tooth_records" ADD CONSTRAINT "tooth_records_odontogramId_fkey" FOREIGN KEY ("odontogramId") REFERENCES "odontograms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey: Diagnosis -> ClinicalRecord
ALTER TABLE "diagnoses" DROP CONSTRAINT IF EXISTS "diagnoses_clinicalRecordId_fkey";
ALTER TABLE "diagnoses" ADD CONSTRAINT "diagnoses_clinicalRecordId_fkey" FOREIGN KEY ("clinicalRecordId") REFERENCES "clinical_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey: ClinicalNote -> ClinicalRecord
ALTER TABLE "clinical_notes" DROP CONSTRAINT IF EXISTS "clinical_notes_clinicalRecordId_fkey";
ALTER TABLE "clinical_notes" ADD CONSTRAINT "clinical_notes_clinicalRecordId_fkey" FOREIGN KEY ("clinicalRecordId") REFERENCES "clinical_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey: ClinicalNote -> Appointment (SetNull)
ALTER TABLE "clinical_notes" DROP CONSTRAINT IF EXISTS "clinical_notes_appointmentId_fkey";
ALTER TABLE "clinical_notes" ADD CONSTRAINT "clinical_notes_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey: TreatmentPlan -> Patient (Restrict)
ALTER TABLE "treatment_plans" DROP CONSTRAINT IF EXISTS "treatment_plans_patientId_fkey";
ALTER TABLE "treatment_plans" ADD CONSTRAINT "treatment_plans_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey: TreatmentPlan -> ClinicalRecord (SetNull)
ALTER TABLE "treatment_plans" DROP CONSTRAINT IF EXISTS "treatment_plans_clinicalRecordId_fkey";
ALTER TABLE "treatment_plans" ADD CONSTRAINT "treatment_plans_clinicalRecordId_fkey" FOREIGN KEY ("clinicalRecordId") REFERENCES "clinical_records"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey: TreatmentPlanItem -> TreatmentPlan
ALTER TABLE "treatment_plan_items" DROP CONSTRAINT IF EXISTS "treatment_plan_items_treatmentPlanId_fkey";
ALTER TABLE "treatment_plan_items" ADD CONSTRAINT "treatment_plan_items_treatmentPlanId_fkey" FOREIGN KEY ("treatmentPlanId") REFERENCES "treatment_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey: TreatmentPlanItem -> Treatment (Restrict)
ALTER TABLE "treatment_plan_items" DROP CONSTRAINT IF EXISTS "treatment_plan_items_treatmentId_fkey";
ALTER TABLE "treatment_plan_items" ADD CONSTRAINT "treatment_plan_items_treatmentId_fkey" FOREIGN KEY ("treatmentId") REFERENCES "treatments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey: TreatmentPlanItem -> Diagnosis (SetNull)
ALTER TABLE "treatment_plan_items" DROP CONSTRAINT IF EXISTS "treatment_plan_items_diagnosisId_fkey";
ALTER TABLE "treatment_plan_items" ADD CONSTRAINT "treatment_plan_items_diagnosisId_fkey" FOREIGN KEY ("diagnosisId") REFERENCES "diagnoses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey: TreatmentPlanSession -> TreatmentPlan
ALTER TABLE "treatment_plan_sessions" DROP CONSTRAINT IF EXISTS "treatment_plan_sessions_treatmentPlanId_fkey";
ALTER TABLE "treatment_plan_sessions" ADD CONSTRAINT "treatment_plan_sessions_treatmentPlanId_fkey" FOREIGN KEY ("treatmentPlanId") REFERENCES "treatment_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey: TreatmentPlanSession -> TreatmentPlanItem (SetNull)
ALTER TABLE "treatment_plan_sessions" DROP CONSTRAINT IF EXISTS "treatment_plan_sessions_treatmentPlanItemId_fkey";
ALTER TABLE "treatment_plan_sessions" ADD CONSTRAINT "treatment_plan_sessions_treatmentPlanItemId_fkey" FOREIGN KEY ("treatmentPlanItemId") REFERENCES "treatment_plan_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey: TreatmentPlanSession -> Appointment (SetNull)
ALTER TABLE "treatment_plan_sessions" DROP CONSTRAINT IF EXISTS "treatment_plan_sessions_appointmentId_fkey";
ALTER TABLE "treatment_plan_sessions" ADD CONSTRAINT "treatment_plan_sessions_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey: LaboratoryOrder -> Patient (Restrict)
ALTER TABLE "laboratory_orders" DROP CONSTRAINT IF EXISTS "laboratory_orders_patientId_fkey";
ALTER TABLE "laboratory_orders" ADD CONSTRAINT "laboratory_orders_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey: LaboratoryOrder -> StaffMember (Restrict)
ALTER TABLE "laboratory_orders" DROP CONSTRAINT IF EXISTS "laboratory_orders_staffId_fkey";
ALTER TABLE "laboratory_orders" ADD CONSTRAINT "laboratory_orders_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "staff_members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey: LaboratoryOrder -> Laboratory (Restrict)
ALTER TABLE "laboratory_orders" DROP CONSTRAINT IF EXISTS "laboratory_orders_laboratoryId_fkey";
ALTER TABLE "laboratory_orders" ADD CONSTRAINT "laboratory_orders_laboratoryId_fkey" FOREIGN KEY ("laboratoryId") REFERENCES "laboratories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey: InventoryItem -> InventoryCategory (Restrict)
ALTER TABLE "inventory_items" DROP CONSTRAINT IF EXISTS "inventory_items_categoryId_fkey";
ALTER TABLE "inventory_items" ADD CONSTRAINT "inventory_items_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "inventory_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey: InventoryMovement -> InventoryItem (Restrict)
ALTER TABLE "inventory_movements" DROP CONSTRAINT IF EXISTS "inventory_movements_inventoryItemId_fkey";
ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_inventoryItemId_fkey" FOREIGN KEY ("inventoryItemId") REFERENCES "inventory_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey: InventoryBatch -> InventoryItem (Restrict)
ALTER TABLE "inventory_batches" DROP CONSTRAINT IF EXISTS "inventory_batches_inventoryItemId_fkey";
ALTER TABLE "inventory_batches" ADD CONSTRAINT "inventory_batches_inventoryItemId_fkey" FOREIGN KEY ("inventoryItemId") REFERENCES "inventory_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey: Appointment -> Patient (Restrict)
ALTER TABLE "appointments" DROP CONSTRAINT IF EXISTS "appointments_patientId_fkey";
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey: Appointment -> StaffMember (Restrict)
ALTER TABLE "appointments" DROP CONSTRAINT IF EXISTS "appointments_staffId_fkey";
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "staff_members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey: Appointment -> Treatment (SetNull)
ALTER TABLE "appointments" DROP CONSTRAINT IF EXISTS "appointments_treatmentId_fkey";
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_treatmentId_fkey" FOREIGN KEY ("treatmentId") REFERENCES "treatments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
