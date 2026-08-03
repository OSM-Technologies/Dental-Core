import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';
import { notifySuccess } from '@/lib/toast';
import { notifyMutationError } from '@/lib/mutationErrors';
import type { MedicationItem } from '../useClinicalRecord';

const MEDICATIONS_QUERY = gql`
  query Medications($clinicalRecordId: String!) {
    medicationsByPatient(clinicalRecordId: $clinicalRecordId) {
      id clinicalRecordId name dosage frequency route startedAt endedAt prescribedBy notes isActive createdAt updatedAt
    }
  }
`;

const ADD_MEDICATION = gql`mutation AddMedication($input: MedicationInput!) {
  addPatientMedication(input: $input) { id name isActive }
}`;
const END_MEDICATION = gql`mutation EndMedication($id: String!) {
  endPatientMedication(id: $id) { id endedAt }
}`;
const ARCHIVE_MEDICATION = gql`mutation ArchiveMedication($id: String!) {
  archivePatientMedication(id: $id) { id isActive }
}`;

interface MedicationsQueryData { medicationsByPatient: MedicationItem[] }

export function useMedications(clinicalRecordId?: string) {
  const query = useQuery<MedicationsQueryData>(MEDICATIONS_QUERY, {
    variables: { clinicalRecordId: clinicalRecordId || '' },
    skip: !clinicalRecordId,
  });

  const [addMedication] = useMutation(ADD_MEDICATION);
  const [endMedication] = useMutation(END_MEDICATION);
  const [archiveMedication] = useMutation(ARCHIVE_MEDICATION);

  return {
    items: query.data?.medicationsByPatient ?? [],
    loading: query.loading,
    error: query.error?.message ?? null,
    add: (input: {
      clinicalRecordId: string; name: string; dosage?: string; frequency?: string;
      route?: string; startedAt?: string; notes?: string;
    }) => addMedication({ variables: { input } }).then(() => { notifySuccess('Medicamento registrado'); query.refetch(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo registrar el medicamento.'); }),
    end: (id: string) => endMedication({ variables: { id } }).then(() => { notifySuccess('Medicamento finalizado'); query.refetch(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo finalizar el medicamento.'); }),
    archive: (id: string) => archiveMedication({ variables: { id } }).then(() => { notifySuccess('Medicamento archivado'); query.refetch(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo archivar el medicamento.'); }),
    refetch: () => query.refetch(),
  };
}
