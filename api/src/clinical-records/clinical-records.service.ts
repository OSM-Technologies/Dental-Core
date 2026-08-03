import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import { AppLogger } from '../shared/logger.service';
import type {
  ClinicalRecordModel,
  MedicalHistoryEntryModel,
  PatientAllergyModel,
  PatientMedicationModel,
  ToothRecordModel,
  DiagnosisModel,
  ClinicalNoteModel,
} from '../generated/prisma/models';
import type { Prisma } from '../generated/prisma/client';
import type {
  ClinicalNoteType,
  AllergySeverity,
  ToothCondition,
  AuditAction,
} from '../generated/prisma/enums';
import {
  CreateClinicalRecordInput,
  UpdateClinicalRecordInput,
  MedicalHistoryInput,
  UpdateMedicalHistoryInput,
  AllergyInput,
  UpdateAllergyInput,
  MedicationInput,
  UpdateMedicationInput,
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
  ClinicalRecordStatus as GQLClinicalRecordStatus,
  AllergySeverityGQL,
  ToothConditionGQL,
  ClinicalNoteTypeGQL,
  ClinicalNoteStatusGQL,
} from './dto/clinical-record.payload';


@Injectable()
export class ClinicalRecordsService {
  constructor(private readonly prisma: PrismaService, private readonly logger: AppLogger) {}

  // ═══ Clinical Record ═══

  async findByPatientId(
    patientId: string,
    clinicId: string,
  ): Promise<ClinicalRecordPayload | null> {
    const r = await this.prisma.clinicalRecord.findFirst({
      where: { patientId, clinicId },
    });
    return r ? this.mapRecord(r) : null;
  }

  async create(
    input: CreateClinicalRecordInput,
    userId: string,
    clinicId: string,
  ): Promise<ClinicalRecordPayload> {
    const p = await this.prisma.patient.findFirst({
      where: { id: input.patientId, clinicId },
    });
    if (!p || p.deletedAt) throw new NotFoundException('Patient not found');
    if (!p.isActive)
      throw new BadRequestException(
        'Cannot create record for inactive patient',
      );
    const ex = await this.prisma.clinicalRecord.findFirst({
      where: { patientId: input.patientId, clinicId },
    });
    if (ex)
      throw new ConflictException('Patient already has a clinical record');
    const r = await this.prisma.clinicalRecord.create({
      data: {
        patientId: input.patientId,
        clinicId,
        bloodType: input.bloodType?.trim() || undefined,
        generalNotes: input.generalNotes?.trim() || undefined,
        createdById: userId,
        updatedById: userId,
      },
    });
    await this.audit(userId, 'CLINICAL_RECORD_CREATED', 'ClinicalRecord', r.id, undefined, clinicId);
    return this.mapRecord(r);
  }

  async updateRecord(
    id: string,
    input: UpdateClinicalRecordInput,
    userId: string,
    clinicId: string,
  ): Promise<ClinicalRecordPayload> {
    const r = await this.prisma.clinicalRecord.findFirst({
      where: { id, clinicId },
    });
    if (!r) throw new NotFoundException('Clinical record not found');
    const data: Prisma.ClinicalRecordUncheckedUpdateInput = { updatedById: userId };
    if (input.bloodType !== undefined)
      data.bloodType = input.bloodType?.trim() || null;
    if (input.generalNotes !== undefined)
      data.generalNotes = input.generalNotes?.trim() || null;
    if (input.status !== undefined) data.status = input.status;
    return this.mapRecord(
      await this.prisma.clinicalRecord.update({ where: { id }, data }),
    );
  }

  async getPatientSummary(
    patientId: string,
    clinicId: string,
  ): Promise<PatientClinicalSummaryPayload> {
    const p = await this.prisma.patient.findFirst({
      where: { id: patientId, clinicId },
      include: {
        clinicalRecord: {
          include: {
            allergies: { where: { isActive: true } },
            medications: { where: { isActive: true } },
            medicalHistory: { where: { isActive: true } },
          },
        },
        appointments: { orderBy: { startAt: 'desc' }, take: 5 },
      },
    });
    if (!p || p.deletedAt) throw new NotFoundException('Patient not found');
    const age = this.calcAge(p.dateOfBirth);
    const last = p.appointments.find((a) => a.status === 'COMPLETED');
    const next = p.appointments.find(
      (a) => a.status === 'SCHEDULED' || a.status === 'CONFIRMED',
    );
    const cr = p.clinicalRecord;
    return {
      patientId: p.id,
      patientName: `${p.firstName} ${p.lastName}`,
      age,
      gender: p.gender ?? undefined,
      phone: p.phone,
      email: p.email ?? undefined,
      emergencyContact: p.emergencyContactName
        ? `${p.emergencyContactName} (${p.emergencyContactPhone})`
        : undefined,
      allergies: cr?.allergies?.map((a) => a.allergen) || undefined,
      medications:
        cr?.medications?.map((m) => `${m.name} ${m.dosage || ''}`.trim()) ||
        undefined,
      conditions: cr?.medicalHistory?.map((h) => h.condition) || undefined,
      lastVisit: last?.startAt?.toISOString(),
      nextAppointment: next?.startAt?.toISOString(),
      recordStatus: cr?.status as GQLClinicalRecordStatus | undefined,
      lastUpdated: cr?.updatedAt,
    };
  }

