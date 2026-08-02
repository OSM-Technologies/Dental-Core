import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { ClinicalRecordsService } from './clinical-records.service';
import {
  CreateClinicalRecordInput,
  UpdateClinicalRecordInput,
  MedicalHistoryInput,
  UpdateMedicalHistoryInput,
  AllergyInput,
  UpdateAllergyInput,
  MedicationInput,
  UpdateMedicationInput,
  UpdateToothInput,
  CreateDiagnosisInput,
  UpdateDiagnosisInput,
  CreateClinicalNoteInput,
  UpdateClinicalNoteInput,
  AmendClinicalNoteInput,
  ClinicalTimelineFilterInput,
} from './dto/clinical-record.input';
import {
  ClinicalRecordPayload,
  PatientClinicalSummaryPayload,
  MedicalHistoryPayload,
  AllergyPayload,
  MedicationPayload,
  OdontogramPayload,
  ToothRecordPayload,
  DiagnosisPayload,
  ClinicalNotePayload,
  ClinicalTimelineEventPayload,
} from './dto/clinical-record.payload';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/required-permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';
import { requireClinicId } from '../shared/utils/clinic-context.util';

const RECORD_READ = 'clinical_record.read';
const RECORD_CREATE = 'clinical_record.create';
const RECORD_UPDATE = 'clinical_record.update';
const HISTORY_READ = 'medical_history.read';
const HISTORY_CREATE = 'medical_history.create';
const HISTORY_UPDATE = 'medical_history.update';
const HISTORY_ARCHIVE = 'medical_history.archive';
const ALLERGY_READ = 'patient_allergy.read';
const ALLERGY_CREATE = 'patient_allergy.create';
const ALLERGY_UPDATE = 'patient_allergy.update';
const ALLERGY_ARCHIVE = 'patient_allergy.archive';
const MEDICATION_READ = 'patient_medication.read';
const MEDICATION_CREATE = 'patient_medication.create';
const MEDICATION_UPDATE = 'patient_medication.update';
const MEDICATION_END = 'patient_medication.end';
const MEDICATION_ARCHIVE = 'patient_medication.archive';
const ODONTOGRAM_READ = 'odontogram.read';
const ODONTOGRAM_UPDATE = 'odontogram.update';
const DIAGNOSIS_READ = 'diagnosis.read';
const DIAGNOSIS_CREATE = 'diagnosis.create';
const DIAGNOSIS_UPDATE = 'diagnosis.update';
const DIAGNOSIS_ARCHIVE = 'diagnosis.archive';
const NOTE_READ = 'clinical_note.read';
const NOTE_CREATE = 'clinical_note.create';
const NOTE_UPDATE = 'clinical_note.update';
const NOTE_FINALIZE = 'clinical_note.finalize';
const NOTE_AMEND = 'clinical_note.amend';
const NOTE_ARCHIVE = 'clinical_note.archive';
const TIMELINE_READ = 'clinical_timeline.read';

