-- AppointmentConflictIndex: prevents two non-cancelled appointments for same staff at same start time
CREATE UNIQUE INDEX IF NOT EXISTS "appointments_staffId_startAt_active_key"
  ON "appointments" ("staffId", "startAt")
  WHERE "status" != 'CANCELLED';

-- Treatment catalog: price decimal already applied in 20260727010000 migration