  // ═══ Medical History ═══

  async addHistory(
    input: MedicalHistoryInput,
    userId: string,
    clinicId: string,
  ): Promise<MedicalHistoryPayload> {
    await this.findRecordOrFail(input.clinicalRecordId, clinicId);
    this.validateNotFuture(input.diagnosedAt, 'Diagnosed date');
    const data: Prisma.MedicalHistoryEntryUncheckedCreateInput = {
      clinicalRecordId: input.clinicalRecordId,
      condition: input.condition.trim(),
      createdById: userId,
      updatedById: userId,
    };
    if (input.description) data.description = input.description.trim();
    if (input.diagnosedAt) data.diagnosedAt = input.diagnosedAt;
    const h = await this.prisma.medicalHistoryEntry.create({ data });
    return this.mapHistory(h);
  }

  async updateHistory(
    id: string,
    input: UpdateMedicalHistoryInput,
    userId: string,
    clinicId: string,
  ): Promise<MedicalHistoryPayload> {
    const h = await this.prisma.medicalHistoryEntry.findFirst({
      where: { id, clinicalRecord: { clinicId } },
    });
    if (!h) throw new NotFoundException('History entry not found');
    const data: Prisma.MedicalHistoryEntryUncheckedUpdateInput = { updatedById: userId };
    if (input.condition !== undefined) data.condition = input.condition.trim();
    if (input.description !== undefined)
      data.description = input.description?.trim() || null;
    if (input.diagnosedAt !== undefined) {
      this.validateNotFuture(input.diagnosedAt, 'Diagnosed date');
      data.diagnosedAt = input.diagnosedAt;
    }
    return this.mapHistory(
      await this.prisma.medicalHistoryEntry.update({ where: { id }, data }),
    );
  }

  async archiveHistory(
    id: string,
    userId: string,
    clinicId: string,
  ): Promise<MedicalHistoryPayload> {
    const h = await this.prisma.medicalHistoryEntry.findFirst({
      where: { id, clinicalRecord: { clinicId } },
    });
    if (!h) throw new NotFoundException('History entry not found');
    return this.mapHistory(
      await this.prisma.medicalHistoryEntry.update({
        where: { id },
        data: { isActive: false, archivedAt: new Date(), updatedById: userId },
      }),
    );
  }

  async listHistory(
    clinicalRecordId: string,
    clinicId: string,
  ): Promise<MedicalHistoryPayload[]> {
    const items = await this.prisma.medicalHistoryEntry.findMany({
      where: { clinicalRecordId, clinicalRecord: { clinicId } },
      orderBy: { createdAt: 'desc' },
    });
    return items.map((h) => this.mapHistory(h));
  }

  // ═══ Allergies ═══

  async addAllergy(
    input: AllergyInput,
    userId: string,
    clinicId: string,
  ): Promise<AllergyPayload> {
    await this.findRecordOrFail(input.clinicalRecordId, clinicId);
    const norm = input.allergen.trim().toLowerCase();
    const dup = await this.prisma.patientAllergy.findFirst({
      where: {
        clinicalRecordId: input.clinicalRecordId,
        clinicalRecord: { clinicId },
        allergen: { equals: norm, mode: 'insensitive' },
        isActive: true,
      },
    });
    if (dup)
      throw new ConflictException(
        `Active allergy "${input.allergen}" already exists`,
      );
    const a = await this.prisma.patientAllergy.create({
      data: {
        clinicalRecordId: input.clinicalRecordId,
        allergen: input.allergen.trim(),
        reaction: input.reaction?.trim() || undefined,
        severity: (input.severity as AllergySeverityGQL) || 'UNKNOWN',
        notes: input.notes?.trim() || undefined,
        createdById: userId,
        updatedById: userId,
      },
    });
    return this.mapAllergy(a);
  }

  async updateAllergy(
    id: string,
    input: UpdateAllergyInput,
    userId: string,
    clinicId: string,
  ): Promise<AllergyPayload> {
    const a = await this.prisma.patientAllergy.findFirst({
      where: { id, clinicalRecord: { clinicId } },
    });
    if (!a) throw new NotFoundException('Allergy not found');
    const data: Prisma.PatientAllergyUncheckedUpdateInput = { updatedById: userId };
    if (input.allergen !== undefined) data.allergen = input.allergen.trim();
    if (input.reaction !== undefined)
      data.reaction = input.reaction?.trim() || null;
    if (input.severity !== undefined) data.severity = input.severity as AllergySeverity;
    if (input.notes !== undefined) data.notes = input.notes?.trim() || null;
    return this.mapAllergy(
      await this.prisma.patientAllergy.update({ where: { id }, data }),
    );
  }

