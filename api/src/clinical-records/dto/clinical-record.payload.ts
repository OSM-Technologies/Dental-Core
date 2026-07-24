import { Field, ObjectType, registerEnumType, ID, Int } from '@nestjs/graphql';

export enum ClinicalRecordStatus {
  ACTIVE = 'ACTIVE',
  ARCHIVED = 'ARCHIVED',
}
export enum AllergySeverityGQL {
  MILD = 'MILD',
  MODERATE = 'MODERATE',
  SEVERE = 'SEVERE',
  UNKNOWN = 'UNKNOWN',
}
export enum ToothConditionGQL {
  HEALTHY = 'HEALTHY',
  CARIES = 'CARIES',
  FILLED = 'FILLED',
  CROWN = 'CROWN',
  MISSING = 'MISSING',
  EXTRACTION_INDICATED = 'EXTRACTION_INDICATED',
  IMPLANT = 'IMPLANT',
  ROOT_CANAL = 'ROOT_CANAL',
  FRACTURED = 'FRACTURED',
  OBSERVATION = 'OBSERVATION',
  OTHER = 'OTHER',
}
export enum ClinicalNoteTypeGQL {
  INITIAL = 'INITIAL',
  FOLLOW_UP = 'FOLLOW_UP',
  EVOLUTION = 'EVOLUTION',
  EMERGENCY = 'EMERGENCY',
  GENERAL = 'GENERAL',
}
export enum ClinicalNoteStatusGQL {
  DRAFT = 'DRAFT',
  FINAL = 'FINAL',
  AMENDED = 'AMENDED',
  ARCHIVED = 'ARCHIVED',
}
registerEnumType(ClinicalRecordStatus, { name: 'ClinicalRecordStatus' });
registerEnumType(AllergySeverityGQL, { name: 'AllergySeverity' });
registerEnumType(ToothConditionGQL, { name: 'ToothCondition' });
registerEnumType(ClinicalNoteTypeGQL, { name: 'ClinicalNoteType' });
registerEnumType(ClinicalNoteStatusGQL, { name: 'ClinicalNoteStatus' });

