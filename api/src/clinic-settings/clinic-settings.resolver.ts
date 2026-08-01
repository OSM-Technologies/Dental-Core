import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { ClinicSettingsService } from './clinic-settings.service';
import {
  UpdateClinicInput,
  UpdateHoursInput,
  AddStaffInput,
  AppPreferencesInput,
} from './dto/clinic.input';
import {
  ClinicPayload,
  BusinessHoursPayload,
  StaffMemberPayload,
} from './dto/clinic.payload';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/required-permissions.decorator';

@Resolver()
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ClinicSettingsResolver {
  constructor(private readonly service: ClinicSettingsService) {}

  @Query(() => ClinicPayload)
  @RequirePermissions('clinic_settings.read')
  clinicSettings(): Promise<ClinicPayload> {
    return this.service.getClinic();
  }

  @Query(() => [StaffMemberPayload])
  @RequirePermissions('clinic_settings.read')
  staffMembers(): Promise<StaffMemberPayload[]> {
    return this.service.getClinic().then((c) => c.staffMembers);
  }

  @Mutation(() => ClinicPayload)
  @RequirePermissions('clinic_settings.update')
  updateClinicSettings(
    @Args('input') input: UpdateClinicInput,
  ): Promise<ClinicPayload> {
    return this.service.updateClinic(input);
  }

  @Mutation(() => [BusinessHoursPayload])
  @RequirePermissions('clinic_settings.business_hours.update')
  updateBusinessHours(
    @Args('input', { type: () => [UpdateHoursInput] })
    input: UpdateHoursInput[],
  ): Promise<BusinessHoursPayload[]> {
    return this.service.updateBusinessHours(input);
  }

  @Mutation(() => StaffMemberPayload)
  @RequirePermissions('staff.create')
  addStaffMember(
    @Args('input') input: AddStaffInput,
  ): Promise<StaffMemberPayload> {
    return this.service.addStaffMember(input);
  }

  @Mutation(() => Boolean)
  @RequirePermissions('staff.deactivate')
  removeStaffMember(@Args('id') id: string): Promise<boolean> {
    return this.service.removeStaffMember(id);
  }

  @Mutation(() => ClinicPayload)
  @RequirePermissions('clinic_settings.preferences.update')
  updateAppPreferences(
    @Args('input') input: AppPreferencesInput,
  ): Promise<ClinicPayload> {
    return this.service.updateAppPreferences(input);
  }

  @Mutation(() => ClinicPayload)
  @RequirePermissions('clinic_settings.deactivate')
  deactivateClinic(): Promise<ClinicPayload> {
    return this.service.deactivateClinic();
  }
}
