-- Add audit actions used by newer modules and laboratory orders.
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'CLINICAL_RECORD_CREATED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'CLINICAL_RECORD_UPDATED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'CLINICAL_INFO_ARCHIVED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'CLINICAL_NOTE_CREATED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'CLINICAL_NOTE_FINALIZED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'CLINICAL_NOTE_AMENDED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'TREATMENT_PLAN_CREATED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'TREATMENT_PLAN_UPDATED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'TREATMENT_PLAN_ITEM_ADDED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'TREATMENT_PLAN_APPROVED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'TREATMENT_PLAN_STARTED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'TREATMENT_PLAN_COMPLETED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'TREATMENT_PLAN_CANCELLED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LABORATORY_CREATED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LABORATORY_UPDATED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LABORATORY_DEACTIVATED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LABORATORY_REACTIVATED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LABORATORY_ORDER_CREATED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LABORATORY_ORDER_UPDATED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LABORATORY_ORDER_REQUESTED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LABORATORY_ORDER_SENT';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LABORATORY_ORDER_IN_PROGRESS';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LABORATORY_ORDER_READY';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LABORATORY_ORDER_DELIVERED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LABORATORY_ORDER_CANCELLED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LABORATORY_ORDER_COST_CHANGED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LABORATORY_ORDER_LABORATORY_CHANGED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LABORATORY_ORDER_EXPECTED_DELIVERY_CHANGED';

