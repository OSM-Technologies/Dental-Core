import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { TreatmentPlansService } from './treatment-plans.service';
import {
  CreateTreatmentPlanInput,
  UpdateTreatmentPlanInput,
  AddTreatmentPlanItemInput,
  UpdateTreatmentPlanItemInput,
  CancelTreatmentPlanInput,
  TreatmentPlanFilterInput,
  CompleteSessionInput,
} from './dto/treatment-plan.input';
import {
  TreatmentPlanPayload,
  TreatmentPlanPagePayload,
} from './dto/treatment-plan.payload';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/required-permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';

const R = 'treatment_plan.read';
const W = 'treatment_plan.write';
const A = 'treatment_plan.approve';

@Resolver()
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class TreatmentPlansResolver {
  constructor(private readonly s: TreatmentPlansService) {}

  @Query(() => TreatmentPlanPagePayload)
  @RequirePermissions(R)
  treatmentPlansByPatient(
    @Args('patientId') patientId: string,
    @Args('filter', { nullable: true }) filter?: TreatmentPlanFilterInput,
    @Args('skip', { type: () => Int, nullable: true }) skip?: number,
    @Args('take', { type: () => Int, nullable: true }) take?: number,
  ) {
    return this.s.findByPatient(patientId, filter, skip, take);
  }

  @Query(() => TreatmentPlanPayload)
  @RequirePermissions(R)
  treatmentPlanById(@Args('id') id: string) {
    return this.s.findById(id);
  }

  @Mutation(() => TreatmentPlanPayload)
  @RequirePermissions(W)
  createTreatmentPlan(
    @Args('input') i: CreateTreatmentPlanInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.create(i, u.sub);
  }

  @Mutation(() => TreatmentPlanPayload)
  @RequirePermissions(W)
  updateTreatmentPlan(
    @Args('id') id: string,
    @Args('input') i: UpdateTreatmentPlanInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.update(id, i, u.sub);
  }

  @Mutation(() => TreatmentPlanPayload)
  @RequirePermissions(W)
  addTreatmentPlanItem(
    @Args('input') i: AddTreatmentPlanItemInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.addItem(i, u.sub);
  }

  @Mutation(() => TreatmentPlanPayload)
  @RequirePermissions(W)
  updateTreatmentPlanItem(
    @Args('id') id: string,
    @Args('input') i: UpdateTreatmentPlanItemInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.updateItem(id, i, u.sub);
  }

  @Mutation(() => TreatmentPlanPayload)
  @RequirePermissions(A)
  archiveTreatmentPlanItem(
    @Args('id') id: string,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.archiveItem(id, u.sub);
  }

  @Mutation(() => TreatmentPlanPayload)
  @RequirePermissions(A)
  approveTreatmentPlan(@Args('id') id: string, @CurrentUser() u: JwtPayload) {
    return this.s.approve(id, u.sub);
  }

  @Mutation(() => TreatmentPlanPayload)
  @RequirePermissions(W)
  startTreatmentPlan(@Args('id') id: string, @CurrentUser() u: JwtPayload) {
    return this.s.start(id, u.sub);
  }

  @Mutation(() => TreatmentPlanPayload)
  @RequirePermissions(W)
  completeTreatmentPlan(@Args('id') id: string, @CurrentUser() u: JwtPayload) {
    return this.s.complete(id, u.sub);
  }

  @Mutation(() => TreatmentPlanPayload)
  @RequirePermissions(A)
  cancelTreatmentPlan(
    @Args('id') id: string,
    @Args('input') i: CancelTreatmentPlanInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.cancel(id, i, u.sub);
  }

  @Mutation(() => TreatmentPlanPayload)
  @RequirePermissions(W)
  createTreatmentPlanSessions(
    @Args('planId') planId: string,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.createSessions(planId, u.sub);
  }

  @Mutation(() => TreatmentPlanPayload)
  @RequirePermissions(W)
  completeTreatmentPlanSession(
    @Args('input') i: CompleteSessionInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.completeSession(i, u.sub);
  }
}
