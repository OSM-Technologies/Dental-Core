import { UseGuards } from '@nestjs/common';
import { Args, Query, Resolver } from '@nestjs/graphql';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/required-permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';
import { requireClinicId } from '../shared/utils/clinic-context.util';
import { PatientDetailService } from './patient-detail.service';
import { PatientDetailPayload } from './dto/patient-detail.payload';

@Resolver()
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PatientDetailResolver {
  constructor(private readonly service: PatientDetailService) {}

  @Query(() => PatientDetailPayload)
  @RequirePermissions('patient.read')
  patientDetail(
    @Args('patientId') patientId: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<PatientDetailPayload> {
    return this.service.getPatientDetail(patientId, requireClinicId(user));
  }
}