-- Compatibility for schemas that already contain treatment plan models in Prisma
-- but do not have a dedicated migration yet. These tables are required for
-- laboratory order foreign keys and are no-ops when they already exist.
DO $$
BEGIN
  CREATE TYPE "TreatmentPlanStatus" AS ENUM (
    'PROPOSED',
    'APPROVED',
    'IN_PROGRESS',
    'COMPLETED',
    'CANCELLED'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "treatment_plans" (
  "id" UUID NOT NULL,
  "patientId" UUID NOT NULL,
  "clinicalRecordId" UUID,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "status" "TreatmentPlanStatus" NOT NULL DEFAULT 'PROPOSED',
  "discountAmount" DECIMAL(10,2) DEFAULT 0,
  "proposedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "approvedAt" TIMESTAMP(3),
  "startedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "cancelledAt" TIMESTAMP(3),
  "cancellationReason" TEXT,
  "createdById" UUID NOT NULL,
  "updatedById" UUID,
  "approvedById" UUID,
  "cancelledById" UUID,
  "archivedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "treatment_plans_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "treatment_plan_items" (
  "id" UUID NOT NULL,
  "treatmentPlanId" UUID NOT NULL,
  "treatmentId" UUID NOT NULL,
  "diagnosisId" UUID,
  "toothNumber" INTEGER,
  "quantity" INTEGER NOT NULL DEFAULT 1,
  "unitPrice" DECIMAL(10,2) NOT NULL,
  "subtotal" DECIMAL(10,2) NOT NULL,
  "estimatedDurationMinutes" INTEGER NOT NULL DEFAULT 0,
  "plannedSessions" INTEGER NOT NULL DEFAULT 1,
  "completedSessions" INTEGER NOT NULL DEFAULT 0,
  "treatmentSnapshot" JSONB NOT NULL,
  "notes" TEXT,
  "displayOrder" INTEGER NOT NULL DEFAULT 0,
  "createdById" UUID NOT NULL,
  "updatedById" UUID,
  "archivedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "treatment_plan_items_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "treatment_plan_sessions" (
  "id" UUID NOT NULL,
  "treatmentPlanId" UUID NOT NULL,
  "treatmentPlanItemId" UUID,
  "appointmentId" UUID,
  "sessionNumber" INTEGER NOT NULL,
  "scheduledAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "status" TEXT NOT NULL DEFAULT 'PLANNED',
  "notes" TEXT,
  "performedById" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "treatment_plan_sessions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "treatment_plans_patientId_status_idx" ON "treatment_plans"("patientId", "status");
CREATE INDEX IF NOT EXISTS "treatment_plans_status_idx" ON "treatment_plans"("status");
CREATE INDEX IF NOT EXISTS "treatment_plans_createdById_idx" ON "treatment_plans"("createdById");
CREATE INDEX IF NOT EXISTS "treatment_plan_items_treatmentPlanId_displayOrder_idx" ON "treatment_plan_items"("treatmentPlanId", "displayOrder");
CREATE UNIQUE INDEX IF NOT EXISTS "treatment_plan_sessions_treatmentPlanId_sessionNumber_key" ON "treatment_plan_sessions"("treatmentPlanId", "sessionNumber");
CREATE INDEX IF NOT EXISTS "treatment_plan_sessions_treatmentPlanId_idx" ON "treatment_plan_sessions"("treatmentPlanId");

DO $$
BEGIN
  ALTER TABLE "treatment_plans" ADD CONSTRAINT "treatment_plans_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "treatment_plans" ADD CONSTRAINT "treatment_plans_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "treatment_plans" ADD CONSTRAINT "treatment_plans_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "treatment_plans" ADD CONSTRAINT "treatment_plans_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "treatment_plans" ADD CONSTRAINT "treatment_plans_cancelledById_fkey" FOREIGN KEY ("cancelledById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "treatment_plan_items" ADD CONSTRAINT "treatment_plan_items_treatmentPlanId_fkey" FOREIGN KEY ("treatmentPlanId") REFERENCES "treatment_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "treatment_plan_items" ADD CONSTRAINT "treatment_plan_items_treatmentId_fkey" FOREIGN KEY ("treatmentId") REFERENCES "treatments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "treatment_plan_items" ADD CONSTRAINT "treatment_plan_items_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "treatment_plan_items" ADD CONSTRAINT "treatment_plan_items_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "treatment_plan_sessions" ADD CONSTRAINT "treatment_plan_sessions_treatmentPlanId_fkey" FOREIGN KEY ("treatmentPlanId") REFERENCES "treatment_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "treatment_plan_sessions" ADD CONSTRAINT "treatment_plan_sessions_treatmentPlanItemId_fkey" FOREIGN KEY ("treatmentPlanItemId") REFERENCES "treatment_plan_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "treatment_plan_sessions" ADD CONSTRAINT "treatment_plan_sessions_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "treatment_plan_sessions" ADD CONSTRAINT "treatment_plan_sessions_performedById_fkey" FOREIGN KEY ("performedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- CreateEnum
DO $$
BEGIN
  CREATE TYPE "LaboratoryOrderStatus" AS ENUM (
    'DRAFT',
    'REQUESTED',
    'SENT',
    'IN_PROGRESS',
    'READY',
    'DELIVERED',
    'CANCELLED'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- CreateTable
CREATE TABLE "laboratories" (
  "id" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "contactName" TEXT,
  "phone" TEXT,
  "email" TEXT,
  "address" TEXT,
  "specialties" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "estimatedTurnaroundDays" INTEGER,
  "notes" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdById" UUID NOT NULL,
  "updatedById" UUID,
  "deactivatedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "laboratories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "laboratory_orders" (
  "id" UUID NOT NULL,
  "patientId" UUID NOT NULL,
  "staffId" UUID NOT NULL,
  "laboratoryId" UUID NOT NULL,
  "treatmentId" UUID,
  "treatmentPlanId" UUID,
  "treatmentPlanItemId" UUID,
  "appointmentId" UUID,
  "orderNumber" TEXT NOT NULL,
  "workType" TEXT NOT NULL,
  "toothNumbers" INTEGER[] NOT NULL,
  "description" TEXT NOT NULL,
  "material" TEXT,
  "shade" TEXT,
  "status" "LaboratoryOrderStatus" NOT NULL DEFAULT 'DRAFT',
  "requestedAt" TIMESTAMP(3),
  "sentAt" TIMESTAMP(3),
  "expectedDeliveryAt" TIMESTAMP(3),
  "readyAt" TIMESTAMP(3),
  "receivedAt" TIMESTAMP(3),
  "deliveredAt" TIMESTAMP(3),
  "cancelledAt" TIMESTAMP(3),
  "cancellationReason" TEXT,
  "estimatedCost" DECIMAL(10,2),
  "finalCost" DECIMAL(10,2),
  "clinicalNotes" TEXT,
  "internalNotes" TEXT,
  "createdById" UUID NOT NULL,
  "updatedById" UUID,
  "archivedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "laboratory_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "laboratory_order_history" (
  "id" UUID NOT NULL,
  "orderId" UUID NOT NULL,
  "action" TEXT NOT NULL,
  "fromStatus" "LaboratoryOrderStatus",
  "toStatus" "LaboratoryOrderStatus",
  "notes" TEXT,
  "changedById" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "laboratory_order_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "laboratories_name_key" ON "laboratories"("name");
CREATE INDEX "laboratories_isActive_idx" ON "laboratories"("isActive");
CREATE INDEX "laboratories_name_idx" ON "laboratories"("name");

-- CreateIndex
CREATE UNIQUE INDEX "laboratory_orders_orderNumber_key" ON "laboratory_orders"("orderNumber");
CREATE INDEX "laboratory_orders_patientId_status_idx" ON "laboratory_orders"("patientId", "status");
CREATE INDEX "laboratory_orders_staffId_status_idx" ON "laboratory_orders"("staffId", "status");
CREATE INDEX "laboratory_orders_laboratoryId_status_idx" ON "laboratory_orders"("laboratoryId", "status");
CREATE INDEX "laboratory_orders_treatmentId_idx" ON "laboratory_orders"("treatmentId");
CREATE INDEX "laboratory_orders_treatmentPlanId_idx" ON "laboratory_orders"("treatmentPlanId");
CREATE INDEX "laboratory_orders_treatmentPlanItemId_idx" ON "laboratory_orders"("treatmentPlanItemId");
CREATE INDEX "laboratory_orders_appointmentId_idx" ON "laboratory_orders"("appointmentId");
CREATE INDEX "laboratory_orders_status_expectedDeliveryAt_idx" ON "laboratory_orders"("status", "expectedDeliveryAt");
CREATE INDEX "laboratory_orders_orderNumber_idx" ON "laboratory_orders"("orderNumber");
CREATE INDEX "laboratory_orders_createdAt_idx" ON "laboratory_orders"("createdAt");

-- CreateIndex
CREATE INDEX "laboratory_order_history_orderId_createdAt_idx" ON "laboratory_order_history"("orderId", "createdAt");
CREATE INDEX "laboratory_order_history_changedById_idx" ON "laboratory_order_history"("changedById");

-- AddForeignKey
ALTER TABLE "laboratories" ADD CONSTRAINT "laboratories_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "laboratories" ADD CONSTRAINT "laboratories_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "laboratory_orders" ADD CONSTRAINT "laboratory_orders_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "laboratory_orders" ADD CONSTRAINT "laboratory_orders_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "staff_members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "laboratory_orders" ADD CONSTRAINT "laboratory_orders_laboratoryId_fkey" FOREIGN KEY ("laboratoryId") REFERENCES "laboratories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "laboratory_orders" ADD CONSTRAINT "laboratory_orders_treatmentId_fkey" FOREIGN KEY ("treatmentId") REFERENCES "treatments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "laboratory_orders" ADD CONSTRAINT "laboratory_orders_treatmentPlanId_fkey" FOREIGN KEY ("treatmentPlanId") REFERENCES "treatment_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "laboratory_orders" ADD CONSTRAINT "laboratory_orders_treatmentPlanItemId_fkey" FOREIGN KEY ("treatmentPlanItemId") REFERENCES "treatment_plan_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "laboratory_orders" ADD CONSTRAINT "laboratory_orders_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "laboratory_orders" ADD CONSTRAINT "laboratory_orders_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "laboratory_orders" ADD CONSTRAINT "laboratory_orders_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "laboratory_order_history" ADD CONSTRAINT "laboratory_order_history_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "laboratory_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "laboratory_order_history" ADD CONSTRAINT "laboratory_order_history_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