  async archiveAllergy(
    id: string,
    userId: string,
    clinicId: string,
  ): Promise<AllergyPayload> {
    const a = await this.prisma.patientAllergy.findFirst({
      where: { id, clinicalRecord: { clinicId } },
    });
    if (!a) throw new NotFoundException('Allergy not found');
    return this.mapAllergy(
      await this.prisma.patientAllergy.update({
        where: { id },
        data: { isActive: false, archivedAt: new Date(), updatedById: userId },
      }),
    );
  }

  async listAllergies(
    clinicalRecordId: string,
    clinicId: string,
  ): Promise<AllergyPayload[]> {
    const items = await this.prisma.patientAllergy.findMany({
      where: { clinicalRecordId, clinicalRecord: { clinicId } },
      orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
    });
    return items.map((a) => this.mapAllergy(a));
  }

  // ═══ Medications ═══

  async addMedication(
    input: MedicationInput,
    userId: string,
    clinicId: string,
  ): Promise<MedicationPayload> {
    await this.findRecordOrFail(input.clinicalRecordId, clinicId);
    this.validateNotFuture(input.startedAt, 'Medication start date');
    if (
      input.endedAt &&
      input.startedAt &&
      new Date(input.endedAt) < new Date(input.startedAt)
    ) {
      throw new BadRequestException('End date cannot be before start date');
    }
    const norm = input.name.trim().toLowerCase();
    const dup = await this.prisma.patientMedication.findFirst({
      where: {
        clinicalRecordId: input.clinicalRecordId,
        clinicalRecord: { clinicId },
        name: { equals: norm, mode: 'insensitive' },
        isActive: true,
      },
    });
    if (dup)
      throw new ConflictException(
        `Active medication "${input.name}" already exists`,
      );
    const m = await this.prisma.patientMedication.create({
      data: {
        clinicalRecordId: input.clinicalRecordId,
        name: input.name.trim(),
        dosage: input.dosage?.trim() || undefined,
        frequency: input.frequency?.trim() || undefined,
        route: input.route?.trim() || undefined,
        startedAt: input.startedAt || undefined,
        endedAt: input.endedAt || undefined,
        prescribedBy: input.prescribedBy?.trim() || undefined,
        notes: input.notes?.trim() || undefined,
        createdById: userId,
        updatedById: userId,
      },
    });
    return this.mapMedication(m);
  }

  async updateMedication(
    id: string,
    input: UpdateMedicationInput,
    userId: string,
    clinicId: string,
  ): Promise<MedicationPayload> {
    const m = await this.prisma.patientMedication.findFirst({
      where: { id, clinicalRecord: { clinicId } },
    });
    if (!m) throw new NotFoundException('Medication not found');
    const data: Prisma.PatientMedicationUncheckedUpdateInput = { updatedById: userId };
    if (input.name !== undefined) data.name = input.name.trim();
    if (input.dosage !== undefined) data.dosage = input.dosage?.trim() || null;
    if (input.frequency !== undefined)
      data.frequency = input.frequency?.trim() || null;
    if (input.route !== undefined) data.route = input.route?.trim() || null;
    if (input.startedAt !== undefined) {
      this.validateNotFuture(input.startedAt, 'Medication start date');
      data.startedAt = input.startedAt;
    }
    if (input.endedAt !== undefined) {
      data.endedAt = new Date(input.endedAt);
      const start = input.startedAt ? new Date(input.startedAt) : m.startedAt;
      if (start && new Date(input.endedAt) < new Date(start))
        throw new BadRequestException('End date cannot be before start date');
    }
    if (input.prescribedBy !== undefined)
      data.prescribedBy = input.prescribedBy?.trim() || null;
    if (input.notes !== undefined) data.notes = input.notes?.trim() || null;
    return this.mapMedication(
      await this.prisma.patientMedication.update({ where: { id }, data }),
    );
  }

  async endMedication(
    id: string,
    userId: string,
    clinicId: string,
  ): Promise<MedicationPayload> {
    const m = await this.prisma.patientMedication.findFirst({
      where: { id, clinicalRecord: { clinicId } },
    });
    if (!m) throw new NotFoundException('Medication not found');
    return this.mapMedication(
      await this.prisma.patientMedication.update({
        where: { id },
        data: { endedAt: new Date(), updatedById: userId },
      }),
    );
  }

  async archiveMedication(
    id: string,
    userId: string,
    clinicId: string,
  ): Promise<MedicationPayload> {
    const m = await this.prisma.patientMedication.findFirst({
      where: { id, clinicalRecord: { clinicId } },
    });
    if (!m) throw new NotFoundException('Medication not found');
    return this.mapMedication(
      await this.prisma.patientMedication.update({
        where: { id },
        data: { isActive: false, archivedAt: new Date(), updatedById: userId },
      }),
    );
  }

