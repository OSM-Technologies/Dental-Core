import { Field, Float, InputType } from '@nestjs/graphql';
import {
  IsBoolean,
  IsDate,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

@InputType()
export class CreateCategoryInput {
  @Field()
  @IsString()
  name: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  description?: string;
}

@InputType()
export class UpdateCategoryInput {
  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  name?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  description?: string;
}

@InputType()
export class CreateItemInput {
  @Field()
  @IsString()
  code: string;

  @Field()
  @IsString()
  name: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  description?: string;

  @Field()
  @IsUUID()
  categoryId: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  unitOfMeasure?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  itemType?: string;

  @Field(() => Float, { nullable: true })
  @IsNumber()
  @Min(0)
  @IsOptional()
  minimumStock?: number;

  @Field(() => Float, { nullable: true })
  @IsNumber()
  @Min(0)
  @IsOptional()
  unitCost?: number;

  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  requiresBatchTracking?: boolean;

  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  requiresExpirationTracking?: boolean;

  @Field({ nullable: true })
  @IsUUID()
  @IsOptional()
  locationId?: string;
}

@InputType()
export class UpdateItemInput {
  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  name?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  description?: string;

  @Field({ nullable: true })
  @IsUUID()
  @IsOptional()
  categoryId?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  unitOfMeasure?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  itemType?: string;

  @Field(() => Float, { nullable: true })
  @IsNumber()
  @Min(0)
  @IsOptional()
  minimumStock?: number;

  @Field(() => Float, { nullable: true })
  @IsNumber()
  @Min(0)
  @IsOptional()
  unitCost?: number;

  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  requiresBatchTracking?: boolean;

  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  requiresExpirationTracking?: boolean;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  code?: string;

  @Field({ nullable: true })
  @IsUUID()
  @IsOptional()
  locationId?: string;
}

@InputType()
export class InventoryFilterInput {
  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  search?: string;

  @Field({ nullable: true })
  @IsUUID()
  @IsOptional()
  categoryId?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  itemType?: string;

  @Field({ nullable: true })
  @IsBoolean()
  @IsOptional()
  lowStock?: boolean;

  @Field({ nullable: true })
  @IsUUID()
  @IsOptional()
  locationId?: string;
}

@InputType()
export class StockMovementInput {
  @Field()
  @IsUUID()
  inventoryItemId: string;

  @Field(() => Float)
  @IsNumber()
  @Min(0.01)
  quantity: number;

  @Field({ nullable: true })
  @IsUUID()
  @IsOptional()
  locationId?: string;

  @Field({ nullable: true })
  @IsUUID()
  @IsOptional()
  batchId?: string;

  @Field(() => Float, { nullable: true })
  @IsNumber()
  @Min(0)
  @IsOptional()
  unitCost?: number;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  reason?: string;

  @Field({ nullable: true })
  @IsUUID()
  @IsOptional()
  appointmentId?: string;

  @Field({ nullable: true })
  @IsUUID()
  @IsOptional()
  treatmentPlanId?: string;

  @Field({ nullable: true })
  @IsUUID()
  @IsOptional()
  treatmentPlanItemId?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  referenceType?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  referenceId?: string;
}

@InputType()
export class AdjustmentInput {
  @Field()
  @IsUUID()
  inventoryItemId: string;

  @Field(() => Float)
  @IsNumber()
  quantity: number;

  @Field()
  @IsString()
  reason: string;

  @Field({ nullable: true })
  @IsUUID()
  @IsOptional()
  locationId?: string;
}

@InputType()
export class ReverseMovementInput {
  @Field()
  @IsUUID()
  movementId: string;

  @Field()
  @IsString()
  reason: string;
}

@InputType()
export class CreateBatchInput {
  @Field()
  @IsUUID()
  inventoryItemId: string;

  @Field()
  @IsString()
  batchNumber: string;

  @Field(() => Float)
  @IsNumber()
  @Min(0.01)
  quantity: number;

  @Field({ nullable: true })
  @IsDate()
  @IsOptional()
  expirationDate?: Date;

  @Field(() => Float, { nullable: true })
  @IsNumber()
  @Min(0)
  @IsOptional()
  unitCost?: number;

  @Field({ nullable: true })
  @IsUUID()
  @IsOptional()
  locationId?: string;
}

@InputType()
export class MovementFilterInput {
  @Field({ nullable: true })
  @IsUUID()
  @IsOptional()
  inventoryItemId?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  movementType?: string;

  @Field({ nullable: true })
  @IsDate()
  @IsOptional()
  startDate?: Date;

  @Field({ nullable: true })
  @IsDate()
  @IsOptional()
  endDate?: Date;

  @Field({ nullable: true })
  @IsUUID()
  @IsOptional()
  performedById?: string;

  @Field({ nullable: true })
  @IsUUID()
  @IsOptional()
  locationId?: string;
}

@InputType()
export class LocationInput {
  @Field()
  @IsUUID()
  clinicId: string;

  @Field()
  @IsString()
  name: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  description?: string;
}

@InputType()
export class UpdateLocationInput {
  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  name?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  description?: string;
}