@ObjectType()
export class ClinicalRecordPayload {
  @Field(() => ID) id: string;
  @Field() patientId: string;
  @Field(() => ClinicalRecordStatus) status: ClinicalRecordStatus;
  @Field({ nullable: true }) bloodType?: string;
  @Field({ nullable: true }) generalNotes?: string;
  @Field() createdById: string;
  @Field({ nullable: true }) updatedById?: string;
  @Field() createdAt: Date;
  @Field() updatedAt: Date;
}
@ObjectType()
export class PatientClinicalSummaryPayload {
  @Field() patientId: string;
  @Field() patientName: string;
  @Field({ nullable: true }) age?: number;
  @Field({ nullable: true }) gender?: string;
  @Field({ nullable: true }) phone?: string;
  @Field({ nullable: true }) email?: string;
  @Field({ nullable: true }) emergencyContact?: string;
  @Field(() => [String], { nullable: true }) allergies?: string[];
  @Field(() => [String], { nullable: true }) medications?: string[];
  @Field(() => [String], { nullable: true }) conditions?: string[];
  @Field({ nullable: true }) lastVisit?: string;
  @Field({ nullable: true }) nextAppointment?: string;
  @Field({ nullable: true }) recordStatus?: ClinicalRecordStatus;
  @Field({ nullable: true }) lastUpdated?: Date;
}
@ObjectType()
export class MedicalHistoryPayload {
  @Field(() => ID) id: string;
  @Field() clinicalRecordId: string;
  @Field() condition: string;
  @Field({ nullable: true }) description?: string;
  @Field({ nullable: true }) diagnosedAt?: Date;
  @Field() isActive: boolean;
  @Field() createdById: string;
  @Field({ nullable: true }) updatedById?: string;
  @Field({ nullable: true }) archivedAt?: Date;
  @Field() createdAt: Date;
  @Field() updatedAt: Date;
}
@ObjectType()
export class AllergyPayload {
  @Field(() => ID) id: string;
  @Field() clinicalRecordId: string;
  @Field() allergen: string;
  @Field({ nullable: true }) reaction?: string;
  @Field(() => AllergySeverityGQL) severity: AllergySeverityGQL;
  @Field({ nullable: true }) notes?: string;
  @Field() isActive: boolean;
  @Field() createdById: string;
  @Field({ nullable: true }) updatedById?: string;
  @Field({ nullable: true }) archivedAt?: Date;
  @Field() createdAt: Date;
  @Field() updatedAt: Date;
}
@ObjectType()
export class MedicationPayload {
  @Field(() => ID) id: string;
  @Field() clinicalRecordId: string;
  @Field() name: string;
  @Field({ nullable: true }) dosage?: string;
  @Field({ nullable: true }) frequency?: string;
  @Field({ nullable: true }) route?: string;
  @Field({ nullable: true }) startedAt?: Date;
  @Field({ nullable: true }) endedAt?: Date;
  @Field({ nullable: true }) prescribedBy?: string;
  @Field({ nullable: true }) notes?: string;
  @Field() isActive: boolean;
  @Field() createdById: string;
  @Field({ nullable: true }) updatedById?: string;
  @Field({ nullable: true }) archivedAt?: Date;
  @Field() createdAt: Date;
  @Field() updatedAt: Date;
}
@ObjectType()
export class OdontogramPayload {
  @Field(() => ID) id: string;
  @Field() clinicalRecordId: string;
  @Field() createdAt: Date;
  @Field(() => [ToothRecordPayload]) teeth: ToothRecordPayload[];
}
@ObjectType()
export class ToothRecordPayload {
  @Field(() => ID) id: string;
  @Field(() => Int) toothNumber: number;
  @Field(() => ToothConditionGQL) condition: ToothConditionGQL;
  @Field({ nullable: true }) notes?: string;
  @Field() isCurrent: boolean;
  @Field() createdById: string;
  @Field() createdAt: Date;
}
@ObjectType()
export class DiagnosisPayload {
  @Field(() => ID) id: string;
  @Field() clinicalRecordId: string;
  @Field() title: string;
  @Field({ nullable: true }) description?: string;
  @Field(() => Int, { nullable: true }) toothNumber?: number;
  @Field() isActive: boolean;
  @Field() createdById: string;
  @Field({ nullable: true }) updatedById?: string;
  @Field({ nullable: true }) resolvedAt?: Date;
  @Field({ nullable: true }) archivedAt?: Date;
  @Field() createdAt: Date;
  @Field() updatedAt: Date;
}

// ── Clinical Note ──

@ObjectType()
export class ClinicalNotePayload {
  @Field(() => ID) id: string;
  @Field() clinicalRecordId: string;
  @Field({ nullable: true }) appointmentId?: string;
  @Field() authorId: string;
  @Field(() => ClinicalNoteTypeGQL) noteType: ClinicalNoteTypeGQL;
  @Field({ nullable: true }) subjective?: string;
  @Field({ nullable: true }) objective?: string;
  @Field({ nullable: true }) assessment?: string;
  @Field({ nullable: true }) plan?: string;
  @Field({ nullable: true }) generalNote?: string;
  @Field(() => ClinicalNoteStatusGQL) status: ClinicalNoteStatusGQL;
  @Field({ nullable: true }) amendedAt?: Date;
  @Field({ nullable: true }) amendmentReason?: string;
  @Field({ nullable: true }) archivedAt?: Date;
  @Field() createdById: string;
  @Field({ nullable: true }) updatedById?: string;
  @Field() createdAt: Date;
  @Field() updatedAt: Date;
}

// ── Timeline ──

@ObjectType()
export class ClinicalTimelineEventPayload {
  @Field(() => ID) id: string;
  @Field() eventType: string;
  @Field() date: Date;
  @Field() title: string;
  @Field({ nullable: true }) summary?: string;
  @Field({ nullable: true }) authorName?: string;
  @Field({ nullable: true }) appointmentId?: string;
}
