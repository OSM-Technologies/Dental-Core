# Audit Log Coverage

The audit viewer at `/access/audit-logs` reads the existing `AuditLog` model and
does not add new Prisma fields or clinic scoping.

## Currently Recorded

- Authentication: `LOGIN_SUCCESS`, `LOGOUT`.
- PBAC: role, permission, user-role, user-permission changes, plus
  `PBAC_ESCALATION_BLOCKED`.
- Clinical records: record creation/update, clinical archive events, and
  clinical note creation/finalization/amendment.
- Treatment plans: plan creation/update, item addition, approval, start,
  completion, and cancellation.
- Laboratory: laboratory create/update/deactivate/reactivate and laboratory
  order lifecycle, cost, laboratory, and expected-delivery changes.

## Critical Gaps

These domains have user-facing mutations but do not consistently create
`AuditLog` records today:

- Patients.
- Appointments.
- Inventory.
- Clinic settings.

The viewer surfaces only records that are actually present in `audit_logs`.
Adding full write coverage for the gaps above should be handled as separate,
domain-specific work so each mutation can record the right resource id and safe
metadata.
