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
  CreateTreatmentPlanPaymentInput,
} from './dto/treatment-plan.input';
import {
  TreatmentPlanPayload,
  TreatmentPlanPagePayload,
  TreatmentPlanPaymentPayload,
} from './dto/treatment-plan.payload';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/required-permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';
import { requireClinicId } from '../shared/utils/clinic-context.util';

const PLAN_READ = 'treatment_plan.read';
const PLAN_CREATE = 'treatment_plan.create';
const PLAN_UPDATE = 'treatment_plan.update';
const PLAN_APPROVE = 'treatment_plan.approve';
const PLAN_START = 'treatment_plan.start';
const PLAN_COMPLETE = 'treatment_plan.complete';
const PLAN_CANCEL = 'treatment_plan.cancel';
const PLAN_FINANCIAL_READ = 'treatment_plan.financial.read';
const PLAN_PAYMENT_CREATE = 'treatment_plan.payment.create';
const ITEM_CREATE = 'treatment_plan_item.create';
const ITEM_UPDATE = 'treatment_plan_item.update';
const ITEM_ARCHIVE = 'treatment_plan_item.archive';
const SESSION_CREATE = 'treatment_plan_session.create';
const SESSION_COMPLETE = 'treatment_plan_session.complete';

@Resolver()
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class TreatmentPlansResolver {
  constructor(private readonly s: TreatmentPlansService) {}

  @Query(() => TreatmentPlanPagePayload)
  @RequirePermissions(PLAN_READ)
  treatmentPlansByPatient(
    @Args('patientId') patientId: string,
    @Args('filter', { nullable: true }) filter?: TreatmentPlanFilterInput,
    @Args('skip', { type: () => Int, nullable: true }) skip?: number,
    @Args('take', { type: () => Int, nullable: true }) take?: number,
    @CurrentUser() u?: JwtPayload,
  ) {
    return this.s
      .findByPatient(requireClinicId(u), patientId, filter, skip, take)
      .then((page) => this.redactFinancialPage(page, u));
  }

  @Query(() => TreatmentPlanPayload)
  @RequirePermissions(PLAN_READ)
  treatmentPlanById(@Args('id') id: string, @CurrentUser() u: JwtPayload) {
    return this.s
      .findById(id, requireClinicId(u))
      .then((plan) => this.redactFinancialPlan(plan, u));
  }

  @Query(() => [TreatmentPlanPaymentPayload])
  @RequirePermissions(PLAN_FINANCIAL_READ)
  treatmentPlanPayments(
    @Args('treatmentPlanId') treatmentPlanId: string,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.listPayments(treatmentPlanId, requireClinicId(u));
  }

  @Mutation(() => TreatmentPlanPaymentPayload)
  @RequirePermissions(PLAN_PAYMENT_CREATE)
  createTreatmentPlanPayment(
    @Args('input') input: CreateTreatmentPlanPaymentInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.createPayment(input, u.sub, requireClinicId(u));
  }

  @Mutation(() => TreatmentPlanPayload)
  @RequirePermissions(PLAN_CREATE)
  createTreatmentPlan(
    @Args('input') i: CreateTreatmentPlanInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s
      .create(i, u.sub, requireClinicId(u))
      .then((plan) => this.redactFinancialPlan(plan, u));
  }

  @Mutation(() => TreatmentPlanPayload)
  @RequirePermissions(PLAN_UPDATE)
  updateTreatmentPlan(
    @Args('id') id: string,
    @Args('input') i: UpdateTreatmentPlanInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s
      .update(id, i, u.sub, requireClinicId(u))
      .then((plan) => this.redactFinancialPlan(plan, u));
  }

  @Mutation(() => TreatmentPlanPayload)
  @RequirePermissions(ITEM_CREATE)
  addTreatmentPlanItem(
    @Args('input') i: AddTreatmentPlanItemInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s
      .addItem(
        i,
        u.sub,
        requireClinicId(u),
        u.permissions.includes(PLAN_FINANCIAL_READ),
      )
      .then((plan) => this.redactFinancialPlan(plan, u));
  }

  @Mutation(() => TreatmentPlanPayload)
  @RequirePermissions(ITEM_UPDATE)
  updateTreatmentPlanItem(
    @Args('id') id: string,
    @Args('input') i: UpdateTreatmentPlanItemInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s
      .updateItem(
        id,
        i,
        u.sub,
        requireClinicId(u),
        u.permissions.includes(PLAN_FINANCIAL_READ),
      )
      .then((plan) => this.redactFinancialPlan(plan, u));
  }

  @Mutation(() => TreatmentPlanPayload)
  @RequirePermissions(ITEM_ARCHIVE)
  archiveTreatmentPlanItem(
    @Args('id') id: string,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s
      .archiveItem(id, u.sub, requireClinicId(u))
      .then((plan) => this.redactFinancialPlan(plan, u));
  }

  @Mutation(() => TreatmentPlanPayload)
  @RequirePermissions(PLAN_APPROVE)
  approveTreatmentPlan(@Args('id') id: string, @CurrentUser() u: JwtPayload) {
    return this.s
      .approve(id, u.sub, requireClinicId(u))
      .then((plan) => this.redactFinancialPlan(plan, u));
  }

  @Mutation(() => TreatmentPlanPayload)
  @RequirePermissions(PLAN_START)
  startTreatmentPlan(@Args('id') id: string, @CurrentUser() u: JwtPayload) {
    return this.s
      .start(id, u.sub, requireClinicId(u))
      .then((plan) => this.redactFinancialPlan(plan, u));
  }

  @Mutation(() => TreatmentPlanPayload)
  @RequirePermissions(PLAN_COMPLETE)
  completeTreatmentPlan(@Args('id') id: string, @CurrentUser() u: JwtPayload) {
    return this.s
      .complete(id, u.sub, requireClinicId(u))
      .then((plan) => this.redactFinancialPlan(plan, u));
  }

  @Mutation(() => TreatmentPlanPayload)
  @RequirePermissions(PLAN_CANCEL)
  cancelTreatmentPlan(
    @Args('id') id: string,
    @Args('input') i: CancelTreatmentPlanInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s
      .cancel(id, i, u.sub, requireClinicId(u))
      .then((plan) => this.redactFinancialPlan(plan, u));
  }

  @Mutation(() => TreatmentPlanPayload)
  @RequirePermissions(SESSION_CREATE)
  createTreatmentPlanSessions(
    @Args('planId') planId: string,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s
      .createSessions(planId, u.sub, requireClinicId(u))
      .then((plan) => this.redactFinancialPlan(plan, u));
  }

  @Mutation(() => TreatmentPlanPayload)
  @RequirePermissions(SESSION_COMPLETE)
  completeTreatmentPlanSession(
    @Args('input') i: CompleteSessionInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s
      .completeSession(i, u.sub, requireClinicId(u))
      .then((plan) => this.redactFinancialPlan(plan, u));
  }

  private redactFinancialPage(
    page: TreatmentPlanPagePayload,
    user?: JwtPayload,
  ): TreatmentPlanPagePayload {
    return {
      ...page,
      items: page.items.map((plan) => this.redactFinancialPlan(plan, user)),
    };
  }

  private redactFinancialPlan(
    plan: TreatmentPlanPayload,
    user?: JwtPayload,
  ): TreatmentPlanPayload {
    if (user?.permissions.includes(PLAN_FINANCIAL_READ)) return plan;
    return {
      ...plan,
      discountAmount: 0,
      estimatedTotal: 0,
      finalTotal: 0,
      paidAmount: 0,
      balance: 0,
      items: (plan.items ?? []).map((item) => ({
        ...item,
        unitPrice: 0,
        subtotal: 0,
        treatmentSnapshot: {},
      })),
    };
  }
}
