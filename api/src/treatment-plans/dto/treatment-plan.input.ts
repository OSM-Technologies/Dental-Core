import { Field, InputType, Int, Float } from '@nestjs/graphql';
import { TreatmentPlanStatus } from './treatment-plan.payload';

@InputType()
export class CreateTreatmentPlanInput {
  @Field() patientId: string;
  @Field({ nullable: true }) clinicalRecordId?: string;
  @Field() title: string;
  @Field({ nullable: true }) description?: string;
  @Field({ nullable: true }) discountAmount?: number;
}

@InputType()
export class UpdateTreatmentPlanInput {
  @Field({ nullable: true }) title?: string;
  @Field({ nullable: true }) description?: string;
  @Field({ nullable: true }) discountAmount?: number;
  @Field({ nullable: true }) clinicalRecordId?: string;
}

@InputType()
export class AddTreatmentPlanItemInput {
  @Field() treatmentPlanId: string;
  @Field() treatmentId: string;
  @Field({ nullable: true }) diagnosisId?: string;
  @Field(() => Int, { nullable: true }) toothNumber?: number;
  @Field(() => Int, { nullable: true }) quantity?: number;
  @Field({ nullable: true }) unitPrice?: number;
  @Field(() => Int, { nullable: true }) estimatedDurationMinutes?: number;
  @Field(() => Int, { nullable: true }) plannedSessions?: number;
  @Field({ nullable: true }) notes?: string;
}

@InputType()
export class UpdateTreatmentPlanItemInput {
  @Field({ nullable: true }) diagnosisId?: string;
  @Field(() => Int, { nullable: true }) toothNumber?: number;
  @Field(() => Int, { nullable: true }) quantity?: number;
  @Field({ nullable: true }) unitPrice?: number;
  @Field(() => Int, { nullable: true }) estimatedDurationMinutes?: number;
  @Field(() => Int, { nullable: true }) plannedSessions?: number;
  @Field({ nullable: true }) notes?: string;
}

@InputType()
export class CancelTreatmentPlanInput {
  @Field() reason: string;
}

@InputType()
export class TreatmentPlanFilterInput {
  @Field({ nullable: true }) patientId?: string;
  @Field(() => TreatmentPlanStatus, { nullable: true })
  status?: TreatmentPlanStatus;
  @Field({ nullable: true }) search?: string;
}

@InputType()
export class CompleteSessionInput {
  @Field() treatmentPlanId: string;
  @Field(() => Int) sessionNumber: number;
  @Field({ nullable: true }) notes?: string;
  @Field({ nullable: true }) appointmentId?: string;
}

@InputType()
export class AmendClinicalNoteInput {
  @Field() reason: string;
  @Field({ nullable: true }) subjective?: string;
  @Field({ nullable: true }) objective?: string;
  @Field({ nullable: true }) assessment?: string;
  @Field({ nullable: true }) plan?: string;
  @Field({ nullable: true }) generalNote?: string;
}
