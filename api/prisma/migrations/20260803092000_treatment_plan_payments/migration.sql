ALTER TYPE "AuditAction" ADD VALUE 'TREATMENT_PLAN_PAYMENT_CREATED';

CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'CARD', 'TRANSFER', 'OTHER');

CREATE TABLE "treatment_plan_payments" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "treatmentPlanId" UUID NOT NULL,
  "clinicId" UUID NOT NULL,
  "amount" DECIMAL(10, 2) NOT NULL,
  "method" "PaymentMethod" NOT NULL,
  "paidAt" TIMESTAMP(3) NOT NULL,
  "createdById" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "treatment_plan_payments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "treatment_plan_payments_amount_positive" CHECK ("amount" > 0),
  CONSTRAINT "treatment_plan_payments_treatmentPlanId_fkey"
    FOREIGN KEY ("treatmentPlanId") REFERENCES "treatment_plans"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "treatment_plan_payments_clinicId_fkey"
    FOREIGN KEY ("clinicId") REFERENCES "clinics"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "treatment_plan_payments_createdById_fkey"
    FOREIGN KEY ("createdById") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "treatment_plan_payments_treatmentPlanId_paidAt_idx"
ON "treatment_plan_payments"("treatmentPlanId", "paidAt");

CREATE INDEX "treatment_plan_payments_clinicId_idx"
ON "treatment_plan_payments"("clinicId");

CREATE INDEX "treatment_plan_payments_createdById_idx"
ON "treatment_plan_payments"("createdById");
