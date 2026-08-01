import { useClinicalSummary } from './clinical-record/useClinicalSummary';
import { useMedicalHistory } from './clinical-record/useMedicalHistory';
import { useAllergies } from './clinical-record/useAllergies';
import { useMedications } from './clinical-record/useMedications';
import { useOdontogram } from './clinical-record/useOdontogram';
import { useDiagnoses } from './clinical-record/useDiagnoses';
import { useClinicalNotes } from './clinical-record/useClinicalNotes';
import { useTimeline } from './clinical-record/useTimeline';

export interface ClinicalRecord {
  id: string; patientId: string; status: 'ACTIVE' | 'ARCHIVED';
  bloodType?: string | null; generalNotes?: string | null;
  createdById: string; updatedById?: string | null;
  createdAt: string; updatedAt: string;
}

export interface PatientClinicalSummary {
  patientId: string; patientName: string; age?: number | null;
  gender?: string | null; phone?: string | null; email?: string | null;
  emergencyContact?: string | null;
  allergies?: string[] | null; medications?: string[] | null; conditions?: string[] | null;
  lastVisit?: string | null; nextAppointment?: string | null;
  recordStatus?: 'ACTIVE' | 'ARCHIVED' | null; lastUpdated?: string | null;
}

export interface MedicalHistoryItem {
  id: string; clinicalRecordId: string; condition: string;
  description?: string | null; diagnosedAt?: string | null;
  isActive: boolean; createdById: string; updatedById?: string | null;
  archivedAt?: string | null; createdAt: string; updatedAt: string;
}

export interface AllergyItem {
  id: string; clinicalRecordId: string; allergen: string;
  reaction?: string | null; severity: 'MILD' | 'MODERATE' | 'SEVERE' | 'UNKNOWN';
  notes?: string | null; isActive: boolean;
  createdById: string; updatedById?: string | null;
  archivedAt?: string | null; createdAt: string; updatedAt: string;
}

export interface MedicationItem {
  id: string; clinicalRecordId: string; name: string;
  dosage?: string | null; frequency?: string | null; route?: string | null;
  startedAt?: string | null; endedAt?: string | null;
  prescribedBy?: string | null; notes?: string | null;
  isActive: boolean; createdById: string; updatedById?: string | null;
  archivedAt?: string | null; createdAt: string; updatedAt: string;
}

export interface ToothData {
  id: string;
  toothNumber: number;
  condition: string;
  notes?: string | null;
  isCurrent: boolean;
  createdById: string;
  createdAt: string;
}

export interface OdontogramPayload {
  id: string;
  teeth: ToothData[];
}

export interface DiagnosisItem {
  id: string;
  clinicalRecordId: string;
  title: string;
  description?: string | null;
  toothNumber?: number | null;
  isActive: boolean;
  createdAt: string;
}

export interface ClinicalNoteItem {
  id: string;
  clinicalRecordId: string;
  appointmentId?: string | null;
  authorId: string;
  noteType: string;
  subjective?: string | null;
  objective?: string | null;
  assessment?: string | null;
  plan?: string | null;
  generalNote?: string | null;
  status: string;
  amendedAt?: string | null;
  amendmentReason?: string | null;
  createdAt: string;
}

export interface NoteInput {
  clinicalRecordId?: string;
  appointmentId?: string;
  authorId?: string;
  noteType?: string;
  subjective?: string;
  objective?: string;
  assessment?: string;
  plan?: string;
  generalNote?: string;
}

export interface TimelineEvent {
  id: string;
  eventType: string;
  date: string;
  title: string;
  summary?: string | null;
  authorName: string;
  appointmentId?: string | null;
}

export function useClinicalRecord(patientId: string) {
  const summaryHook = useClinicalSummary(patientId);
  const clinicalRecordId = summaryHook.record?.id;

  const history = useMedicalHistory(clinicalRecordId);
  const allergies = useAllergies(clinicalRecordId);
  const medications = useMedications(clinicalRecordId);
  const odontogram = useOdontogram(clinicalRecordId);
  const diagnoses = useDiagnoses(clinicalRecordId);
  const notes = useClinicalNotes(clinicalRecordId);
  const timeline = useTimeline(patientId);

  const refetchAll = () => {
    summaryHook.refetch();
    history.refetch();
    allergies.refetch();
    medications.refetch();
    odontogram.refetch();
    diagnoses.refetch();
    notes.refetch();
    timeline.refetch();
  };

  return {
    summary: summaryHook.summary,
    record: summaryHook.record,
    clinicalRecordId,
    loading: summaryHook.loading,
    error: summaryHook.error,
    create: summaryHook.create,
    historyItems: history.items,
    historyLoading: history.loading,
    historyError: history.error,
    allergyItems: allergies.items,
    allergiesLoading: allergies.loading,
    allergiesError: allergies.error,
    medicationItems: medications.items,
    medicationsLoading: medications.loading,
    medicationsError: medications.error,
    toothData: odontogram.teeth,
    odontogramLoading: odontogram.loading,
    odontogramError: odontogram.error,
    diagnosisItems: diagnoses.items,
    diagnosesLoading: diagnoses.loading,
    diagnosesError: diagnoses.error,
    noteItems: notes.items,
    notesLoading: notes.loading,
    notesError: notes.error,
    timelineEvents: timeline.events,
    timelineLoading: timeline.loading,
    timelineError: timeline.error,
    addHistoryItem: history.add,
    archiveHistoryItem: history.archive,
    addAllergyItem: allergies.add,
    archiveAllergyItem: allergies.archive,
    addMedicationItem: medications.add,
    endMedicationItem: medications.end,
    archiveMedicationItem: medications.archive,
    updateToothRecord: odontogram.updateTooth,
    addDiagnosis: diagnoses.add,
    archiveDiagnosisItem: diagnoses.archive,
    addNote: notes.add,
    finalizeNoteItem: notes.finalize,
    archiveNoteItem: notes.archive,
    refetch: refetchAll,
  };
}
