import { Field, ObjectType, registerEnumType, ID, Int, Float } from '@nestjs/graphql';

export enum InventoryMovementTypeGQL { INITIAL_STOCK='INITIAL_STOCK', STOCK_IN='STOCK_IN', CONSUMPTION='CONSUMPTION', ADJUSTMENT_IN='ADJUSTMENT_IN', ADJUSTMENT_OUT='ADJUSTMENT_OUT', RETURN='RETURN', EXPIRED='EXPIRED', DAMAGED='DAMAGED', LOST='LOST' }
export enum InventoryItemTypeGQL { CONSUMABLE='CONSUMABLE', MEDICATION='MEDICATION', MATERIAL='MATERIAL', DISPOSABLE_INSTRUMENT='DISPOSABLE_INSTRUMENT', OTHER='OTHER' }
registerEnumType(InventoryMovementTypeGQL, { name: 'InventoryMovementType' });
registerEnumType(InventoryItemTypeGQL, { name: 'InventoryItemType' });

@ObjectType() export class CategoryPayload { @Field(() => ID) id: string; @Field() name: string; @Field({ nullable: true }) description?: string; @Field() isActive: boolean; @Field() createdAt: Date; }
@ObjectType() export class LocationPayload { @Field(() => ID) id: string; @Field() clinicId: string; @Field() name: string; @Field({ nullable: true }) description?: string; @Field() isActive: boolean; }

@ObjectType() export class ItemPayload {
  @Field(() => ID) id: string; @Field() code: string; @Field() name: string; @Field({ nullable: true }) description?: string;
  @Field() categoryId: string; @Field() unitOfMeasure: string; @Field(() => InventoryItemTypeGQL) itemType: InventoryItemTypeGQL;
  @Field(() => Float) currentStock: number; @Field(() => Float) minimumStock: number;
  @Field(() => Float, { nullable: true }) unitCost?: number;
  @Field() requiresBatchTracking: boolean; @Field() requiresExpirationTracking: boolean;
  @Field({ nullable: true }) locationId?: string; @Field() isActive: boolean;
  @Field() createdById: string; @Field({ nullable: true }) updatedById?: string;
  @Field({ nullable: true }) deactivatedAt?: Date; @Field() createdAt: Date; @Field() updatedAt: Date;
}

@ObjectType() export class ItemPagePayload { @Field(() => [ItemPayload]) items: ItemPayload[]; @Field(() => Int) total: number; @Field(() => Int) skip: number; @Field(() => Int) take: number; }

@ObjectType() export class MovementPayload {
  @Field(() => ID) id: string; @Field() inventoryItemId: string; @Field({ nullable: true }) locationId?: string;
  @Field({ nullable: true }) batchId?: string; @Field(() => InventoryMovementTypeGQL) movementType: InventoryMovementTypeGQL;
  @Field(() => Float) quantity: number; @Field(() => Float, { nullable: true }) unitCost?: number;
  @Field(() => Float) previousStock: number; @Field(() => Float) resultingStock: number;
  @Field({ nullable: true }) reason?: string; @Field({ nullable: true }) referenceType?: string; @Field({ nullable: true }) referenceId?: string;
  @Field({ nullable: true }) appointmentId?: string; @Field({ nullable: true }) treatmentPlanId?: string; @Field({ nullable: true }) treatmentPlanItemId?: string;
  @Field() performedById: string; @Field({ nullable: true }) reversedAt?: Date; @Field({ nullable: true }) reversalReason?: string;
  @Field() createdAt: Date;
}
@ObjectType() export class MovementPagePayload { @Field(() => [MovementPayload]) items: MovementPayload[]; @Field(() => Int) total: number; @Field(() => Int) skip: number; @Field(() => Int) take: number; }

@ObjectType() export class BatchPayload {
  @Field(() => ID) id: string; @Field() inventoryItemId: string; @Field({ nullable: true }) locationId?: string;
  @Field() batchNumber: string; @Field({ nullable: true }) expirationDate?: Date; @Field() receivedAt: Date;
  @Field(() => Float) initialQuantity: number; @Field(() => Float) currentQuantity: number;
  @Field(() => Float, { nullable: true }) unitCost?: number; @Field() isActive: boolean;
}

@ObjectType() export class InventorySummaryPayload {
  @Field(() => Int) totalItems: number; @Field(() => Int) lowStockCount: number;
  @Field(() => Int) outOfStockCount: number; @Field(() => Int) expiringSoonCount: number;
  @Field(() => Int) expiredCount: number; @Field(() => Float, { nullable: true }) estimatedValue?: number;
}
