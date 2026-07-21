import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { TreatmentCatalogService } from './treatment-catalog.service';
import {
  CreateTreatmentInput,
  UpdateTreatmentInput,
} from './dto/treatment.input';
import { TreatmentPayload } from './dto/treatment.payload';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Resolver()
@UseGuards(JwtAuthGuard)
export class TreatmentCatalogResolver {
  constructor(private readonly service: TreatmentCatalogService) {}

  @Query(() => [TreatmentPayload])
  treatments(
    @Args('search', { nullable: true, type: () => String }) search?: string,
  ): Promise<TreatmentPayload[]> {
    return this.service.findAll(search);
  }

  @Query(() => TreatmentPayload)
  treatmentById(@Args('id') id: string): Promise<TreatmentPayload> {
    return this.service.findOne(id);
  }

  @Mutation(() => TreatmentPayload)
  createTreatment(
    @Args('input') input: CreateTreatmentInput,
  ): Promise<TreatmentPayload> {
    return this.service.create(input);
  }

  @Mutation(() => TreatmentPayload)
  updateTreatment(
    @Args('id') id: string,
    @Args('input') input: UpdateTreatmentInput,
  ): Promise<TreatmentPayload> {
    return this.service.update(id, input);
  }

  @Mutation(() => TreatmentPayload)
  deactivateTreatment(@Args('id') id: string): Promise<TreatmentPayload> {
    return this.service.deactivate(id);
  }
}
