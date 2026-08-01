import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { StaffService } from './staff.service';
import {
  CreateStaffInput,
  UpdateStaffInput,
  StaffStatus,
} from './dto/staff.input';
import { StaffPayload } from './dto/staff.payload';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/required-permissions.decorator';

@Resolver()
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class StaffResolver {
  constructor(private readonly service: StaffService) {}

  @Query(() => [StaffPayload])
  @RequirePermissions('staff.read')
  staff(
    @Args('status', { type: () => String, nullable: true }) status?: string,
    @Args('role', { type: () => String, nullable: true }) role?: string,
    @Args('search', { type: () => String, nullable: true }) search?: string,
  ): Promise<StaffPayload[]> {
    return this.service.findAll({ status, role, search });
  }

  @Query(() => StaffPayload)
  @RequirePermissions('staff.read')
  staffMember(@Args('id') id: string): Promise<StaffPayload> {
    return this.service.findOne(id);
  }

  @Mutation(() => StaffPayload)
  @RequirePermissions('staff.create')
  createStaffMember(
    @Args('input') input: CreateStaffInput,
  ): Promise<StaffPayload> {
    return this.service.create(input);
  }

  @Mutation(() => StaffPayload)
  @RequirePermissions('staff.update')
  updateStaffMember(
    @Args('id') id: string,
    @Args('input') input: UpdateStaffInput,
  ): Promise<StaffPayload> {
    return this.service.update(id, input);
  }

  @Mutation(() => Boolean)
  @RequirePermissions('staff.deactivate')
  removeStaffMember(@Args('id') id: string): Promise<boolean> {
    return this.service.remove(id);
  }
}