@Resolver()
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ClinicalRecordsResolver {
  constructor(private readonly s: ClinicalRecordsService) {}

  @Query(() => ClinicalRecordPayload, { nullable: true })
  @RequirePermissions(RECORD_READ)
  clinicalRecordByPatientId(
    @CurrentUser() u: JwtPayload,
    @Args('patientId') id: string,
  ) {
    return this.s.findByPatientId(id, requireClinicId(u));
  }
  @Query(() => PatientClinicalSummaryPayload)
  @RequirePermissions(RECORD_READ)
  patientClinicalSummary(
    @CurrentUser() u: JwtPayload,
    @Args('patientId') id: string,
  ) {
    return this.s.getPatientSummary(id, requireClinicId(u));
  }
  @Mutation(() => ClinicalRecordPayload)
  @RequirePermissions(RECORD_CREATE)
  createClinicalRecord(
    @Args('input') i: CreateClinicalRecordInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.create(i, u.sub, requireClinicId(u));
  }
  @Mutation(() => ClinicalRecordPayload)
  @RequirePermissions(RECORD_UPDATE)
  updateClinicalRecord(
    @Args('id') id: string,
    @Args('input') i: UpdateClinicalRecordInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.updateRecord(id, i, u.sub, requireClinicId(u));
  }

  @Query(() => [MedicalHistoryPayload])
  @RequirePermissions(HISTORY_READ)
  medicalHistoryByPatient(
    @CurrentUser() u: JwtPayload,
    @Args('clinicalRecordId') id: string,
  ) {
    return this.s.listHistory(id, requireClinicId(u));
  }
  @Mutation(() => MedicalHistoryPayload)
  @RequirePermissions(HISTORY_CREATE)
  addMedicalHistoryEntry(
    @Args('input') i: MedicalHistoryInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.addHistory(i, u.sub, requireClinicId(u));
  }
  @Mutation(() => MedicalHistoryPayload)
  @RequirePermissions(HISTORY_UPDATE)
  updateMedicalHistoryEntry(
    @Args('id') id: string,
    @Args('input') i: UpdateMedicalHistoryInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.updateHistory(id, i, u.sub, requireClinicId(u));
  }
  @Mutation(() => MedicalHistoryPayload)
  @RequirePermissions(HISTORY_ARCHIVE)
  archiveMedicalHistoryEntry(
    @Args('id') id: string,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.archiveHistory(id, u.sub, requireClinicId(u));
  }

  @Query(() => [AllergyPayload])
  @RequirePermissions(ALLERGY_READ)
  allergiesByPatient(
    @CurrentUser() u: JwtPayload,
    @Args('clinicalRecordId') id: string,
  ) {
    return this.s.listAllergies(id, requireClinicId(u));
  }
  @Mutation(() => AllergyPayload)
  @RequirePermissions(ALLERGY_CREATE)
  addPatientAllergy(
    @Args('input') i: AllergyInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.addAllergy(i, u.sub, requireClinicId(u));
  }
  @Mutation(() => AllergyPayload)
  @RequirePermissions(ALLERGY_UPDATE)
  updatePatientAllergy(
    @Args('id') id: string,
    @Args('input') i: UpdateAllergyInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.updateAllergy(id, i, u.sub, requireClinicId(u));
  }
  @Mutation(() => AllergyPayload)
  @RequirePermissions(ALLERGY_ARCHIVE)
  archivePatientAllergy(@Args('id') id: string, @CurrentUser() u: JwtPayload) {
    return this.s.archiveAllergy(id, u.sub, requireClinicId(u));
  }

  @Query(() => [MedicationPayload])
  @RequirePermissions(MEDICATION_READ)
  medicationsByPatient(
    @CurrentUser() u: JwtPayload,
    @Args('clinicalRecordId') id: string,
  ) {
    return this.s.listMedications(id, requireClinicId(u));
  }
  @Mutation(() => MedicationPayload)
  @RequirePermissions(MEDICATION_CREATE)
  addPatientMedication(
    @Args('input') i: MedicationInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.addMedication(i, u.sub, requireClinicId(u));
  }
  @Mutation(() => MedicationPayload)
  @RequirePermissions(MEDICATION_UPDATE)
  updatePatientMedication(
    @Args('id') id: string,
    @Args('input') i: UpdateMedicationInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.updateMedication(id, i, u.sub, requireClinicId(u));
  }
  @Mutation(() => MedicationPayload)
  @RequirePermissions(MEDICATION_END)
  endPatientMedication(@Args('id') id: string, @CurrentUser() u: JwtPayload) {
    return this.s.endMedication(id, u.sub, requireClinicId(u));
  }
  @Mutation(() => MedicationPayload)
  @RequirePermissions(MEDICATION_ARCHIVE)
  archivePatientMedication(
    @Args('id') id: string,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.archiveMedication(id, u.sub, requireClinicId(u));
  }

  @Query(() => OdontogramPayload, { nullable: true })
  @RequirePermissions(ODONTOGRAM_READ)
  odontogramByPatient(
    @CurrentUser() u: JwtPayload,
    @Args('clinicalRecordId') id: string,
  ) {
    return this.s.getOdontogram(id, requireClinicId(u));
  }
  @Mutation(() => ToothRecordPayload)
  @RequirePermissions(ODONTOGRAM_UPDATE)
  updateToothRecord(
    @Args('clinicalRecordId') id: string,
    @Args('input') i: UpdateToothInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.updateTooth(id, i, u.sub, requireClinicId(u));
  }

  @Query(() => [DiagnosisPayload])
  @RequirePermissions(DIAGNOSIS_READ)
  diagnosesByPatient(
    @CurrentUser() u: JwtPayload,
    @Args('clinicalRecordId') id: string,
  ) {
    return this.s.listDiagnoses(id, requireClinicId(u));
  }
  @Mutation(() => DiagnosisPayload)
  @RequirePermissions(DIAGNOSIS_CREATE)
  createDiagnosis(
    @Args('input') i: CreateDiagnosisInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.createDiagnosis(i, u.sub, requireClinicId(u));
  }
  @Mutation(() => DiagnosisPayload)
  @RequirePermissions(DIAGNOSIS_UPDATE)
  updateDiagnosis(
    @Args('id') id: string,
    @Args('input') i: UpdateDiagnosisInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.updateDiagnosis(id, i, u.sub, requireClinicId(u));
  }
  @Mutation(() => DiagnosisPayload)
  @RequirePermissions(DIAGNOSIS_ARCHIVE)
  archiveDiagnosis(@Args('id') id: string, @CurrentUser() u: JwtPayload) {
    return this.s.archiveDiagnosis(id, u.sub, requireClinicId(u));
  }

  @Query(() => [ClinicalNotePayload])
  @RequirePermissions(NOTE_READ)
  clinicalNotesByPatient(
    @CurrentUser() u: JwtPayload,
    @Args('clinicalRecordId') id: string,
  ) {
    return this.s.listNotes(id, requireClinicId(u));
  }
  @Query(() => ClinicalNotePayload)
  @RequirePermissions(NOTE_READ)
  clinicalNoteById(@CurrentUser() u: JwtPayload, @Args('id') id: string) {
    return this.s.findNoteById(id, requireClinicId(u));
  }
  @Mutation(() => ClinicalNotePayload)
  @RequirePermissions(NOTE_CREATE)
  createClinicalNote(
    @Args('input') i: CreateClinicalNoteInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.createNote(i, u.sub, requireClinicId(u));
  }
  @Mutation(() => ClinicalNotePayload)
  @RequirePermissions(NOTE_UPDATE)
  updateClinicalNote(
    @Args('id') id: string,
    @Args('input') i: UpdateClinicalNoteInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.updateNote(id, i, u.sub, requireClinicId(u));
  }
  @Mutation(() => ClinicalNotePayload)
  @RequirePermissions(NOTE_FINALIZE)
  finalizeClinicalNote(@Args('id') id: string, @CurrentUser() u: JwtPayload) {
    return this.s.finalizeNote(id, u.sub, requireClinicId(u));
  }
  @Mutation(() => ClinicalNotePayload)
  @RequirePermissions(NOTE_AMEND)
  amendClinicalNote(
    @Args('id') id: string,
    @Args('input') i: AmendClinicalNoteInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.amendNote(id, i, u.sub, requireClinicId(u));
  }
  @Mutation(() => ClinicalNotePayload)
  @RequirePermissions(NOTE_ARCHIVE)
  archiveClinicalNote(@Args('id') id: string, @CurrentUser() u: JwtPayload) {
    return this.s.archiveNote(id, u.sub, requireClinicId(u));
  }

  @Query(() => [ClinicalTimelineEventPayload])
  @RequirePermissions(TIMELINE_READ)
  clinicalTimeline(
    @CurrentUser() u: JwtPayload,
    @Args('patientId') patientId: string,
    @Args('filter', { nullable: true }) filter?: ClinicalTimelineFilterInput,
  ) {
    return this.s.getTimeline(patientId, filter, requireClinicId(u));
  }
}
