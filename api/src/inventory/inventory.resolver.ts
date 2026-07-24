import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { CreateCategoryInput, UpdateCategoryInput, CreateItemInput, UpdateItemInput, InventoryFilterInput, StockMovementInput, AdjustmentInput, ReverseMovementInput, CreateBatchInput, MovementFilterInput, LocationInput, UpdateLocationInput } from './dto/inventory.input';
import { CategoryPayload, ItemPayload, ItemPagePayload, MovementPayload, MovementPagePayload, BatchPayload, InventorySummaryPayload, LocationPayload } from './dto/inventory.payload';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/required-permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';

const R = 'inventory.read'; const W = 'inventory.write';

@Resolver() @UseGuards(JwtAuthGuard, PermissionsGuard)
export class InventoryResolver {
  constructor(private readonly s: InventoryService) {}

  @Query(() => [CategoryPayload]) @RequirePermissions(R) inventoryCategories() { return this.s.listCategories(); }
  @Mutation(() => CategoryPayload) @RequirePermissions(W) createInventoryCategory(@Args('input') i: CreateCategoryInput) { return this.s.createCategory(i); }
  @Mutation(() => CategoryPayload) @RequirePermissions(W) updateInventoryCategory(@Args('id') id: string, @Args('input') i: UpdateCategoryInput) { return this.s.updateCategory(id, i); }
  @Mutation(() => CategoryPayload) @RequirePermissions(W) deactivateInventoryCategory(@Args('id') id: string) { return this.s.deactivateCategory(id); }

  @Query(() => ItemPagePayload) @RequirePermissions(R) inventoryItems(@Args('filter', { nullable: true }) f?: InventoryFilterInput, @Args('skip', { type: () => Int, nullable: true }) s?: number, @Args('take', { type: () => Int, nullable: true }) t?: number) { return this.s.listItems(f, s, t); }
  @Query(() => ItemPayload) @RequirePermissions(R) inventoryItemById(@Args('id') id: string) { return this.s.findItemById(id); }
  @Mutation(() => ItemPayload) @RequirePermissions(W) createInventoryItem(@Args('input') i: CreateItemInput, @CurrentUser() u: JwtPayload) { return this.s.createItem(i, u.sub); }
  @Mutation(() => ItemPayload) @RequirePermissions(W) updateInventoryItem(@Args('id') id: string, @Args('input') i: UpdateItemInput, @CurrentUser() u: JwtPayload) { return this.s.updateItem(id, i, u.sub); }
  @Mutation(() => ItemPayload) @RequirePermissions(W) deactivateInventoryItem(@Args('id') id: string, @CurrentUser() u: JwtPayload) { return this.s.deactivateItem(id, u.sub); }
  @Mutation(() => ItemPayload) @RequirePermissions(W) reactivateInventoryItem(@Args('id') id: string, @CurrentUser() u: JwtPayload) { return this.s.reactivateItem(id, u.sub); }

  @Mutation(() => MovementPayload) @RequirePermissions(W) registerInitialStock(@Args('input') i: StockMovementInput, @CurrentUser() u: JwtPayload) { return this.s.registerInitialStock(i, u.sub); }
  @Mutation(() => MovementPayload) @RequirePermissions(W) registerStockEntry(@Args('input') i: StockMovementInput, @CurrentUser() u: JwtPayload) { return this.s.registerStockIn(i, u.sub); }
  @Mutation(() => MovementPayload) @RequirePermissions(W) registerConsumption(@Args('input') i: StockMovementInput, @CurrentUser() u: JwtPayload) { return this.s.registerConsumption(i, u.sub); }
  @Mutation(() => MovementPayload) @RequirePermissions(W) registerAdjustment(@Args('input') i: AdjustmentInput, @CurrentUser() u: JwtPayload) { return this.s.registerAdjustment(i, u.sub); }
  @Mutation(() => MovementPayload) @RequirePermissions(W) registerExpiredStock(@Args('input') i: StockMovementInput, @CurrentUser() u: JwtPayload) { return this.s.registerExpired(i, u.sub); }
  @Mutation(() => MovementPayload) @RequirePermissions(W) reverseInventoryMovement(@Args('input') i: ReverseMovementInput, @CurrentUser() u: JwtPayload) { return this.s.reverseMovement(i, u.sub); }

  @Query(() => MovementPagePayload) @RequirePermissions(R) inventoryMovements(@Args('filter', { nullable: true }) f?: MovementFilterInput, @Args('skip', { type: () => Int, nullable: true }) s?: number, @Args('take', { type: () => Int, nullable: true }) t?: number) { return this.s.listMovements(f, s, t); }

  @Mutation(() => BatchPayload) @RequirePermissions(W) createInventoryBatch(@Args('input') i: CreateBatchInput) { return this.s.createBatch(i); }
  @Query(() => [BatchPayload]) @RequirePermissions(R) inventoryBatches(@Args('itemId') itemId: string) { return this.s.listBatches(itemId); }

  @Mutation(() => LocationPayload) @RequirePermissions(W) createInventoryLocation(@Args('input') i: LocationInput) { return this.s.createLocation(i); }
  @Query(() => [LocationPayload]) @RequirePermissions(R) inventoryLocations(@Args('clinicId', { nullable: true }) clinicId?: string) { return this.s.listLocations(clinicId); }

  @Query(() => InventorySummaryPayload) @RequirePermissions(R) inventorySummary() { return this.s.getSummary(); }
  @Query(() => [ItemPayload]) @RequirePermissions(R) lowStockItems() { return this.s.getLowStockItems(); }
  @Query(() => [BatchPayload]) @RequirePermissions(R) expiringBatches() { return this.s.getExpiringBatches(); }
}
