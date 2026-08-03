-- Historical rows may share the same tooth number. Only the current row must
-- remain unique for each odontogram/tooth pair.
DROP INDEX IF EXISTS "tooth_records_odontogramId_toothNumber_isCurrent_key";

CREATE INDEX "tooth_records_odontogramId_toothNumber_idx"
ON "tooth_records"("odontogramId", "toothNumber");

CREATE UNIQUE INDEX "tooth_records_current_tooth_key"
ON "tooth_records"("odontogramId", "toothNumber")
WHERE "isCurrent" = true;
