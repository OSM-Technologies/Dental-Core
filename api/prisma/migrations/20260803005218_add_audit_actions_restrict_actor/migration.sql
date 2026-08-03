-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AuditAction" ADD VALUE 'PATIENT_CREATED';
ALTER TYPE "AuditAction" ADD VALUE 'PATIENT_UPDATED';
ALTER TYPE "AuditAction" ADD VALUE 'PATIENT_DEACTIVATED';
ALTER TYPE "AuditAction" ADD VALUE 'PATIENT_REACTIVATED';
ALTER TYPE "AuditAction" ADD VALUE 'APPOINTMENT_CANCELLED';
ALTER TYPE "AuditAction" ADD VALUE 'INVENTORY_MOVEMENT_CREATED';
ALTER TYPE "AuditAction" ADD VALUE 'INVENTORY_MOVEMENT_REVERSED';

-- DropForeignKey
ALTER TABLE "audit_logs" DROP CONSTRAINT "audit_logs_userId_fkey";

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
