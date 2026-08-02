import { UseGuards } from '@nestjs/common';
import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/required-permissions.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import {
  AdjustmentInput,
  CreateBatchInput,
  CreateCategoryInput,
  CreateItemInput,
  InventoryFilterInput,
  LocationInput,
  MovementFilterInput,
  ReverseMovementInput,
  StockMovementInput,
  UpdateCategoryInput,
  UpdateItemInput,
} from './dto/inventory.input';
import {
  BatchPayload,
  CategoryPayload,
  InventorySummaryPayload,
  ItemPagePayload,
  ItemPayload,
  LocationPayload,
  MovementPagePayload,
  MovementPayload,
} from './dto/inventory.payload';
import { InventoryService } from './inventory.service';
import { requireClinicId } from '../shared/utils/clinic-context.util';

const INVENTORY_READ = 'inventory.read';
const COST_READ = 'inventory.cost.read';
const ALERT_READ = 'inventory.alert.read';

@Resolver()
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class InventoryResolver {
  constructor(private readonly s: InventoryService) {}

  @Query(() => [CategoryPayload])
  @RequirePermissions(INVENTORY_READ)
  inventoryCategories(@CurrentUser() u: JwtPayload) {
    return this.s.listCategories(requireClinicId(u));
  }

  @Mutation(() => CategoryPayload)
  @RequirePermissions('inventory.category.create')
  createInventoryCategory(
    @CurrentUser() u: JwtPayload,
    @Args('input') i: CreateCategoryInput,
  ) {
    return this.s.createCategory(i, requireClinicId(u));
  }

  @Mutation(() => CategoryPayload)
  @RequirePermissions('inventory.category.update')
  updateInventoryCategory(
    @CurrentUser() u: JwtPayload,
    @Args('id') id: string,
    @Args('input') i: UpdateCategoryInput,
  ) {
    return this.s.updateCategory(id, i, requireClinicId(u));
  }

  @Mutation(() => CategoryPayload)
  @RequirePermissions('inventory.category.deactivate')
  deactivateInventoryCategory(
    @CurrentUser() u: JwtPayload,
    @Args('id') id: string,
  ) {
    return this.s.deactivateCategory(id, requireClinicId(u));
  }

  @Query(() => ItemPagePayload)
  @RequirePermissions(INVENTORY_READ)
  inventoryItems(
    @CurrentUser() user: JwtPayload,
    @Args('filter', { nullable: true }) f?: InventoryFilterInput,
    @Args('skip', { type: () => Int, nullable: true }) s?: number,
    @Args('take', { type: () => Int, nullable: true }) t?: number,
  ) {
    return this.s.listItems(requireClinicId(user), f, s, t).then((page) => ({
      ...page,
      items: page.items.map((item) => this.redactItemCost(item, user)),
    }));
  }

  @Query(() => ItemPayload)
  @RequirePermissions(INVENTORY_READ)
  inventoryItemById(@Args('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.s
      .findItemById(id, requireClinicId(user))
      .then((item) => this.redactItemCost(item, user));
  }

  @Mutation(() => ItemPayload)
  @RequirePermissions('inventory.item.create')
  createInventoryItem(
    @Args('input') i: CreateItemInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s
      .createItem(i, u.sub, requireClinicId(u))
      .then((item) => this.redactItemCost(item, u));
  }

  @Mutation(() => ItemPayload)
  @RequirePermissions('inventory.item.update')
  updateInventoryItem(
    @Args('id') id: string,
    @Args('input') i: UpdateItemInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s
      .updateItem(id, i, u.sub, requireClinicId(u))
      .then((item) => this.redactItemCost(item, u));
  }

  @Mutation(() => ItemPayload)
  @RequirePermissions('inventory.item.deactivate')
  deactivateInventoryItem(
    @Args('id') id: string,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s
      .deactivateItem(id, u.sub, requireClinicId(u))
      .then((item) => this.redactItemCost(item, u));
  }

  @Mutation(() => ItemPayload)
  @RequirePermissions('inventory.item.reactivate')
  reactivateInventoryItem(
    @Args('id') id: string,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s
      .reactivateItem(id, u.sub, requireClinicId(u))
      .then((item) => this.redactItemCost(item, u));
  }

  @Mutation(() => MovementPayload)
  @RequirePermissions('inventory.movement.create')
  registerInitialStock(
    @Args('input') i: StockMovementInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s
      .registerInitialStock(i, u.sub, requireClinicId(u))
      .then((movement) => this.redactMovementCost(movement, u));
  }

  @Mutation(() => MovementPayload)
  @RequirePermissions('inventory.movement.create')
  registerStockEntry(
    @Args('input') i: StockMovementInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s
      .registerStockIn(i, u.sub, requireClinicId(u))
      .then((movement) => this.redactMovementCost(movement, u));
  }

  @Mutation(() => MovementPayload)
  @RequirePermissions('inventory.movement.create')
  registerConsumption(
    @Args('input') i: StockMovementInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s
      .registerConsumption(i, u.sub, requireClinicId(u))
      .then((movement) => this.redactMovementCost(movement, u));
  }

  @Mutation(() => MovementPayload)
  @RequirePermissions('inventory.movement.adjust')
  registerAdjustment(
    @Args('input') i: AdjustmentInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s
      .registerAdjustment(i, u.sub, requireClinicId(u))
      .then((movement) => this.redactMovementCost(movement, u));
  }

  @Mutation(() => MovementPayload)
  @RequirePermissions('inventory.movement.create')
  registerExpiredStock(
    @Args('input') i: StockMovementInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s
      .registerExpired(i, u.sub, requireClinicId(u))
      .then((movement) => this.redactMovementCost(movement, u));
  }

  @Mutation(() => MovementPayload)
  @RequirePermissions('inventory.movement.reverse')
  reverseInventoryMovement(
    @Args('input') i: ReverseMovementInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s
      .reverseMovement(i, u.sub, requireClinicId(u))
      .then((movement) => this.redactMovementCost(movement, u));
  }

  @Query(() => MovementPagePayload)
  @RequirePermissions(INVENTORY_READ)
  inventoryMovements(
    @CurrentUser() user: JwtPayload,
    @Args('filter', { nullable: true }) f?: MovementFilterInput,
    @Args('skip', { type: () => Int, nullable: true }) s?: number,
    @Args('take', { type: () => Int, nullable: true }) t?: number,
  ) {
    return this.s
      .listMovements(requireClinicId(user), f, s, t)
      .then((page) => ({
      ...page,
      items: page.items.map((movement) =>
        this.redactMovementCost(movement, user),
      ),
    }));
  }

  @Mutation(() => BatchPayload)
  @RequirePermissions('inventory.batch.create')
  createInventoryBatch(
    @Args('input') i: CreateBatchInput,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.s
      .createBatch(i, requireClinicId(user))
      .then((batch) => this.redactBatchCost(batch, user));
  }

  @Query(() => [BatchPayload])
  @RequirePermissions(INVENTORY_READ)
  inventoryBatches(
    @Args('itemId') itemId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.s
      .listBatches(itemId, requireClinicId(user))
      .then((batches) =>
        batches.map((batch) => this.redactBatchCost(batch, user)),
      );
  }

  @Mutation(() => LocationPayload)
  @RequirePermissions('inventory.location.create')
  createInventoryLocation(
    @CurrentUser() u: JwtPayload,
    @Args('input') i: LocationInput,
  ) {
    return this.s.createLocation(i, requireClinicId(u));
  }

  @Query(() => [LocationPayload])
  @RequirePermissions(INVENTORY_READ)
  inventoryLocations(@CurrentUser() u: JwtPayload) {
    return this.s.listLocations(requireClinicId(u));
  }

  @Query(() => InventorySummaryPayload)
  @RequirePermissions(INVENTORY_READ)
  inventorySummary(@CurrentUser() user: JwtPayload) {
    return this.s.getSummary(requireClinicId(user)).then((summary) => {
      if (this.canReadCosts(user)) return summary;
      return { ...summary, estimatedValue: undefined };
    });
  }

  @Query(() => [ItemPayload])
  @RequirePermissions(ALERT_READ)
  lowStockItems(@CurrentUser() user: JwtPayload) {
    return this.s
      .getLowStockItems(requireClinicId(user))
      .then((items) => items.map((item) => this.redactItemCost(item, user)));
  }

  @Query(() => [BatchPayload])
  @RequirePermissions(ALERT_READ)
  expiringBatches(@CurrentUser() user: JwtPayload) {
    return this.s
      .getExpiringBatches(requireClinicId(user))
      .then((batches) =>
        batches.map((batch) => this.redactBatchCost(batch, user)),
      );
  }

  private canReadCosts(user?: JwtPayload): boolean {
    return Boolean(user?.permissions.includes(COST_READ));
  }

  private redactItemCost<T extends { unitCost?: unknown }>(
    item: T,
    user?: JwtPayload,
  ): T {
    if (this.canReadCosts(user)) return item;
    return { ...item, unitCost: undefined };
  }

  private redactMovementCost<T extends { unitCost?: unknown } | null>(
    movement: T,
    user?: JwtPayload,
  ): T {
    if (!movement) return movement;
    if (this.canReadCosts(user)) return movement;
    return { ...movement, unitCost: undefined };
  }

  private redactBatchCost<T extends { unitCost?: unknown }>(
    batch: T,
    user?: JwtPayload,
  ): T {
    if (this.canReadCosts(user)) return batch;
    return { ...batch, unitCost: undefined };
  }
}
