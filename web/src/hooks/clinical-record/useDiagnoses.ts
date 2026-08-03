import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';
import { notifySuccess } from '@/lib/toast';
import { notifyMutationError } from '@/lib/mutationErrors';
import type { DiagnosisItem } from '../useClinicalRecord';

const DIAGNOSES_QUERY = gql`
  query Diagnoses($clinicalRecordId: String!) {
    diagnosesByPatient(clinicalRecordId: $clinicalRecordId) {
      id clinicalRecordId title description toothNumber isActive createdAt
    }
  }
`;

const CREATE_DIAGNOSIS = gql`mutation CreateDiagnosis($input: CreateDiagnosisInput!) {
  createDiagnosis(input: $input) { id title isActive }
}`;
const ARCHIVE_DIAGNOSIS = gql`mutation ArchiveDiagnosis($id: String!) {
  archiveDiagnosis(id: $id) { id isActive }
}`;

interface DiagnosesQueryData { diagnosesByPatient: DiagnosisItem[] }

export function useDiagnoses(clinicalRecordId?: string) {
  const query = useQuery<DiagnosesQueryData>(DIAGNOSES_QUERY, {
    variables: { clinicalRecordId: clinicalRecordId || '' },
    skip: !clinicalRecordId,
  });

  const [createDiagnosis] = useMutation(CREATE_DIAGNOSIS);
  const [archiveDiagnosis] = useMutation(ARCHIVE_DIAGNOSIS);

  return {
    items: query.data?.diagnosesByPatient ?? [],
    loading: query.loading,
    error: query.error?.message ?? null,
    add: (input: { clinicalRecordId: string; title: string; description?: string; toothNumber?: number }) =>
      createDiagnosis({ variables: { input } }).then(() => { notifySuccess('Diagnóstico registrado'); query.refetch(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo registrar el diagnóstico.'); }),
    archive: (id: string) => archiveDiagnosis({ variables: { id } }).then(() => { notifySuccess('Diagnóstico archivado'); query.refetch(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo archivar el diagnóstico.'); }),
    refetch: () => query.refetch(),
  };
}