  async listMedications(
    clinicalRecordId: string,
    clinicId: string,
  ): Promise<MedicationPayload[]> {
    const items = await this.prisma.patientMedication.findMany({
      where: { clinicalRecordId, clinicalRecord: { clinicId } },
      orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
    });
    return items.map((m) => this.mapMedication(m));
  }

  // ═══ Odontogram ═══

  async getOdontogram(
    clinicalRecordId: string,
    clinicId: string,
  ): Promise<OdontogramPayload | null> {
    const o = await this.prisma.odontogram.findFirst({
      where: { clinicalRecordId, clinicalRecord: { clinicId } },
      include: { teeth: { where: { isCurrent: true } } },
    });
    if (!o) return null;
    return {
      id: o.id,
      clinicalRecordId: o.clinicalRecordId,
      createdAt: o.createdAt,
      teeth: o.teeth.map((t) => this.mapTooth(t)),
    };
  }

  async updateTooth(
    clinicalRecordId: string,
    input: { toothNumber: number; condition: string; notes?: string },
    userId: string,
    clinicId: string,
  ): Promise<ToothRecordPayload> {
    await this.findRecordOrFail(clinicalRecordId, clinicId);
    const tooth = await this.prisma.$transaction(async (tx) => {
      let odontogram = await tx.odontogram.findFirst({
        where: { clinicalRecordId, clinicalRecord: { clinicId } },
      });
      if (!odontogram) {
        odontogram = await tx.odontogram.create({
          data: { clinicalRecordId, createdById: userId },
        });
      }
      await tx.toothRecord.updateMany({
        where: {
          odontogramId: odontogram.id,
          toothNumber: input.toothNumber,
          isCurrent: true,
        },
        data: { isCurrent: false, supersededAt: new Date() },
      });
      return tx.toothRecord.create({
        data: {
          odontogramId: odontogram.id,
          toothNumber: input.toothNumber,
          condition: input.condition as ToothCondition,
          notes: input.notes?.trim() || undefined,
          createdById: userId,
        },
      });
    });
    return this.mapTooth(tooth);
  }

  async getToothHistory(
    clinicalRecordId: string,
    toothNumber: number,
    clinicId: string,
  ): Promise<ToothRecordPayload[]> {
    const o = await this.prisma.odontogram.findFirst({
      where: { clinicalRecordId, clinicalRecord: { clinicId } },
    });
    if (!o) return [];
    const records = await this.prisma.toothRecord.findMany({
      where: { odontogramId: o.id, toothNumber },
      orderBy: { createdAt: 'desc' },
    });
    return records.map((t) => this.mapTooth(t));
  }

  // ═══ Diagnosis ═══

  async createDiagnosis(
    input: {
      clinicalRecordId: string;
      title: string;
      description?: string;
      toothNumber?: number;
    },
    userId: string,
    clinicId: string,
  ): Promise<DiagnosisPayload> {
    await this.findRecordOrFail(input.clinicalRecordId, clinicId);
    const d = await this.prisma.diagnosis.create({
      data: {
        clinicalRecordId: input.clinicalRecordId,
        title: input.title.trim(),
        description: input.description?.trim() || undefined,
        toothNumber: input.toothNumber || undefined,
        createdById: userId,
        updatedById: userId,
      },
    });
    return this.mapDiagnosis(d);
  }

  async updateDiagnosis(
    id: string,
    input: { title?: string; description?: string; toothNumber?: number },
    userId: string,
    clinicId: string,
  ): Promise<DiagnosisPayload> {
    const d = await this.prisma.diagnosis.findFirst({
      where: { id, clinicalRecord: { clinicId } },
    });
    if (!d) throw new NotFoundException('Diagnosis not found');
    const data: Prisma.DiagnosisUncheckedUpdateInput = { updatedById: userId };
    if (input.title !== undefined) data.title = input.title.trim();
    if (input.description !== undefined)
      data.description = input.description?.trim() || null;
    if (input.toothNumber !== undefined) data.toothNumber = input.toothNumber;
    return this.mapDiagnosis(
      await this.prisma.diagnosis.update({ where: { id }, data }),
    );
  }

  async archiveDiagnosis(
    id: string,
    userId: string,
    clinicId: string,
  ): Promise<DiagnosisPayload> {
    const d = await this.prisma.diagnosis.findFirst({
      where: { id, clinicalRecord: { clinicId } },
    });
    if (!d) throw new NotFoundException('Diagnosis not found');
    return this.mapDiagnosis(
      await this.prisma.diagnosis.update({
        where: { id },
        data: { isActive: false, archivedAt: new Date(), updatedById: userId },
      }),
    );
  }

  async listDiagnoses(
    clinicalRecordId: string,
    clinicId: string,
  ): Promise<DiagnosisPayload[]> {
    const items = await this.prisma.diagnosis.findMany({
      where: { clinicalRecordId, clinicalRecord: { clinicId } },
      orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
    });
    return items.map((d) => this.mapDiagnosis(d));
  }

