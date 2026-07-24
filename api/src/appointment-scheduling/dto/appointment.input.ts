import { InputType, Field, ID, Int } from '@nestjs/graphql';
import {
  IsString,
  IsOptional,
  IsUUID,
  IsDateString,
  IsInt,
  IsIn,
  Min,
  IsEnum,
} from 'class-validator';

export enum AppointmentStatus {
  SCHEDULED = 'SCHEDULED',
  CONFIRMED = 'CONFIRMED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  NO_SHOW = 'NO_SHOW',
}

@InputType()
export class CreateAppointmentInput {
  @Field(() => ID)
  @IsUUID()
  patientId: string;

  @Field(() => ID)
  @IsUUID()
  staffId: string;

  @Field(() => ID, { nullable: true })
  @IsUUID()
  @IsOptional()
  treatmentId?: string;

  @Field()
  @IsDateString()
  startAt: string;

  @Field()
  @IsDateString()
  endAt: string;

  @Field(() => Int)
  @IsInt()
  @Min(1)
  durationMinutes: number;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  reason?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  notes?: string;
}

@InputType()
export class UpdateAppointmentInput {
  @Field(() => ID, { nullable: true })
  @IsUUID()
  @IsOptional()
  treatmentId?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  reason?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  notes?: string;
}

@InputType()
export class RescheduleAppointmentInput {
  @Field()
  @IsDateString()
  startAt: string;

  @Field()
  @IsDateString()
  endAt: string;

  @Field(() => Int)
  @IsInt()
  @Min(1)
  durationMinutes: number;
}

@InputType()
export class CancelAppointmentInput {
  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  cancellationReason?: string;
}

@InputType()
export class AppointmentFilterInput {
  @Field(() => ID, { nullable: true })
  @IsUUID()
  @IsOptional()
  staffId?: string;

  @Field(() => ID, { nullable: true })
  @IsUUID()
  @IsOptional()
  patientId?: string;

  @Field(() => String, { nullable: true })
  @IsEnum(AppointmentStatus)
  @IsOptional()
  status?: string;

  @Field({ nullable: true })
  @IsDateString()
  @IsOptional()
  fromDate?: string;

  @Field({ nullable: true })
  @IsDateString()
  @IsOptional()
  toDate?: string;
}
