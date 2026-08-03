import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { PatientManagementService } from './patient-management.service';
import {
  CreatePatientInput,
  UpdatePatientInput,
  PatientFilterInput,
} from './dto/patient.input';
import { PatientPayload, PatientPagePayload } from './dto/patient.payload';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/required-permissions.decorator';
import { CurrentUser, type JwtPayload } from '../auth/decorators/current-user.decorator';
import { requireClinicId } from '../shared/utils/clinic-context.util';

@Resolver()
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PatientManagementResolver {
  constructor(private readonly service: PatientManagementService) {}

  @Query(() => PatientPagePayload)
  @RequirePermissions('patient.read')
  patients(
    @CurrentUser() user: JwtPayload,
    @Args('filter', { nullable: true }) filter?: PatientFilterInput,
    @Args('skip', { type: () => Int, nullable: true }) skip?: number,
    @Args('take', { type: () => Int, nullable: true }) take?: number,
  ): Promise<PatientPagePayload> {
    return this.service.findAll(requireClinicId(user), filter, skip, take);
  }

  @Query(() => PatientPayload)
  @RequirePermissions('patient.read')
  patientById(
    @CurrentUser() user: JwtPayload,
    @Args('id') id: string,
  ): Promise<PatientPayload> {
    return this.service.findOne(id, requireClinicId(user));
  }

  @Mutation(() => PatientPayload)
  @RequirePermissions('patient.create')
  createPatient(
    @CurrentUser() user: JwtPayload,
    @Args('input') input: CreatePatientInput,
  ): Promise<PatientPayload> {
    return this.service.create(input, user.sub, requireClinicId(user));
  }

  @Mutation(() => PatientPayload)
  @RequirePermissions('patient.update')
  updatePatient(
    @CurrentUser() user: JwtPayload,
    @Args('id') id: string,
    @Args('input') input: UpdatePatientInput,
  ): Promise<PatientPayload> {
    return this.service.update(id, input, user.sub, requireClinicId(user));
  }

  @Mutation(() => PatientPayload)
  @RequirePermissions('patient.deactivate')
  deactivatePatient(
    @CurrentUser() user: JwtPayload,
    @Args('id') id: string,
  ): Promise<PatientPayload> {
    return this.service.deactivate(id, user.sub, requireClinicId(user));
  }

  @Mutation(() => PatientPayload)
  @RequirePermissions('patient.reactivate')
  reactivatePatient(
    @CurrentUser() user: JwtPayload,
    @Args('id') id: string,
  ): Promise<PatientPayload> {
    return this.service.reactivate(id, user.sub, requireClinicId(user));
  }
}
