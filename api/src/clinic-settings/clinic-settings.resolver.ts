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

@Resolver()
@UseGuards(JwtAuthGuard)
export class ClinicSettingsResolver {
  constructor(private readonly service: ClinicSettingsService) {}

  @Query(() => ClinicPayload)
  clinicSettings(): Promise<ClinicPayload> {
    return this.service.getClinic();
  }

  @Query(() => [StaffMemberPayload])
  staffMembers(): Promise<StaffMemberPayload[]> {
    return this.service.getClinic().then((c) => c.staffMembers);
  }

  @Mutation(() => ClinicPayload)
  updateClinicSettings(
    @Args('input') input: UpdateClinicInput,
  ): Promise<ClinicPayload> {
    return this.service.updateClinic(input);
  }

  @Mutation(() => [BusinessHoursPayload])
  updateBusinessHours(
    @Args('input', { type: () => [UpdateHoursInput] })
    input: UpdateHoursInput[],
  ): Promise<BusinessHoursPayload[]> {
    return this.service.updateBusinessHours(input);
  }

  @Mutation(() => StaffMemberPayload)
  addStaffMember(
    @Args('input') input: AddStaffInput,
  ): Promise<StaffMemberPayload> {
    return this.service.addStaffMember(input);
  }

  @Mutation(() => Boolean)
  removeStaffMember(@Args('id') id: string): Promise<boolean> {
    return this.service.removeStaffMember(id);
  }

  @Mutation(() => ClinicPayload)
  updateAppPreferences(
    @Args('input') input: AppPreferencesInput,
  ): Promise<ClinicPayload> {
    return this.service.updateAppPreferences(input);
  }

  @Mutation(() => ClinicPayload)
  deactivateClinic(): Promise<ClinicPayload> {
    return this.service.deactivateClinic();
  }
}
