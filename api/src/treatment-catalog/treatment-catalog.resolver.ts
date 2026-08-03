import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { TreatmentCatalogService } from './treatment-catalog.service';
import {
  CreateTreatmentInput,
  UpdateTreatmentInput,
} from './dto/treatment.input';
import { TreatmentPayload } from './dto/treatment.payload';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/required-permissions.decorator';

@Resolver()
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class TreatmentCatalogResolver {
  constructor(private readonly service: TreatmentCatalogService) {}

  @Query(() => [TreatmentPayload])
  @RequirePermissions('treatment.read')
  treatments(
    @Args('search', { nullable: true, type: () => String }) search?: string,
  ): Promise<TreatmentPayload[]> {
    return this.service.findAll(search);
  }

  @Query(() => TreatmentPayload)
  @RequirePermissions('treatment.read')
  treatmentById(@Args('id') id: string): Promise<TreatmentPayload> {
    return this.service.findOne(id);
  }

  @Mutation(() => TreatmentPayload)
  @RequirePermissions('treatment.create')
  createTreatment(
    @Args('input') input: CreateTreatmentInput,
  ): Promise<TreatmentPayload> {
    return this.service.create(input);
  }

  @Mutation(() => TreatmentPayload)
  @RequirePermissions('treatment.update')
  updateTreatment(
    @Args('id') id: string,
    @Args('input') input: UpdateTreatmentInput,
  ): Promise<TreatmentPayload> {
    return this.service.update(id, input);
  }

  @Mutation(() => TreatmentPayload)
  @RequirePermissions('treatment.deactivate')
  deactivateTreatment(@Args('id') id: string): Promise<TreatmentPayload> {
    return this.service.deactivate(id);
  }

  @Mutation(() => TreatmentPayload)
  @RequirePermissions('treatment.reactivate')
  reactivateTreatment(@Args('id') id: string): Promise<TreatmentPayload> {
    return this.service.reactivate(id);
  }
}
