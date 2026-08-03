import { Field, InputType, Int } from '@nestjs/graphql';
import { IsUUID, IsString, IsOptional, IsInt, IsNumber, Min, MaxLength, MinLength, IsIn, IsEnum, IsDate } from 'class-validator';
import { PaymentMethod, TreatmentPlanStatus } from './treatment-plan.payload';

@InputType()
export class CreateTreatmentPlanInput {
  @Field()
  @IsUUID()
  patientId: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsUUID()
  clinicalRecordId?: string;

  @Field()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  discountAmount?: number;
}

@InputType()
export class UpdateTreatmentPlanInput {
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  discountAmount?: number;

  @Field({ nullable: true })
  @IsOptional()
  @IsUUID()
  clinicalRecordId?: string;
}

@InputType()
export class AddTreatmentPlanItemInput {
  @Field()
  @IsUUID()
  treatmentPlanId: string;

  @Field()
  @IsUUID()
  treatmentId: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsUUID()
  diagnosisId?: string;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  toothNumber?: number;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  quantity?: number;

  @Field({ nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  unitPrice?: number;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  @Min(0)
  estimatedDurationMinutes?: number;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  plannedSessions?: number;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

@InputType()
export class UpdateTreatmentPlanItemInput {
  @Field({ nullable: true })
  @IsOptional()
  @IsUUID()
  diagnosisId?: string;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  toothNumber?: number;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  quantity?: number;

  @Field({ nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  unitPrice?: number;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  @Min(0)
  estimatedDurationMinutes?: number;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  plannedSessions?: number;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

@InputType()
export class CancelTreatmentPlanInput {
  @Field()
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  reason: string;
}

@InputType()
export class TreatmentPlanFilterInput {
  @Field({ nullable: true })
  @IsOptional()
  @IsUUID()
  patientId?: string;

  @Field(() => TreatmentPlanStatus, { nullable: true })
  @IsOptional()
  @IsIn(['PROPOSED', 'APPROVED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'])
  status?: TreatmentPlanStatus;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;
}

@InputType()
export class CompleteSessionInput {
  @Field()
  @IsUUID()
  treatmentPlanId: string;

  @Field(() => Int)
  @IsInt()
  @Min(1)
  sessionNumber: number;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsUUID()
  appointmentId?: string;
}

@InputType()
export class CreateTreatmentPlanPaymentInput {
  @Field()
  @IsUUID()
  treatmentPlanId: string;

  @Field()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount: number;

  @Field(() => PaymentMethod)
  @IsEnum(PaymentMethod)
  method: PaymentMethod;

  @Field({ nullable: true })
  @IsOptional()
  @IsDate()
  paidAt?: Date;
}

@InputType()
export class AmendClinicalNoteInput {
  @Field()
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  reason: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  subjective?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  objective?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  assessment?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  plan?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  generalNote?: string;
}
