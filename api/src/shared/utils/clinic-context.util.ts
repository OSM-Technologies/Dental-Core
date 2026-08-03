import { ForbiddenException } from '@nestjs/common';
import type { JwtPayload } from '../../auth/decorators/current-user.decorator';

/**
 * Returns the clinicId for a tenant-scoped operation.
 *
 * The backend is the authority for clinic isolation: the clinicId is derived
 * from the authenticated user's StaffMember record (never trusted from the
 * GraphQL input). Throws ForbiddenException when the user has no clinic
 * (e.g. platform-level users that are not staff members).
 */
export function requireClinicId(user?: JwtPayload | null): string {
  if (!user?.clinicId) {
    throw new ForbiddenException('User does not belong to a clinic');
  }
  return user.clinicId;
}