  // ═══ Clinical Notes ═══

  async createNote(
    input: CreateClinicalNoteInput,
    userId: string,
    clinicId: string,
  ): Promise<ClinicalNotePayload> {
    await this.findRecordOrFail(input.clinicalRecordId, clinicId);
    if (input.appointmentId) {
      const appt = await this.prisma.appointment.findFirst({
        where: { id: input.appointmentId, clinicId },
        include: { patient: true },
      });
      if (!appt) throw new BadRequestException('Appointment not found');
      const rec = await this.prisma.clinicalRecord.findFirst({
        where: { id: input.clinicalRecordId, clinicId },
      });
      if (rec && appt.patientId !== rec.patientId)
        throw new BadRequestException(
          'Appointment belongs to a different patient',
        );
    }
    const n = await this.prisma.clinicalNote.create({
      data: {
        clinicalRecordId: input.clinicalRecordId,
        appointmentId: input.appointmentId || undefined,
        authorId: userId,
        noteType: (input.noteType as ClinicalNoteType) || 'GENERAL',
        subjective: input.subjective?.trim() || undefined,
        objective: input.objective?.trim() || undefined,
        assessment: input.assessment?.trim() || undefined,
        plan: input.plan?.trim() || undefined,
        generalNote: input.generalNote?.trim() || undefined,
        createdById: userId,
        updatedById: userId,
      },
    });
    await this.audit(
      userId,
      'CLINICAL_NOTE_CREATED',
      'ClinicalNote',
      n.id,
      undefined,
      clinicId,
    );
    return this.mapNote(n);
  }

  async updateNote(
    id: string,
    input: UpdateClinicalNoteInput,
    userId: string,
    clinicId: string,
  ): Promise<ClinicalNotePayload> {
    const n = await this.prisma.clinicalNote.findFirst({
      where: { id, clinicalRecord: { clinicId } },
    });
    if (!n) throw new NotFoundException('Note not found');
    if (n.status === 'ARCHIVED')
      throw new BadRequestException('Cannot update archived note');
    const data: Prisma.ClinicalNoteUncheckedUpdateInput = { updatedById: userId };
    if (input.noteType !== undefined) data.noteType = input.noteType as ClinicalNoteType;
    if (input.subjective !== undefined)
      data.subjective = input.subjective?.trim() || null;
    if (input.objective !== undefined)
      data.objective = input.objective?.trim() || null;
    if (input.assessment !== undefined)
      data.assessment = input.assessment?.trim() || null;
    if (input.plan !== undefined) data.plan = input.plan?.trim() || null;
    if (input.generalNote !== undefined)
      data.generalNote = input.generalNote?.trim() || null;
    return this.mapNote(
      await this.prisma.clinicalNote.update({ where: { id }, data }),
    );
  }

  async finalizeNote(
    id: string,
    userId: string,
    clinicId: string,
  ): Promise<ClinicalNotePayload> {
    const n = await this.prisma.clinicalNote.findFirst({
      where: { id, clinicalRecord: { clinicId } },
    });
    if (!n) throw new NotFoundException('Note not found');
    if (n.status !== 'DRAFT')
      throw new BadRequestException('Only draft notes can be finalized');
    const fn = await this.prisma.clinicalNote.update({
      where: { id },
      data: { status: 'FINAL', updatedById: userId },
    });
    await this.audit(
      userId,
      'CLINICAL_NOTE_FINALIZED',
      'ClinicalNote',
      id,
      undefined,
      clinicId,
    );
    return this.mapNote(fn);
  }

  async amendNote(
    id: string,
    input: AmendClinicalNoteInput,
    userId: string,
    clinicId: string,
  ): Promise<ClinicalNotePayload> {
    const n = await this.prisma.clinicalNote.findFirst({
      where: { id, clinicalRecord: { clinicId } },
    });
    if (!n) throw new NotFoundException('Note not found');
    if (n.status !== 'FINAL')
      throw new BadRequestException('Only finalized notes can be amended');
    const data: Prisma.ClinicalNoteUncheckedUpdateInput = {
      status: 'AMENDED',
      amendedAt: new Date(),
      amendmentReason: input.reason?.trim(),
      updatedById: userId,
    };
    if (input.subjective !== undefined)
      data.subjective = input.subjective?.trim() || null;
    if (input.objective !== undefined)
      data.objective = input.objective?.trim() || null;
    if (input.assessment !== undefined)
      data.assessment = input.assessment?.trim() || null;
    if (input.plan !== undefined) data.plan = input.plan?.trim() || null;
    if (input.generalNote !== undefined)
      data.generalNote = input.generalNote?.trim() || null;
    const an = await this.prisma.clinicalNote.update({ where: { id }, data });
    await this.audit(
      userId,
      'CLINICAL_NOTE_AMENDED',
      'ClinicalNote',
      id,
      { reason: input.reason },
      clinicId,
    );
    return this.mapNote(an);
  }

