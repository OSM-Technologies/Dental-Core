import { Field, InputType, Int } from '@nestjs/graphql';
import { ClinicalRecordStatus } from './clinical-record.payload';

@InputType()
export class CreateClinicalRecordInput {
  @Field() patientId: string;
  @Field({ nullable: true }) bloodType?: string;
  @Field({ nullable: true }) generalNotes?: string;
}
@InputType()
export class UpdateClinicalRecordInput {
  @Field({ nullable: true }) bloodType?: string;
  @Field({ nullable: true }) generalNotes?: string;
  @Field(() => ClinicalRecordStatus, { nullable: true })
  status?: ClinicalRecordStatus;
}
@InputType()
export class MedicalHistoryInput {
  @Field() clinicalRecordId: string;
  @Field() condition: string;
  @Field({ nullable: true }) description?: string;
  @Field({ nullable: true }) diagnosedAt?: Date;
}
@InputType()
export class UpdateMedicalHistoryInput {
  @Field({ nullable: true }) condition?: string;
  @Field({ nullable: true }) description?: string;
  @Field({ nullable: true }) diagnosedAt?: Date;
}
@InputType()
export class AllergyInput {
  @Field() clinicalRecordId: string;
  @Field() allergen: string;
  @Field({ nullable: true }) reaction?: string;
  @Field({ nullable: true }) severity?: string;
  @Field({ nullable: true }) notes?: string;
}
@InputType()
export class UpdateAllergyInput {
  @Field({ nullable: true }) allergen?: string;
  @Field({ nullable: true }) reaction?: string;
  @Field({ nullable: true }) severity?: string;
  @Field({ nullable: true }) notes?: string;
}
@InputType()
export class MedicationInput {
  @Field() clinicalRecordId: string;
  @Field() name: string;
  @Field({ nullable: true }) dosage?: string;
  @Field({ nullable: true }) frequency?: string;
  @Field({ nullable: true }) route?: string;
  @Field({ nullable: true }) startedAt?: Date;
  @Field({ nullable: true }) endedAt?: Date;
  @Field({ nullable: true }) prescribedBy?: string;
  @Field({ nullable: true }) notes?: string;
}
@InputType()
export class UpdateMedicationInput {
  @Field({ nullable: true }) name?: string;
  @Field({ nullable: true }) dosage?: string;
  @Field({ nullable: true }) frequency?: string;
  @Field({ nullable: true }) route?: string;
  @Field({ nullable: true }) startedAt?: Date;
  @Field({ nullable: true }) endedAt?: Date;
  @Field({ nullable: true }) prescribedBy?: string;
  @Field({ nullable: true }) notes?: string;
}
@InputType()
export class UpdateToothInput {
  @Field(() => Int) toothNumber: number;
  @Field() condition: string;
  @Field({ nullable: true }) notes?: string;
}
@InputType()
export class CreateDiagnosisInput {
  @Field() clinicalRecordId: string;
  @Field() title: string;
  @Field({ nullable: true }) description?: string;
  @Field(() => Int, { nullable: true }) toothNumber?: number;
}
@InputType()
export class UpdateDiagnosisInput {
  @Field({ nullable: true }) title?: string;
  @Field({ nullable: true }) description?: string;
  @Field(() => Int, { nullable: true }) toothNumber?: number;
}

// ── Clinical Notes ──

@InputType()
export class CreateClinicalNoteInput {
  @Field() clinicalRecordId: string;
  @Field({ nullable: true }) appointmentId?: string;
  @Field({ nullable: true }) noteType?: string;
  @Field({ nullable: true }) subjective?: string;
  @Field({ nullable: true }) objective?: string;
  @Field({ nullable: true }) assessment?: string;
  @Field({ nullable: true }) plan?: string;
  @Field({ nullable: true }) generalNote?: string;
}
@InputType()
export class UpdateClinicalNoteInput {
  @Field({ nullable: true }) noteType?: string;
  @Field({ nullable: true }) subjective?: string;
  @Field({ nullable: true }) objective?: string;
  @Field({ nullable: true }) assessment?: string;
  @Field({ nullable: true }) plan?: string;
  @Field({ nullable: true }) generalNote?: string;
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

// ── Timeline ──

@InputType()
export class ClinicalTimelineFilterInput {
  @Field({ nullable: true }) startDate?: Date;
  @Field({ nullable: true }) endDate?: Date;
  @Field(() => [String], { nullable: true }) eventTypes?: string[];
  @Field({ nullable: true }) professionalId?: string;
  @Field({ nullable: true }) search?: string;
  @Field(() => Int, { nullable: true }) skip?: number;
  @Field(() => Int, { nullable: true }) take?: number;
}
