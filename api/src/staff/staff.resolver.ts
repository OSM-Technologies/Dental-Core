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

@Resolver()
@UseGuards(JwtAuthGuard)
export class StaffResolver {
  constructor(private readonly service: StaffService) {}

  @Query(() => [StaffPayload])
  staff(
    @Args('status', { type: () => String, nullable: true }) status?: string,
    @Args('role', { type: () => String, nullable: true }) role?: string,
    @Args('search', { type: () => String, nullable: true }) search?: string,
  ): Promise<StaffPayload[]> {
    return this.service.findAll({ status, role, search });
  }

  @Query(() => StaffPayload)
  staffMember(@Args('id') id: string): Promise<StaffPayload> {
    return this.service.findOne(id);
  }

  @Mutation(() => StaffPayload)
  createStaffMember(
    @Args('input') input: CreateStaffInput,
  ): Promise<StaffPayload> {
    return this.service.create(input);
  }

  @Mutation(() => StaffPayload)
  updateStaffMember(
    @Args('id') id: string,
    @Args('input') input: UpdateStaffInput,
  ): Promise<StaffPayload> {
    return this.service.update(id, input);
  }

  @Mutation(() => Boolean)
  removeStaffMember(@Args('id') id: string): Promise<boolean> {
    return this.service.remove(id);
  }
}
