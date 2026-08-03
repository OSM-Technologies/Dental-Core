import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';
import { notifySuccess } from '@/lib/toast';
import { notifyMutationError } from '@/lib/mutationErrors';
import type { AllergyItem } from '../useClinicalRecord';

const ALLERGIES_QUERY = gql`
  query Allergies($clinicalRecordId: String!) {
    allergiesByPatient(clinicalRecordId: $clinicalRecordId) {
      id clinicalRecordId allergen reaction severity notes isActive createdById archivedAt createdAt updatedAt
    }
  }
`;

const ADD_ALLERGY = gql`mutation AddAllergy($input: AllergyInput!) {
  addPatientAllergy(input: $input) { id allergen severity isActive }
}`;
const ARCHIVE_ALLERGY = gql`mutation ArchiveAllergy($id: String!) {
  archivePatientAllergy(id: $id) { id isActive }
}`;

interface AllergiesQueryData { allergiesByPatient: AllergyItem[] }

export function useAllergies(clinicalRecordId?: string) {
  const query = useQuery<AllergiesQueryData>(ALLERGIES_QUERY, {
    variables: { clinicalRecordId: clinicalRecordId || '' },
    skip: !clinicalRecordId,
  });

  const [addAllergy] = useMutation(ADD_ALLERGY);
  const [archiveAllergy] = useMutation(ARCHIVE_ALLERGY);

  return {
    items: query.data?.allergiesByPatient ?? [],
    loading: query.loading,
    error: query.error?.message ?? null,
    add: (input: { clinicalRecordId: string; allergen: string; reaction?: string; severity?: string; notes?: string }) =>
      addAllergy({ variables: { input } }).then(() => { notifySuccess('Alergia registrada'); query.refetch(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo registrar la alergia.'); }),
    archive: (id: string) => archiveAllergy({ variables: { id } }).then(() => { notifySuccess('Alergia archivada'); query.refetch(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo archivar la alergia.'); }),
    refetch: () => query.refetch(),
  };
}
