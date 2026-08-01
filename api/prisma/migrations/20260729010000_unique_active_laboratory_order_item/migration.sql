-- One treatment-plan item can have only one non-cancelled, non-archived laboratory order.
CREATE UNIQUE INDEX IF NOT EXISTS "laboratory_orders_treatmentPlanItemId_active_key"
  ON "laboratory_orders" ("treatmentPlanItemId")
  WHERE "treatmentPlanItemId" IS NOT NULL
    AND "archivedAt" IS NULL
    AND "status" != 'CANCELLED';
