import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';
import { notifySuccess } from '@/lib/toast';
import type { ClinicalRecord, PatientClinicalSummary } from '../useClinicalRecord';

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

const CREATE_RECORD = gql`mutation CreateRecord($input: CreateClinicalRecordInput!) {
  createClinicalRecord(input: $input) { id patientId status }
}`;

interface SummaryQueryData { patientClinicalSummary: PatientClinicalSummary }
interface RecordQueryData { clinicalRecordByPatientId: ClinicalRecord | null }

export function useClinicalSummary(patientId: string) {
  const summary = useQuery<SummaryQueryData>(SUMMARY_QUERY, {
    variables: { patientId },
    skip: !patientId,
  });
  const record = useQuery<RecordQueryData>(RECORD_QUERY, {
    variables: { patientId },
    skip: !patientId,
  });

  const [createRecord] = useMutation(CREATE_RECORD);

  const refetchBoth = async () => {
    await Promise.all([summary.refetch(), record.refetch()]);
  };

  return {
    summary: summary.data?.patientClinicalSummary ?? null,
    record: record.data?.clinicalRecordByPatientId ?? null,
    loading: summary.loading || record.loading,
    error: summary.error?.message || record.error?.message || null,
    create: async (input: { patientId: string; bloodType?: string; generalNotes?: string }) => {
      await createRecord({ variables: { input } });
      notifySuccess('Expediente clínico creado');
      await refetchBoth();
    },
    refetch: refetchBoth,
  };
}
