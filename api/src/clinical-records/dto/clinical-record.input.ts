import { Field, InputType, Int } from '@nestjs/graphql';
import { IsUUID, IsString, IsOptional, IsInt, IsDateString, MaxLength, MinLength, IsIn, IsArray, Min } from 'class-validator';
import { AllergySeverityGQL, ClinicalRecordStatus, ClinicalNoteTypeGQL } from './clinical-record.payload';

@InputType()
export class CreateClinicalRecordInput {
  @Field()
  @IsUUID()
  patientId: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  bloodType?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  generalNotes?: string;
}

@InputType()
export class UpdateClinicalRecordInput {
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  bloodType?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  generalNotes?: string;

  @Field(() => ClinicalRecordStatus, { nullable: true })
  @IsOptional()
  @IsIn(['ACTIVE', 'ARCHIVED'])
  status?: ClinicalRecordStatus;
}

@InputType()
export class MedicalHistoryInput {
  @Field()
  @IsUUID()
  clinicalRecordId: string;

  @Field()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  condition: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsDateString()
  diagnosedAt?: Date;
}

@InputType()
export class UpdateMedicalHistoryInput {
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  condition?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsDateString()
  diagnosedAt?: Date;
}

@InputType()
export class AllergyInput {
  @Field()
  @IsUUID()
  clinicalRecordId: string;

  @Field()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  allergen: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reaction?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsIn(['MILD', 'MODERATE', 'SEVERE', 'UNKNOWN'])
  severity?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

@InputType()
export class UpdateAllergyInput {
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  allergen?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reaction?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsIn(['MILD', 'MODERATE', 'SEVERE', 'UNKNOWN'])
  severity?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

@InputType()
export class MedicationInput {
  @Field()
  @IsUUID()
  clinicalRecordId: string;

  @Field()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  dosage?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  frequency?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  route?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsDateString()
  startedAt?: Date;

  @Field({ nullable: true })
  @IsOptional()
  @IsDateString()
  endedAt?: Date;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  prescribedBy?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

@InputType()
export class UpdateMedicationInput {
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  dosage?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  frequency?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  route?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsDateString()
  startedAt?: Date;

  @Field({ nullable: true })
  @IsOptional()
  @IsDateString()
  endedAt?: Date;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  prescribedBy?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

@InputType()
export class UpdateToothInput {
  @Field(() => Int)
  @IsInt()
  @Min(1)
  toothNumber: number;

  @Field()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  condition: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

@InputType()
export class CreateDiagnosisInput {
  @Field()
  @IsUUID()
  clinicalRecordId: string;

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

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  toothNumber?: number;
}

@InputType()
export class UpdateDiagnosisInput {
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

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  toothNumber?: number;
}

// ── Clinical Notes ──

@InputType()
export class CreateClinicalNoteInput {
  @Field()
  @IsUUID()
  clinicalRecordId: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsUUID()
  appointmentId?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsIn(['INITIAL', 'FOLLOW_UP', 'EVOLUTION', 'EMERGENCY', 'GENERAL'])
  noteType?: string;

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

@InputType()
export class UpdateClinicalNoteInput {
  @Field({ nullable: true })
  @IsOptional()
  @IsIn(['INITIAL', 'FOLLOW_UP', 'EVOLUTION', 'EMERGENCY', 'GENERAL'])
  noteType?: string;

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

// ── Timeline ──

@InputType()
export class ClinicalTimelineFilterInput {
  @Field({ nullable: true })
  @IsOptional()
  @IsDateString()
  startDate?: Date;

  @Field({ nullable: true })
  @IsOptional()
  @IsDateString()
  endDate?: Date;

  @Field(() => [String], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  eventTypes?: string[];

  @Field({ nullable: true })
  @IsOptional()
  @IsUUID()
  professionalId?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  @Min(0)
  skip?: number;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  take?: number;
}
