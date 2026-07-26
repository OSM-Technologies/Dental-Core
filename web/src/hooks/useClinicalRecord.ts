import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';

// ── Types ──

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

interface OdontogramPayload {
  id: string;
  teeth: ToothData[];
}

interface DiagnosisItem {
  id: string;
  clinicalRecordId: string;
  title: string;
  description?: string | null;
  toothNumber?: number | null;
  isActive: boolean;
  createdAt: string;
}

interface ClinicalNoteItem {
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

interface TimelineEvent {
  id: string;
  eventType: string;
  date: string;
  title: string;
  summary?: string | null;
  authorName: string;
  appointmentId?: string | null;
}

interface SummaryQueryData { patientClinicalSummary: PatientClinicalSummary }
interface RecordQueryData { clinicalRecordByPatientId: ClinicalRecord }
interface HistoryQueryData { medicalHistoryByPatient: MedicalHistoryItem[] }
interface AllergiesQueryData { allergiesByPatient: AllergyItem[] }
interface MedicationsQueryData { medicationsByPatient: MedicationItem[] }
interface OdontogramQueryData { odontogramByPatient: OdontogramPayload }
interface DiagnosesQueryData { diagnosesByPatient: DiagnosisItem[] }
interface NotesQueryData { clinicalNotesByPatient: ClinicalNoteItem[] }
interface TimelineQueryData { clinicalTimeline: TimelineEvent[] }

interface NoteInput {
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

const SUMMARY_QUERY = gql`
  query PatientClinicalSummary($patientId: String!) {
    patientClinicalSummary(patientId: $patientId) {
      patientId patientName age gender phone email emergencyContact
      allergies medications conditions lastVisit nextAppointment recordStatus lastUpdated
    }
  }
`;

const RECORD_QUERY = gql`
  query ClinicalRecordByPatientId($patientId: String!) {
    clinicalRecordByPatientId(patientId: $patientId) {
      id patientId status bloodType generalNotes createdById updatedById createdAt updatedAt
    }
  }
`;

const HISTORY_QUERY = gql`
  query MedicalHistory($clinicalRecordId: String!) {
    medicalHistoryByPatient(clinicalRecordId: $clinicalRecordId) {
      id clinicalRecordId condition description diagnosedAt isActive createdById archivedAt createdAt updatedAt
    }
  }
`;

const ALLERGIES_QUERY = gql`
  query Allergies($clinicalRecordId: String!) {
    allergiesByPatient(clinicalRecordId: $clinicalRecordId) {
      id clinicalRecordId allergen reaction severity notes isActive createdById archivedAt createdAt updatedAt
    }
  }
`;

const MEDICATIONS_QUERY = gql`
  query Medications($clinicalRecordId: String!) {
    medicationsByPatient(clinicalRecordId: $clinicalRecordId) {
      id clinicalRecordId name dosage frequency route startedAt endedAt prescribedBy notes isActive createdAt updatedAt
    }
  }
`;

// ── Mutations ──

const CREATE_RECORD = gql`mutation CreateRecord($input: CreateClinicalRecordInput!) { createClinicalRecord(input: $input) { id patientId status } }`;
const ADD_HISTORY = gql`mutation AddHistory($input: MedicalHistoryInput!) { addMedicalHistoryEntry(input: $input) { id condition isActive } }`;
const ARCHIVE_HISTORY = gql`mutation ArchiveHistory($id: String!) { archiveMedicalHistoryEntry(id: $id) { id isActive } }`;

const ADD_ALLERGY = gql`mutation AddAllergy($input: AllergyInput!) { addPatientAllergy(input: $input) { id allergen severity isActive } }`;
const ARCHIVE_ALLERGY = gql`mutation ArchiveAllergy($id: String!) { archivePatientAllergy(id: $id) { id isActive } }`;

const ADD_MEDICATION = gql`mutation AddMedication($input: MedicationInput!) { addPatientMedication(input: $input) { id name isActive } }`;
const END_MEDICATION = gql`mutation EndMedication($id: String!) { endPatientMedication(id: $id) { id endedAt } }`;
const ARCHIVE_MEDICATION = gql`mutation ArchiveMedication($id: String!) { archivePatientMedication(id: $id) { id isActive } }`;

const ODONTOGRAM_QUERY = gql`
  query Odontogram($clinicalRecordId: String!) {
    odontogramByPatient(clinicalRecordId: $clinicalRecordId) { id teeth { id toothNumber condition notes isCurrent createdById createdAt } }
  }
`;
const UPDATE_TOOTH = gql`mutation UpdateTooth($clinicalRecordId: String!, $input: UpdateToothInput!) { updateToothRecord(clinicalRecordId: $clinicalRecordId, input: $input) { id toothNumber condition notes } }`;

const DIAGNOSES_QUERY = gql`
  query Diagnoses($clinicalRecordId: String!) {
    diagnosesByPatient(clinicalRecordId: $clinicalRecordId) { id clinicalRecordId title description toothNumber isActive createdAt }
  }
`;
const CREATE_DIAGNOSIS = gql`mutation CreateDiagnosis($input: CreateDiagnosisInput!) { createDiagnosis(input: $input) { id title isActive } }`;
const ARCHIVE_DIAGNOSIS = gql`mutation ArchiveDiagnosis($id: String!) { archiveDiagnosis(id: $id) { id isActive } }`;

const NOTES_QUERY = gql`query Notes($clinicalRecordId: String!) { clinicalNotesByPatient(clinicalRecordId: $clinicalRecordId) { id clinicalRecordId appointmentId authorId noteType subjective objective assessment plan generalNote status amendedAt amendmentReason createdAt } }`;
const CREATE_NOTE = gql`mutation CreateNote($input: CreateClinicalNoteInput!) { createClinicalNote(input: $input) { id noteType status } }`;
const FINALIZE_NOTE = gql`mutation FinalizeNote($id: String!) { finalizeClinicalNote(id: $id) { id status } }`;
const ARCHIVE_NOTE = gql`mutation ArchiveNote($id: String!) { archiveClinicalNote(id: $id) { id status } }`;

const TIMELINE_QUERY = gql`query Timeline($patientId: String!, $filter: ClinicalTimelineFilterInput) { clinicalTimeline(patientId: $patientId, filter: $filter) { id eventType date title summary authorName appointmentId } }`;

// ── Hook ──

export function useClinicalRecord(patientId: string) {
  const summary = useQuery<SummaryQueryData>(SUMMARY_QUERY, { variables: { patientId } });
  const record = useQuery<RecordQueryData>(RECORD_QUERY, { variables: { patientId } });

  const summaryData: PatientClinicalSummary | null = summary.data?.patientClinicalSummary || null;
  const recordData: ClinicalRecord | null = record.data?.clinicalRecordByPatientId || null;
  const clinicalRecordId = recordData?.id;

  const history = useQuery<HistoryQueryData>(HISTORY_QUERY, { variables: { clinicalRecordId: clinicalRecordId || '' }, skip: !clinicalRecordId });
  const allergies = useQuery<AllergiesQueryData>(ALLERGIES_QUERY, { variables: { clinicalRecordId: clinicalRecordId || '' }, skip: !clinicalRecordId });
  const medications = useQuery<MedicationsQueryData>(MEDICATIONS_QUERY, { variables: { clinicalRecordId: clinicalRecordId || '' }, skip: !clinicalRecordId });

  const [addHistory] = useMutation(ADD_HISTORY);
  const [archiveHistory] = useMutation(ARCHIVE_HISTORY);
  const [addAllergy] = useMutation(ADD_ALLERGY);
  const [archiveAllergy] = useMutation(ARCHIVE_ALLERGY);
  const [addMedication] = useMutation(ADD_MEDICATION);
  const [endMedication] = useMutation(END_MEDICATION);
  const [archiveMedication] = useMutation(ARCHIVE_MEDICATION);

  const odontogram = useQuery<OdontogramQueryData>(ODONTOGRAM_QUERY, { variables: { clinicalRecordId: clinicalRecordId || '' }, skip: !clinicalRecordId });
  const [updateTooth] = useMutation(UPDATE_TOOTH);
  const diagnoses = useQuery<DiagnosesQueryData>(DIAGNOSES_QUERY, { variables: { clinicalRecordId: clinicalRecordId || '' }, skip: !clinicalRecordId });
  const [createDiagnosis] = useMutation(CREATE_DIAGNOSIS);
  const [archiveDiagnosis] = useMutation(ARCHIVE_DIAGNOSIS);

  const notesQuery = useQuery<NotesQueryData>(NOTES_QUERY, { variables: { clinicalRecordId: clinicalRecordId || '' }, skip: !clinicalRecordId });
  const [createNote] = useMutation(CREATE_NOTE);
  const [finalizeNote] = useMutation(FINALIZE_NOTE);
  const [archiveNote] = useMutation(ARCHIVE_NOTE);

  const timeline = useQuery<TimelineQueryData>(TIMELINE_QUERY, { variables: { patientId } });

  const refetchAll = () => {
    summary.refetch(); record.refetch(); history.refetch(); allergies.refetch(); medications.refetch();
    odontogram.refetch(); diagnoses.refetch(); notesQuery.refetch(); timeline.refetch();
  };

  const historyItems: MedicalHistoryItem[] = history.data?.medicalHistoryByPatient || [];
  const allergyItems: AllergyItem[] = allergies.data?.allergiesByPatient || [];
  const medicationItems: MedicationItem[] = medications.data?.medicationsByPatient || [];
  const toothData = odontogram.data?.odontogramByPatient?.teeth || [];
  const diagnosisItems = diagnoses.data?.diagnosesByPatient || [];
  const noteItems = notesQuery.data?.clinicalNotesByPatient || [];
  const timelineEvents = timeline.data?.clinicalTimeline || [];

  const [createRecord] = useMutation(CREATE_RECORD);

  const create = (input: { patientId: string; bloodType?: string; generalNotes?: string }) =>
    createRecord({ variables: { input } }).then(() => refetchAll());

  const addHistoryItem = (input: { clinicalRecordId: string; condition: string; description?: string; diagnosedAt?: string }) =>
    addHistory({ variables: { input } }).then(() => { history.refetch(); summary.refetch(); });

  const archiveHistoryItem = (id: string) => archiveHistory({ variables: { id } }).then(refetchAll);
  const addAllergyItem = (input: { clinicalRecordId: string; allergen: string; reaction?: string; severity?: string; notes?: string }) =>
    addAllergy({ variables: { input } }).then(() => { allergies.refetch(); summary.refetch(); });
  const archiveAllergyItem = (id: string) => archiveAllergy({ variables: { id } }).then(refetchAll);
  const addMedicationItem = (input: { clinicalRecordId: string; name: string; dosage?: string; frequency?: string; route?: string; startedAt?: string; notes?: string }) =>
    addMedication({ variables: { input } }).then(() => { medications.refetch(); summary.refetch(); });
  const endMedicationItem = (id: string) => endMedication({ variables: { id } }).then(refetchAll);
  const archiveMedicationItem = (id: string) => archiveMedication({ variables: { id } }).then(refetchAll);
  const updateToothRecord = (clinicalRecordId: string, input: { toothNumber: number; condition: string; notes?: string }) =>
    updateTooth({ variables: { clinicalRecordId, input } }).then(() => odontogram.refetch());
  const addDiagnosis = (input: { clinicalRecordId: string; title: string; description?: string; toothNumber?: number }) =>
    createDiagnosis({ variables: { input } }).then(() => diagnoses.refetch());
  const archiveDiagnosisItem = (id: string) => archiveDiagnosis({ variables: { id } }).then(() => diagnoses.refetch());
  const addNote = (input: NoteInput) => createNote({ variables: { input } }).then(() => notesQuery.refetch());
  const finalizeNoteItem = (id: string) => finalizeNote({ variables: { id } }).then(() => notesQuery.refetch());
  const archiveNoteItem = (id: string) => archiveNote({ variables: { id } }).then(() => notesQuery.refetch());

  return {
    summary: summaryData, record: recordData,
    historyItems, allergyItems, medicationItems,
    loading: summary.loading || record.loading,
    error: summary.error?.message || record.error?.message || null,
    create, addHistoryItem, archiveHistoryItem,
    addAllergyItem, archiveAllergyItem,
    addMedicationItem, endMedicationItem, archiveMedicationItem,
    toothData, diagnosisItems, updateToothRecord, addDiagnosis, archiveDiagnosisItem,
    noteItems, addNote, finalizeNoteItem, archiveNoteItem,
    timelineEvents,
    refetch: refetchAll,
  };
}