  async archiveNote(
    id: string,
    userId: string,
    clinicId: string,
  ): Promise<ClinicalNotePayload> {
    const n = await this.prisma.clinicalNote.findFirst({
      where: { id, clinicalRecord: { clinicId } },
    });
    if (!n) throw new NotFoundException('Note not found');
    const an = await this.prisma.clinicalNote.update({
      where: { id },
      data: { status: 'ARCHIVED', archivedAt: new Date(), updatedById: userId },
    });
    await this.audit(
      userId,
      'CLINICAL_INFO_ARCHIVED',
      'ClinicalNote',
      id,
      undefined,
      clinicId,
    );
    return this.mapNote(an);
  }

  async listNotes(
    clinicalRecordId: string,
    clinicId: string,
  ): Promise<ClinicalNotePayload[]> {
    const items = await this.prisma.clinicalNote.findMany({
      where: {
        clinicalRecordId,
        clinicalRecord: { clinicId },
        status: { not: 'ARCHIVED' },
      },
      orderBy: { createdAt: 'desc' },
    });
    return items.map((n) => this.mapNote(n));
  }

  async findNoteById(id: string, clinicId: string): Promise<ClinicalNotePayload> {
    const n = await this.prisma.clinicalNote.findFirst({
      where: { id, clinicalRecord: { clinicId } },
    });
    if (!n) throw new NotFoundException('Note not found');
    return this.mapNote(n);
  }

  private mapNote(n: ClinicalNoteModel): ClinicalNotePayload {
    return {
      id: n.id,
      clinicalRecordId: n.clinicalRecordId,
      appointmentId: n.appointmentId ?? undefined,
      authorId: n.authorId,
      noteType: n.noteType as ClinicalNoteTypeGQL,
      subjective: n.subjective ?? undefined,
      objective: n.objective ?? undefined,
      assessment: n.assessment ?? undefined,
      plan: n.plan ?? undefined,
      generalNote: n.generalNote ?? undefined,
      status: n.status as ClinicalNoteStatusGQL,
      amendedAt: n.amendedAt ?? undefined,
      amendmentReason: n.amendmentReason ?? undefined,
      archivedAt: n.archivedAt ?? undefined,
      createdById: n.createdById,
      updatedById: n.updatedById ?? undefined,
      createdAt: n.createdAt,
      updatedAt: n.updatedAt,
    };
  }

  // ═══ Audit ═══

  private async audit(
    userId: string,
    action: string,
    resourceType: string,
    resourceId: string,
    meta?: Prisma.InputJsonValue,
    clinicId?: string | null,
  ) {
    try {
      await this.prisma.auditLog.create({
        data: {
          userId,
          clinicId: clinicId ?? undefined,
          action: action as AuditAction,
          resourceType,
          resourceId,
          metadata: meta || undefined,
        },
      });
    } catch (err) {
      this.logger.error('Audit log write failed', String(err));
      /* audit failure must not break the operation */
    }
  }

  // ═══ Helpers ═══

