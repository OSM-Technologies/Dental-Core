import { UseGuards } from '@nestjs/common';
import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/required-permissions.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import {
  CancelLaboratoryOrderInput,
  CreateLaboratoryInput,
  CreateLaboratoryOrderInput,
  LaboratoryFilterInput,
  LaboratoryOrderFilterInput,
  MarkLaboratoryOrderDeliveredInput,
  MarkLaboratoryOrderSentInput,
  UpdateLaboratoryInput,
  UpdateLaboratoryOrderInput,
} from './dto/laboratory-order.input';
import {
  LaboratoryOrderPagePayload,
  LaboratoryOrderPayload,
  LaboratoryOrderSummaryPayload,
  LaboratoryPagePayload,
  LaboratoryPayload,
} from './dto/laboratory-order.payload';
import { LaboratoryOrdersService } from './laboratory-orders.service';

const LAB_READ = 'laboratory.read';
const LAB_CREATE = 'laboratory.create';
const LAB_UPDATE = 'laboratory.update';
const LAB_DEACTIVATE = 'laboratory.deactivate';
const ORDER_READ = 'laboratory_order.read';
const ORDER_CREATE = 'laboratory_order.create';
const ORDER_UPDATE = 'laboratory_order.update';
const ORDER_REQUEST = 'laboratory_order.request';
const ORDER_SEND = 'laboratory_order.send';
const ORDER_PROGRESS = 'laboratory_order.mark_in_progress';
const ORDER_READY = 'laboratory_order.mark_ready';
const ORDER_DELIVER = 'laboratory_order.deliver';
const ORDER_CANCEL = 'laboratory_order.cancel';
const COST_READ = 'laboratory_order.cost.read';

@Resolver()
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class LaboratoryOrdersResolver {
  constructor(private readonly service: LaboratoryOrdersService) {}

  @Query(() => LaboratoryPagePayload)
  @RequirePermissions(LAB_READ)
  laboratories(
    @Args('filter', { nullable: true }) filter?: LaboratoryFilterInput,
    @Args('skip', { type: () => Int, nullable: true }) skip?: number,
    @Args('take', { type: () => Int, nullable: true }) take?: number,
  ) {
    return this.service.listLaboratories(filter, skip, take);
  }

  @Query(() => LaboratoryPayload)
  @RequirePermissions(LAB_READ)
  laboratoryById(@Args('id') id: string) {
    return this.service.findLaboratoryById(id);
  }

  @Mutation(() => LaboratoryPayload)
  @RequirePermissions(LAB_CREATE)
  createLaboratory(
    @Args('input') input: CreateLaboratoryInput,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.service.createLaboratory(input, user.sub);
  }

  @Mutation(() => LaboratoryPayload)
  @RequirePermissions(LAB_UPDATE)
  updateLaboratory(
    @Args('id') id: string,
    @Args('input') input: UpdateLaboratoryInput,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.service.updateLaboratory(id, input, user.sub);
  }

  @Mutation(() => LaboratoryPayload)
  @RequirePermissions(LAB_DEACTIVATE)
  deactivateLaboratory(
    @Args('id') id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.service.deactivateLaboratory(id, user.sub);
  }

  @Mutation(() => LaboratoryPayload)
  @RequirePermissions(LAB_DEACTIVATE)
  reactivateLaboratory(
    @Args('id') id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.service.reactivateLaboratory(id, user.sub);
  }

  @Query(() => LaboratoryOrderPagePayload)
  @RequirePermissions(ORDER_READ)
  laboratoryOrders(
    @Args('filter', { nullable: true }) filter: LaboratoryOrderFilterInput,
    @Args('skip', { type: () => Int, nullable: true }) skip: number,
    @Args('take', { type: () => Int, nullable: true }) take: number,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.service.listOrders(filter, skip, take, this.canReadCosts(user));
  }

  @Query(() => LaboratoryOrderPagePayload)
  @RequirePermissions(ORDER_READ)
  laboratoryOrdersByPatient(
    @Args('patientId') patientId: string,
    @Args('filter', { nullable: true }) filter: LaboratoryOrderFilterInput,
    @Args('skip', { type: () => Int, nullable: true }) skip: number,
    @Args('take', { type: () => Int, nullable: true }) take: number,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.service.listOrdersByPatient(
      patientId,
      filter,
      skip,
      take,
      this.canReadCosts(user),
    );
  }

  @Query(() => LaboratoryOrderPayload)
  @RequirePermissions(ORDER_READ)
  laboratoryOrderById(@Args('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.service.findOrderById(id, this.canReadCosts(user));
  }

  @Query(() => LaboratoryOrderSummaryPayload)
  @RequirePermissions(ORDER_READ)
  laboratoryOrderSummary() {
    return this.service.getSummary();
  }

  @Mutation(() => LaboratoryOrderPayload)
  @RequirePermissions(ORDER_CREATE)
  createLaboratoryOrder(
    @Args('input') input: CreateLaboratoryOrderInput,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.service.createLaboratoryOrder(
      input,
      user.sub,
      this.canReadCosts(user),
    );
  }

  @Mutation(() => LaboratoryOrderPayload)
  @RequirePermissions(ORDER_UPDATE)
  updateLaboratoryOrder(
    @Args('id') id: string,
    @Args('input') input: UpdateLaboratoryOrderInput,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.service.updateLaboratoryOrder(
      id,
      input,
      user.sub,
      this.canReadCosts(user),
    );
  }

  @Mutation(() => LaboratoryOrderPayload)
  @RequirePermissions(ORDER_REQUEST)
  requestLaboratoryOrder(
    @Args('id') id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.service.requestOrder(id, user.sub, this.canReadCosts(user));
  }

  @Mutation(() => LaboratoryOrderPayload)
  @RequirePermissions(ORDER_SEND)
  markLaboratoryOrderSent(
    @Args('id') id: string,
    @Args('input') input: MarkLaboratoryOrderSentInput,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.service.markSent(id, input, user.sub, this.canReadCosts(user));
  }

  @Mutation(() => LaboratoryOrderPayload)
  @RequirePermissions(ORDER_PROGRESS)
  markLaboratoryOrderInProgress(
    @Args('id') id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.service.markInProgress(id, user.sub, this.canReadCosts(user));
  }

  @Mutation(() => LaboratoryOrderPayload)
  @RequirePermissions(ORDER_READY)
  markLaboratoryOrderReady(
    @Args('id') id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.service.markReady(id, user.sub, this.canReadCosts(user));
  }

  @Mutation(() => LaboratoryOrderPayload)
  @RequirePermissions(ORDER_DELIVER)
  markLaboratoryOrderDelivered(
    @Args('id') id: string,
    @Args('input') input: MarkLaboratoryOrderDeliveredInput,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.service.markDelivered(
      id,
      input,
      user.sub,
      this.canReadCosts(user),
    );
  }

  @Mutation(() => LaboratoryOrderPayload)
  @RequirePermissions(ORDER_CANCEL)
  cancelLaboratoryOrder(
    @Args('id') id: string,
    @Args('input') input: CancelLaboratoryOrderInput,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.service.cancelOrder(
      id,
      input,
      user.sub,
      this.canReadCosts(user),
    );
  }

  private canReadCosts(user: JwtPayload): boolean {
    return (
      user.permissions.includes('*') || user.permissions.includes(COST_READ)
    );
  }
}
