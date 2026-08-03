import { gql, NetworkStatus } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';
import { notifySuccess } from '@/lib/toast';
import { notifyMutationError } from '@/lib/mutationErrors';
import type { Page } from '@/types/gql';

export interface Patient {
  id: string; firstName: string; lastName: string;
  email?: string | null; phone: string; dateOfBirth: string;
  gender?: string | null; address?: string | null; allergies?: string | null;
  emergencyContactName: string; emergencyContactPhone: string;
  emergencyContactRelationship?: string | null;
  isActive: boolean; createdAt: string; updatedAt: string;
}

export interface PatientInput {
  firstName: string; lastName: string; email?: string; phone: string;
  dateOfBirth: string; gender?: string; address?: string; allergies?: string;
  emergencyContactName: string; emergencyContactPhone: string;
  emergencyContactRelationship?: string;
}

interface PatientFilter {
  search?: string;
  isActive?: boolean;
}

interface PatientsQueryData {
  patients: Page<Patient>;
}

interface PatientByIdQueryData {
  patientById: Patient;
}

export const PATIENTS_QUERY = gql`
  query Patients($filter: PatientFilterInput, $skip: Int, $take: Int) {
    patients(filter: $filter, skip: $skip, take: $take) {
      items { id firstName lastName email phone dateOfBirth gender address allergies emergencyContactName emergencyContactPhone emergencyContactRelationship isActive createdAt updatedAt }
      total skip take
    }
  }
`;

const PATIENT_BY_ID_QUERY = gql`
  query PatientByIdForLookup($id: String!) {
    patientById(id: $id) {
      id firstName lastName email phone dateOfBirth gender address allergies emergencyContactName emergencyContactPhone emergencyContactRelationship isActive createdAt updatedAt
    }
  }
`;

const CREATE_MUTATION = gql`
  mutation CreatePatient($input: CreatePatientInput!) {
    createPatient(input: $input) { id firstName lastName email phone dateOfBirth isActive }
  }
`;

const UPDATE_MUTATION = gql`
  mutation UpdatePatient($id: String!, $input: UpdatePatientInput!) {
    updatePatient(id: $id, input: $input) { id firstName lastName email phone dateOfBirth isActive }
  }
`;

const DEACTIVATE_MUTATION = gql`
  mutation DeactivatePatient($id: String!) {
    deactivatePatient(id: $id) { id isActive }
  }
`;

const REACTIVATE_MUTATION = gql`
  mutation ReactivatePatient($id: String!) {
    reactivatePatient(id: $id) { id isActive }
  }
`;

export function usePatients(search?: string, activeOnly?: boolean, selectedId?: string) {
  const filter: PatientFilter = {};
  if (search) filter.search = search;
  if (activeOnly !== undefined) filter.isActive = activeOnly;

  const { data, loading, error, refetch, fetchMore, networkStatus } = useQuery<PatientsQueryData>(PATIENTS_QUERY, {
    variables: { filter, skip: 0, take: 20 },
    notifyOnNetworkStatusChange: true,
  });
  const { data: selectedData } = useQuery<PatientByIdQueryData>(PATIENT_BY_ID_QUERY, {
    variables: { id: selectedId || '' },
    skip: !selectedId,
  });

  const [createMutation] = useMutation(CREATE_MUTATION);
  const [updateMutation] = useMutation(UPDATE_MUTATION);
  const [deactivateMutation] = useMutation(DEACTIVATE_MUTATION);
  const [reactivateMutation] = useMutation(REACTIVATE_MUTATION);

  const pagePatients: Patient[] = data?.patients?.items || [];
  const selectedPatient = selectedData?.patientById;
  const patients = selectedPatient && !pagePatients.some((patient) => patient.id === selectedPatient.id)
    ? [selectedPatient, ...pagePatients]
    : pagePatients;
  const total = data?.patients?.total || 0;
  const hasMore = pagePatients.length < total;
  const loadingMore = networkStatus === NetworkStatus.fetchMore;

  const loadMore = async () => {
    if (!hasMore || loadingMore) return;
    await fetchMore({
      variables: { skip: pagePatients.length },
      updateQuery: (previous, { fetchMoreResult }) => {
        if (!fetchMoreResult?.patients) return previous;
        return {
          patients: {
            ...fetchMoreResult.patients,
            items: [...previous.patients.items, ...fetchMoreResult.patients.items],
          },
        };
      },
    });
  };

  const create = (input: PatientInput) => createMutation({ variables: { input } })
    .then(() => { notifySuccess('Paciente creado'); refetch(); })
    .catch((e) => { throw notifyMutationError(e, 'No se pudo crear el paciente.'); });
  const update = (id: string, input: Partial<PatientInput>) => updateMutation({ variables: { id, input } })
    .then(() => { notifySuccess('Paciente actualizado'); refetch(); })
    .catch((e) => { throw notifyMutationError(e, 'No se pudo actualizar el paciente.'); });
  const deactivate = (id: string) => deactivateMutation({ variables: { id } })
    .then(() => { notifySuccess('Paciente desactivado'); refetch(); })
    .catch((e) => { throw notifyMutationError(e, 'No se pudo desactivar el paciente.'); });
  const reactivate = (id: string) => reactivateMutation({ variables: { id } })
    .then(() => { notifySuccess('Paciente reactivado'); refetch(); })
    .catch((e) => { throw notifyMutationError(e, 'No se pudo reactivar el paciente.'); });

  return {
    patients,
    total,
    loading,
    loadingMore,
    hasMore,
    error: error?.message || null,
    loadMore,
    create,
    update,
    deactivate,
    reactivate,
    refetch,
  };
}