  async getTimeline(patientId: string, filter?: ClinicalTimelineFilterInput, clinicId?: string): Promise<ClinicalTimelineEventPayload[]> {
    const patient = await this.prisma.patient.findFirst({
      where: { id: patientId, ...(clinicId ? { clinicId } : {}) },
    });
    if (!patient || patient.deletedAt)
      throw new NotFoundException('Patient not found');
    const cr = await this.prisma.clinicalRecord.findFirst({
      where: { patientId, ...(clinicId ? { clinicId } : {}) },
      select: { id: true },
    });
    const crId = cr?.id;

    const events: ClinicalTimelineEventPayload[] = [];

    // Appointments (completed)
    if (!filter?.eventTypes || filter.eventTypes.includes('APPOINTMENT')) {
      const appts = await this.prisma.appointment.findMany({
        where: {
          patientId,
          clinicId,
          status: 'COMPLETED',
          ...(filter?.startDate || filter?.endDate
            ? { startAt: { gte: filter.startDate, lte: filter.endDate } }
            : {}),
        },
        include: {
          staff: {
            include: { user: { select: { firstName: true, lastName: true } } },
          },
        },
        orderBy: { startAt: 'desc' },
        take: filter?.take || 50,
        skip: filter?.skip || 0,
      });
      for (const a of appts) {
        events.push({
          id: a.id,
          eventType: 'APPOINTMENT',
          date: a.startAt,
          title: `Appointment with ${a.staff.user?.firstName || 'Staff'} ${a.staff.user?.lastName || ''}`,
          summary: a.reason || a.notes || undefined,
          authorName:
            `${a.staff.user?.firstName || ''} ${a.staff.user?.lastName || ''}`.trim() ||
            undefined,
          appointmentId: a.id,
        });
      }
    }

    // Clinical Notes
    if (crId && (!filter?.eventTypes || filter.eventTypes.includes('NOTE'))) {
      const notes = await this.prisma.clinicalNote.findMany({
        where: {
          clinicalRecordId: crId,
          status: { in: ['FINAL', 'AMENDED'] },
          ...(filter?.startDate || filter?.endDate
            ? { createdAt: { gte: filter.startDate, lte: filter.endDate } }
            : {}),
        },
        orderBy: { createdAt: 'desc' },
        take: filter?.take || 50,
        skip: filter?.skip || 0,
      });
      for (const n of notes) {
        events.push({
          id: n.id,
          eventType: 'NOTE',
          date: n.createdAt,
          title: `Clinical Note — ${n.noteType}`,
          summary:
            n.subjective ||
            n.objective ||
            n.assessment ||
            n.generalNote ||
            undefined,
          authorName: undefined,
          appointmentId: n.appointmentId ?? undefined,
        });
      }
    }

    // Diagnoses
    if (
      crId &&
      (!filter?.eventTypes || filter.eventTypes.includes('DIAGNOSIS'))
    ) {
      const diags = await this.prisma.diagnosis.findMany({
        where: {
          clinicalRecordId: crId,
          ...(filter?.startDate || filter?.endDate
            ? { createdAt: { gte: filter.startDate, lte: filter.endDate } }
            : {}),
        },
        orderBy: { createdAt: 'desc' },
        take: filter?.take || 50,
        skip: filter?.skip || 0,
      });
      for (const d of diags) {
        events.push({
          id: d.id,
          eventType: 'DIAGNOSIS',
          date: d.createdAt,
          title: `Diagnosis: ${d.title}${d.toothNumber ? ` (#${d.toothNumber})` : ''}`,
          summary: d.description || undefined,
          authorName: undefined,
          appointmentId: undefined,
        });
      }
    }

    // Tooth changes (from tooth record history)
    if (
      crId &&
      (!filter?.eventTypes || filter.eventTypes.includes('ODONTOGRAM'))
    ) {
      const o = await this.prisma.odontogram.findUnique({
        where: { clinicalRecordId: crId },
        select: { id: true },
      });
      if (o) {
        const teeth = await this.prisma.toothRecord.findMany({
          where: {
            odontogramId: o.id,
            ...(filter?.startDate || filter?.endDate
              ? { createdAt: { gte: filter.startDate, lte: filter.endDate } }
              : {}),
          },
          orderBy: { createdAt: 'desc' },
          take: filter?.take || 50,
          skip: filter?.skip || 0,
        });
        for (const t of teeth) {
          events.push({
            id: t.id,
            eventType: 'ODONTOGRAM',
            date: t.createdAt,
            title: `Tooth #${t.toothNumber} — ${t.condition}`,
            summary: t.notes || undefined,
            authorName: undefined,
            appointmentId: undefined,
          });
        }
      }
    }

    // Allergies
    if (
      crId &&
      (!filter?.eventTypes || filter.eventTypes.includes('ALLERGY'))
    ) {
      const allergies = await this.prisma.patientAllergy.findMany({
        where: {
          clinicalRecordId: crId,
          ...(filter?.startDate || filter?.endDate
            ? { createdAt: { gte: filter.startDate, lte: filter.endDate } }
            : {}),
        },
        orderBy: { createdAt: 'desc' },
        take: filter?.take || 50,
        skip: filter?.skip || 0,
      });
      for (const al of allergies) {
        events.push({
          id: al.id,
          eventType: 'ALLERGY',
          date: al.createdAt,
          title: `Allergy: ${al.allergen} (${al.severity})`,
          summary: al.reaction || undefined,
          authorName: undefined,
          appointmentId: undefined,
        });
      }
    }

    // Medications
    if (
      crId &&
      (!filter?.eventTypes || filter.eventTypes.includes('MEDICATION'))
    ) {
      const meds = await this.prisma.patientMedication.findMany({
        where: {
          clinicalRecordId: crId,
          ...(filter?.startDate || filter?.endDate
            ? { createdAt: { gte: filter.startDate, lte: filter.endDate } }
            : {}),
        },
        orderBy: { createdAt: 'desc' },
        take: filter?.take || 50,
        skip: filter?.skip || 0,
      });
      for (const m of meds) {
        events.push({
          id: m.id,
          eventType: 'MEDICATION',
          date: m.createdAt,
          title: `Medication: ${m.name}`,
          summary: m.dosage
            ? `${m.dosage} ${m.frequency || ''}`.trim() || undefined
            : undefined,
          authorName: undefined,
          appointmentId: undefined,
        });
      }
    }

    // Medical History
    if (
      crId &&
      (!filter?.eventTypes || filter.eventTypes.includes('HISTORY'))
    ) {
      const histories = await this.prisma.medicalHistoryEntry.findMany({
        where: {
          clinicalRecordId: crId,
          ...(filter?.startDate || filter?.endDate
            ? { createdAt: { gte: filter.startDate, lte: filter.endDate } }
            : {}),
        },
        orderBy: { createdAt: 'desc' },
        take: filter?.take || 50,
        skip: filter?.skip || 0,
      });
      for (const h of histories) {
        events.push({
          id: h.id,
          eventType: 'HISTORY',
          date: h.createdAt,
          title: `Medical History: ${h.condition}`,
          summary: h.description || undefined,
          authorName: undefined,
          appointmentId: undefined,
        });
      }
    }

    // Sort by date desc, limit
    events.sort(
      (a, b) =>
        new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
    return events.slice(0, filter?.take || 50);
  }

  // ═══ Mappers ═══

  private mapTooth(t: ToothRecordModel): ToothRecordPayload {
    return {
      id: t.id,
      toothNumber: t.toothNumber,
      condition: t.condition as ToothConditionGQL,
      notes: t.notes ?? undefined,
      isCurrent: t.isCurrent,
      createdById: t.createdById,
      createdAt: t.createdAt,
    };
  }
  private mapDiagnosis(d: DiagnosisModel) {
    return {
      id: d.id,
      clinicalRecordId: d.clinicalRecordId,
      title: d.title,
      description: d.description ?? undefined,
      toothNumber: d.toothNumber ?? undefined,
      isActive: d.isActive,
      createdById: d.createdById,
      updatedById: d.updatedById ?? undefined,
      resolvedAt: d.resolvedAt ?? undefined,
      archivedAt: d.archivedAt ?? undefined,
      createdAt: d.createdAt,
      updatedAt: d.updatedAt,
    };
  }

  // ═══ Helpers ═══

  private async findRecordOrFail(id: string, clinicId?: string) {
    const r = await this.prisma.clinicalRecord.findFirst({
      where: { id, ...(clinicId ? { clinicId } : {}) },
    });
    if (!r) throw new NotFoundException('Clinical record not found');
    return r;
  }

  private validateNotFuture(
    value: Date | string | null | undefined,
    fieldName: string,
  ): void {
    if (!value) return;
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime()))
      throw new BadRequestException(`${fieldName} is invalid`);
    if (date.toISOString().slice(0, 10) > new Date().toISOString().slice(0, 10))
      throw new BadRequestException(`${fieldName} cannot be in the future`);
  }

