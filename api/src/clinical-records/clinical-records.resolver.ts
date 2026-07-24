import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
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

const R = 'clinical_record.read';
const W = 'clinical_record.write';
const A = 'clinical_record.archive';

@Resolver()
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ClinicalRecordsResolver {
  constructor(private readonly s: ClinicalRecordsService) {}

  @Query(() => ClinicalRecordPayload)
  @RequirePermissions(R)
  clinicalRecordByPatientId(@Args('patientId') id: string) {
    return this.s.findByPatientId(id);
  }
  @Query(() => PatientClinicalSummaryPayload)
  @RequirePermissions(R)
  patientClinicalSummary(@Args('patientId') id: string) {
    return this.s.getPatientSummary(id);
  }
  @Mutation(() => ClinicalRecordPayload)
  @RequirePermissions(W)
  createClinicalRecord(
    @Args('input') i: CreateClinicalRecordInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.create(i, u.sub);
  }
  @Mutation(() => ClinicalRecordPayload)
  @RequirePermissions(W)
  updateClinicalRecord(
    @Args('id') id: string,
    @Args('input') i: UpdateClinicalRecordInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.updateRecord(id, i, u.sub);
  }

  @Query(() => [MedicalHistoryPayload])
  @RequirePermissions(R)
  medicalHistoryByPatient(@Args('clinicalRecordId') id: string) {
    return this.s.listHistory(id);
  }
  @Mutation(() => MedicalHistoryPayload)
  @RequirePermissions(W)
  addMedicalHistoryEntry(
    @Args('input') i: MedicalHistoryInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.addHistory(i, u.sub);
  }
  @Mutation(() => MedicalHistoryPayload)
  @RequirePermissions(W)
  updateMedicalHistoryEntry(
    @Args('id') id: string,
    @Args('input') i: UpdateMedicalHistoryInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.updateHistory(id, i, u.sub);
  }
  @Mutation(() => MedicalHistoryPayload)
  @RequirePermissions(A)
  archiveMedicalHistoryEntry(
    @Args('id') id: string,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.archiveHistory(id, u.sub);
  }

  @Query(() => [AllergyPayload])
  @RequirePermissions(R)
  allergiesByPatient(@Args('clinicalRecordId') id: string) {
    return this.s.listAllergies(id);
  }
  @Mutation(() => AllergyPayload)
  @RequirePermissions(W)
  addPatientAllergy(
    @Args('input') i: AllergyInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.addAllergy(i, u.sub);
  }
  @Mutation(() => AllergyPayload)
  @RequirePermissions(W)
  updatePatientAllergy(
    @Args('id') id: string,
    @Args('input') i: UpdateAllergyInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.updateAllergy(id, i, u.sub);
  }
  @Mutation(() => AllergyPayload)
  @RequirePermissions(A)
  archivePatientAllergy(@Args('id') id: string, @CurrentUser() u: JwtPayload) {
    return this.s.archiveAllergy(id, u.sub);
  }

  @Query(() => [MedicationPayload])
  @RequirePermissions(R)
  medicationsByPatient(@Args('clinicalRecordId') id: string) {
    return this.s.listMedications(id);
  }
  @Mutation(() => MedicationPayload)
  @RequirePermissions(W)
  addPatientMedication(
    @Args('input') i: MedicationInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.addMedication(i, u.sub);
  }
  @Mutation(() => MedicationPayload)
  @RequirePermissions(W)
  updatePatientMedication(
    @Args('id') id: string,
    @Args('input') i: UpdateMedicationInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.updateMedication(id, i, u.sub);
  }
  @Mutation(() => MedicationPayload)
  @RequirePermissions(W)
  endPatientMedication(@Args('id') id: string, @CurrentUser() u: JwtPayload) {
    return this.s.endMedication(id, u.sub);
  }
  @Mutation(() => MedicationPayload)
  @RequirePermissions(A)
  archivePatientMedication(
    @Args('id') id: string,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.archiveMedication(id, u.sub);
  }

  @Query(() => OdontogramPayload, { nullable: true })
  @RequirePermissions(R)
  odontogramByPatient(@Args('clinicalRecordId') id: string) {
    return this.s.getOdontogram(id);
  }
  @Mutation(() => ToothRecordPayload)
  @RequirePermissions(W)
  updateToothRecord(
    @Args('clinicalRecordId') id: string,
    @Args('input') i: UpdateToothInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.updateTooth(id, i, u.sub);
  }

  @Query(() => [DiagnosisPayload])
  @RequirePermissions(R)
  diagnosesByPatient(@Args('clinicalRecordId') id: string) {
    return this.s.listDiagnoses(id);
  }
  @Mutation(() => DiagnosisPayload)
  @RequirePermissions(W)
  createDiagnosis(
    @Args('input') i: CreateDiagnosisInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.createDiagnosis(i, u.sub);
  }
  @Mutation(() => DiagnosisPayload)
  @RequirePermissions(W)
  updateDiagnosis(
    @Args('id') id: string,
    @Args('input') i: UpdateDiagnosisInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.updateDiagnosis(id, i, u.sub);
  }
  @Mutation(() => DiagnosisPayload)
  @RequirePermissions(A)
  archiveDiagnosis(@Args('id') id: string, @CurrentUser() u: JwtPayload) {
    return this.s.archiveDiagnosis(id, u.sub);
  }

  @Query(() => [ClinicalNotePayload])
  @RequirePermissions(R)
  clinicalNotesByPatient(@Args('clinicalRecordId') id: string) {
    return this.s.listNotes(id);
  }
  @Query(() => ClinicalNotePayload)
  @RequirePermissions(R)
  clinicalNoteById(@Args('id') id: string) {
    return this.s.findNoteById(id);
  }
  @Mutation(() => ClinicalNotePayload)
  @RequirePermissions(W)
  createClinicalNote(
    @Args('input') i: CreateClinicalNoteInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.createNote(i, u.sub);
  }
  @Mutation(() => ClinicalNotePayload)
  @RequirePermissions(W)
  updateClinicalNote(
    @Args('id') id: string,
    @Args('input') i: UpdateClinicalNoteInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.updateNote(id, i, u.sub);
  }
  @Mutation(() => ClinicalNotePayload)
  @RequirePermissions(W)
  finalizeClinicalNote(@Args('id') id: string, @CurrentUser() u: JwtPayload) {
    return this.s.finalizeNote(id, u.sub);
  }
  @Mutation(() => ClinicalNotePayload)
  @RequirePermissions(W)
  amendClinicalNote(
    @Args('id') id: string,
    @Args('input') i: AmendClinicalNoteInput,
    @CurrentUser() u: JwtPayload,
  ) {
    return this.s.amendNote(id, i, u.sub);
  }
  @Mutation(() => ClinicalNotePayload)
  @RequirePermissions(A)
  archiveClinicalNote(@Args('id') id: string, @CurrentUser() u: JwtPayload) {
    return this.s.archiveNote(id, u.sub);
  }

  @Query(() => [ClinicalTimelineEventPayload])
  @RequirePermissions(R)
  clinicalTimeline(
    @Args('patientId') patientId: string,
    @Args('filter', { nullable: true }) filter?: ClinicalTimelineFilterInput,
  ) {
    return this.s.getTimeline(patientId, filter);
  }
}
