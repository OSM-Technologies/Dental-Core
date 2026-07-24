import { Field, InputType, Int, Float } from '@nestjs/graphql';

@InputType() export class CreateCategoryInput { @Field() name: string; @Field({ nullable: true }) description?: string; }
@InputType() export class UpdateCategoryInput { @Field({ nullable: true }) name?: string; @Field({ nullable: true }) description?: string; }

@InputType() export class CreateItemInput {
  @Field() code: string; @Field() name: string; @Field({ nullable: true }) description?: string;
  @Field() categoryId: string; @Field({ nullable: true }) unitOfMeasure?: string;
  @Field({ nullable: true }) itemType?: string; @Field({ nullable: true }) minimumStock?: number;
  @Field({ nullable: true }) unitCost?: number; @Field({ nullable: true }) requiresBatchTracking?: boolean;
  @Field({ nullable: true }) requiresExpirationTracking?: boolean; @Field({ nullable: true }) locationId?: string;
}
@InputType() export class UpdateItemInput {
  @Field({ nullable: true }) name?: string; @Field({ nullable: true }) description?: string;
  @Field({ nullable: true }) categoryId?: string; @Field({ nullable: true }) unitOfMeasure?: string;
  @Field({ nullable: true }) itemType?: string; @Field({ nullable: true }) minimumStock?: number;
  @Field({ nullable: true }) unitCost?: number; @Field({ nullable: true }) requiresBatchTracking?: boolean;
  @Field({ nullable: true }) requiresExpirationTracking?: boolean; @Field({ nullable: true }) code?: string;
  @Field({ nullable: true }) locationId?: string;
}

@InputType() export class InventoryFilterInput {
  @Field({ nullable: true }) search?: string; @Field({ nullable: true }) categoryId?: string;
  @Field({ nullable: true }) itemType?: string; @Field({ nullable: true }) lowStock?: boolean;
  @Field({ nullable: true }) locationId?: string;
}

@InputType() export class StockMovementInput {
  @Field() inventoryItemId: string; @Field() quantity: number;
  @Field({ nullable: true }) locationId?: string; @Field({ nullable: true }) batchId?: string;
  @Field({ nullable: true }) unitCost?: number; @Field({ nullable: true }) reason?: string;
  @Field({ nullable: true }) appointmentId?: string; @Field({ nullable: true }) treatmentPlanId?: string;
  @Field({ nullable: true }) treatmentPlanItemId?: string; @Field({ nullable: true }) referenceType?: string;
  @Field({ nullable: true }) referenceId?: string;
}

@InputType() export class AdjustmentInput {
  @Field() inventoryItemId: string; @Field() quantity: number;
  @Field() reason: string; @Field({ nullable: true }) locationId?: string;
}

@InputType() export class ReverseMovementInput { @Field() movementId: string; @Field() reason: string; }

@InputType() export class CreateBatchInput {
  @Field() inventoryItemId: string; @Field() batchNumber: string;
  @Field() quantity: number; @Field({ nullable: true }) expirationDate?: Date;
  @Field({ nullable: true }) unitCost?: number; @Field({ nullable: true }) locationId?: string;
}

@InputType() export class MovementFilterInput {
  @Field({ nullable: true }) inventoryItemId?: string; @Field({ nullable: true }) movementType?: string;
  @Field({ nullable: true }) startDate?: Date; @Field({ nullable: true }) endDate?: Date;
  @Field({ nullable: true }) performedById?: string; @Field({ nullable: true }) locationId?: string;
}

@InputType() export class LocationInput { @Field() clinicId: string; @Field() name: string; @Field({ nullable: true }) description?: string; }
@InputType() export class UpdateLocationInput { @Field({ nullable: true }) name?: string; @Field({ nullable: true }) description?: string; }