  private calcAge(dob: Date): number {
    const t = new Date(),
      b = new Date(dob);
    let a = t.getFullYear() - b.getFullYear();
    const m = t.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && t.getDate() < b.getDate())) a--;
    return a;
  }

  private mapRecord(r: ClinicalRecordModel): ClinicalRecordPayload {
    return {
      id: r.id,
      patientId: r.patientId,
      status: r.status as GQLClinicalRecordStatus,
      bloodType: r.bloodType ?? undefined,
      generalNotes: r.generalNotes ?? undefined,
      createdById: r.createdById,
      updatedById: r.updatedById ?? undefined,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  }

  private mapHistory(h: MedicalHistoryEntryModel): MedicalHistoryPayload {
    return {
      id: h.id,
      clinicalRecordId: h.clinicalRecordId,
      condition: h.condition,
      description: h.description ?? undefined,
      diagnosedAt: h.diagnosedAt ?? undefined,
      isActive: h.isActive,
      createdById: h.createdById,
      updatedById: h.updatedById ?? undefined,
      archivedAt: h.archivedAt ?? undefined,
      createdAt: h.createdAt,
      updatedAt: h.updatedAt,
    };
  }

  private mapAllergy(a: PatientAllergyModel): AllergyPayload {
    return {
      id: a.id,
      clinicalRecordId: a.clinicalRecordId,
      allergen: a.allergen,
      reaction: a.reaction ?? undefined,
      severity: a.severity as AllergySeverityGQL,
      notes: a.notes ?? undefined,
      isActive: a.isActive,
      createdById: a.createdById,
      updatedById: a.updatedById ?? undefined,
      archivedAt: a.archivedAt ?? undefined,
      createdAt: a.createdAt,
      updatedAt: a.updatedAt,
    };
  }

  private mapMedication(m: PatientMedicationModel): MedicationPayload {
    return {
      id: m.id,
      clinicalRecordId: m.clinicalRecordId,
      name: m.name,
      dosage: m.dosage ?? undefined,
      frequency: m.frequency ?? undefined,
      route: m.route ?? undefined,
      startedAt: m.startedAt ?? undefined,
      endedAt: m.endedAt ?? undefined,
      prescribedBy: m.prescribedBy ?? undefined,
      notes: m.notes ?? undefined,
      isActive: m.isActive,
      createdById: m.createdById,
      updatedById: m.updatedById ?? undefined,
      archivedAt: m.archivedAt ?? undefined,
      createdAt: m.createdAt,
      updatedAt: m.updatedAt,
    };
  }
}
