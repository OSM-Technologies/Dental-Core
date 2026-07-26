import { Field, Float, ID, InputType, Int } from '@nestjs/graphql';
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEmail,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { LaboratoryOrderStatus } from './laboratory-order.payload';

@InputType()
export class CreateLaboratoryInput {
  @Field()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  name: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  contactName?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  phone?: string;

  @Field({ nullable: true })
  @IsEmail()
  @IsOptional()
  email?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  address?: string;

  @Field(() => [String], { nullable: true })
  @IsArray()
  @IsOptional()
  specialties?: string[];

  @Field(() => Int, { nullable: true })
  @IsInt()
  @Min(1)
  @IsOptional()
  estimatedTurnaroundDays?: number;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  notes?: string;
}

@InputType()
export class UpdateLaboratoryInput {
  @Field({ nullable: true })
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  @IsOptional()
  name?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  contactName?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  phone?: string;

  @Field({ nullable: true })
  @IsEmail()
  @IsOptional()
  email?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  address?: string;

  @Field(() => [String], { nullable: true })
  @IsArray()
  @IsOptional()
  specialties?: string[];

  @Field(() => Int, { nullable: true })
  @IsInt()
  @Min(1)
  @IsOptional()
  estimatedTurnaroundDays?: number;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  notes?: string;
}

@InputType()
export class LaboratoryFilterInput {
  @Field({ nullable: true }) @IsString() @IsOptional() search?: string;
  @Field({ nullable: true }) @IsBoolean() @IsOptional() isActive?: boolean;
}

@InputType()
export class CreateLaboratoryOrderInput {
  @Field(() => ID) @IsUUID() patientId: string;
  @Field(() => ID) @IsUUID() staffId: string;
  @Field(() => ID) @IsUUID() laboratoryId: string;

  @Field(() => ID, { nullable: true })
  @IsUUID()
  @IsOptional()
  treatmentId?: string;
  @Field(() => ID, { nullable: true })
  @IsUUID()
  @IsOptional()
  treatmentPlanId?: string;
  @Field(() => ID, { nullable: true })
  @IsUUID()
  @IsOptional()
  treatmentPlanItemId?: string;
  @Field(() => ID, { nullable: true })
  @IsUUID()
  @IsOptional()
  appointmentId?: string;

  @Field() @IsString() @MinLength(2) workType: string;
  @Field(() => [Int]) @IsArray() @ArrayNotEmpty() toothNumbers: number[];
  @Field() @IsString() @MinLength(3) description: string;

  @Field({ nullable: true }) @IsString() @IsOptional() material?: string;
  @Field({ nullable: true }) @IsString() @IsOptional() shade?: string;
  @Field({ nullable: true })
  @IsDateString()
  @IsOptional()
  expectedDeliveryAt?: string;
  @Field(() => Float, { nullable: true })
  @IsNumber()
  @Min(0)
  @IsOptional()
  estimatedCost?: number;
  @Field(() => Float, { nullable: true })
  @IsNumber()
  @Min(0)
  @IsOptional()
  finalCost?: number;
  @Field({ nullable: true }) @IsString() @IsOptional() clinicalNotes?: string;
  @Field({ nullable: true }) @IsString() @IsOptional() internalNotes?: string;
}

@InputType()
export class UpdateLaboratoryOrderInput {
  @Field(() => ID, { nullable: true }) @IsUUID() @IsOptional() staffId?: string;
  @Field(() => ID, { nullable: true })
  @IsUUID()
  @IsOptional()
  laboratoryId?: string;
  @Field(() => ID, { nullable: true })
  @IsUUID()
  @IsOptional()
  treatmentId?: string;
  @Field(() => ID, { nullable: true })
  @IsUUID()
  @IsOptional()
  treatmentPlanId?: string;
  @Field(() => ID, { nullable: true })
  @IsUUID()
  @IsOptional()
  treatmentPlanItemId?: string;
  @Field(() => ID, { nullable: true })
  @IsUUID()
  @IsOptional()
  appointmentId?: string;

  @Field({ nullable: true }) @IsString() @IsOptional() workType?: string;
  @Field(() => [Int], { nullable: true })
  @IsArray()
  @ArrayNotEmpty()
  @IsOptional()
  toothNumbers?: number[];
  @Field({ nullable: true }) @IsString() @IsOptional() description?: string;
  @Field({ nullable: true }) @IsString() @IsOptional() material?: string;
  @Field({ nullable: true }) @IsString() @IsOptional() shade?: string;
  @Field({ nullable: true })
  @IsDateString()
  @IsOptional()
  expectedDeliveryAt?: string;
  @Field(() => Float, { nullable: true })
  @IsNumber()
  @Min(0)
  @IsOptional()
  estimatedCost?: number;
  @Field(() => Float, { nullable: true })
  @IsNumber()
  @Min(0)
  @IsOptional()
  finalCost?: number;
  @Field({ nullable: true }) @IsString() @IsOptional() clinicalNotes?: string;
  @Field({ nullable: true }) @IsString() @IsOptional() internalNotes?: string;
}

@InputType()
export class LaboratoryOrderFilterInput {
  @Field({ nullable: true }) @IsString() @IsOptional() search?: string;
  @Field(() => LaboratoryOrderStatus, { nullable: true })
  @IsOptional()
  status?: LaboratoryOrderStatus;
  @Field(() => ID, { nullable: true })
  @IsUUID()
  @IsOptional()
  patientId?: string;
  @Field(() => ID, { nullable: true }) @IsUUID() @IsOptional() staffId?: string;
  @Field(() => ID, { nullable: true })
  @IsUUID()
  @IsOptional()
  laboratoryId?: string;
  @Field(() => ID, { nullable: true })
  @IsUUID()
  @IsOptional()
  treatmentId?: string;
  @Field(() => ID, { nullable: true })
  @IsUUID()
  @IsOptional()
  treatmentPlanId?: string;
  @Field(() => ID, { nullable: true })
  @IsUUID()
  @IsOptional()
  treatmentPlanItemId?: string;
  @Field({ nullable: true }) @IsDateString() @IsOptional() fromDate?: string;
  @Field({ nullable: true }) @IsDateString() @IsOptional() toDate?: string;
  @Field({ nullable: true }) @IsBoolean() @IsOptional() overdue?: boolean;
}

@InputType()
export class MarkLaboratoryOrderSentInput {
  @Field() @IsDateString() sentAt: string;
}

@InputType()
export class MarkLaboratoryOrderDeliveredInput {
  @Field({ nullable: true }) @IsDateString() @IsOptional() receivedAt?: string;
  @Field({ nullable: true }) @IsDateString() @IsOptional() deliveredAt?: string;
  @Field(() => Float, { nullable: true })
  @IsNumber()
  @Min(0)
  @IsOptional()
  finalCost?: number;
  @Field({ nullable: true }) @IsString() @IsOptional() notes?: string;
}

@InputType()
export class CancelLaboratoryOrderInput {
  @Field() @IsString() @MinLength(1) reason: string;
}
