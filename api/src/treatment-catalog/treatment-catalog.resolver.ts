import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { TreatmentCatalogService } from './treatment-catalog.service';
import {
  CreateTreatmentInput,
  UpdateTreatmentInput,
} from './dto/treatment.input';
import {
  TreatmentOptionPayload,
  TreatmentPayload,
} from './dto/treatment.payload';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import {
  RequireAnyPermission,
  RequirePermissions,
} from '../auth/decorators/required-permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';
import { requireClinicId } from '../shared/utils/clinic-context.util';

@Resolver()
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class TreatmentCatalogResolver {
  constructor(private readonly service: TreatmentCatalogService) {}

  @Query(() => [TreatmentPayload])
  @RequirePermissions('treatment.read')
  treatments(
    @CurrentUser() user: JwtPayload,
    @Args('search', { nullable: true, type: () => String }) search?: string,
  ): Promise<TreatmentPayload[]> {
    return this.service.findAll(requireClinicId(user), search);
  }

  @Query(() => [TreatmentOptionPayload])
  @RequireAnyPermission(
    'treatment.read',
    'appointment.create',
    'appointment.update',
    'treatment_plan_item.create',
    'laboratory_order.create',
    'laboratory_order.update',
  )
  treatmentOptions(
    @CurrentUser() user: JwtPayload,
    @Args('search', { nullable: true, type: () => String }) search?: string,
  ): Promise<TreatmentOptionPayload[]> {
    return this.service.findOptions(requireClinicId(user), search);
  }

  @Query(() => TreatmentPayload)
  @RequirePermissions('treatment.read')
  treatmentById(
    @Args('id') id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<TreatmentPayload> {
    return this.service.findOne(id, requireClinicId(user));
  }

  @Mutation(() => TreatmentPayload)
  @RequirePermissions('treatment.create')
  createTreatment(
    @Args('input') input: CreateTreatmentInput,
    @CurrentUser() user: JwtPayload,
  ): Promise<TreatmentPayload> {
    return this.service.create(input, requireClinicId(user));
  }

  @Mutation(() => TreatmentPayload)
  @RequirePermissions('treatment.update')
  updateTreatment(
    @Args('id') id: string,
    @Args('input') input: UpdateTreatmentInput,
    @CurrentUser() user: JwtPayload,
  ): Promise<TreatmentPayload> {
    return this.service.update(id, input, requireClinicId(user));
  }

  @Mutation(() => TreatmentPayload)
  @RequirePermissions('treatment.deactivate')
  deactivateTreatment(
    @Args('id') id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<TreatmentPayload> {
    return this.service.deactivate(id, requireClinicId(user));
  }

  @Mutation(() => TreatmentPayload)
  @RequirePermissions('treatment.reactivate')
  reactivateTreatment(
    @Args('id') id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<TreatmentPayload> {
    return this.service.reactivate(id, requireClinicId(user));
  }
}
