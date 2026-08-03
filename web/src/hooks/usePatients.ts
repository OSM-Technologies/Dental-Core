import { gql, NetworkStatus } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';
import { notifySuccess } from '@/lib/toast';
import { notifyMutationError } from '@/lib/mutationErrors';
import { apolloClient } from '@/lib/apollo';
import type { Page } from '@/types/gql';

export interface Patient {
  id: string; firstName: string; lastName: string;
  email?: string | null; phone: string; dateOfBirth: string;
  gender?: string | null; address?: string | null;
  emergencyContactName: string; emergencyContactPhone: string;
  emergencyContactRelationship?: string | null;
  isActive: boolean; createdAt: string; updatedAt: string;
}

export interface PatientInput {
  firstName: string; lastName: string; email?: string; phone: string;
  dateOfBirth: string; gender?: string; address?: string;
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

export const PATIENT_FIELDS = gql`
  fragment PatientFields on PatientPayload {
    id firstName lastName email phone dateOfBirth gender address
    emergencyContactName emergencyContactPhone emergencyContactRelationship
    isActive createdAt updatedAt
  }
`;

export const PATIENTS_QUERY = gql`
  ${PATIENT_FIELDS}
  query Patients($filter: PatientFilterInput, $skip: Int, $take: Int) {
    patients(filter: $filter, skip: $skip, take: $take) {
      items { ...PatientFields }
      total skip take
    }
  }
`;

const PATIENT_BY_ID_QUERY = gql`
  ${PATIENT_FIELDS}
  query PatientByIdForLookup($id: String!) {
    patientById(id: $id) {
      ...PatientFields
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

  const [createMutation] = useMutation<{
    createPatient: Patient;
  }>(CREATE_MUTATION);
  const [updateMutation] = useMutation<{ updatePatient: Patient }>(
    UPDATE_MUTATION,
  );
  const [deactivateMutation] = useMutation<{ deactivatePatient: Patient }>(
    DEACTIVATE_MUTATION,
  );
  const [reactivateMutation] = useMutation<{ reactivatePatient: Patient }>(
    REACTIVATE_MUTATION,
  );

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
    .then(({ data }) => { notifySuccess('Paciente creado'); if (data?.createPatient) writePatientToCache(data.createPatient, true); else refetch(); })
    .catch((e) => { throw notifyMutationError(e, 'No se pudo crear el paciente.'); });
  const update = (id: string, input: Partial<PatientInput>) => updateMutation({ variables: { id, input } })
    .then(({ data }) => { notifySuccess('Paciente actualizado'); if (data?.updatePatient) writePatientToCache(data.updatePatient, false); else refetch(); })
    .catch((e) => { throw notifyMutationError(e, 'No se pudo actualizar el paciente.'); });
  const deactivate = (id: string) => deactivateMutation({ variables: { id } })
    .then(({ data }) => { notifySuccess('Paciente desactivado'); if (data?.deactivatePatient) writePatientToCache(data.deactivatePatient, false); else refetch(); })
    .catch((e) => { throw notifyMutationError(e, 'No se pudo desactivar el paciente.'); });
  const reactivate = (id: string) => reactivateMutation({ variables: { id } })
    .then(({ data }) => { notifySuccess('Paciente reactivado'); if (data?.reactivatePatient) writePatientToCache(data.reactivatePatient, false); else refetch(); })
    .catch((e) => { throw notifyMutationError(e, 'No se pudo reactivar el paciente.'); });

  function writePatientToCache(patient: Patient, isNew: boolean) {
    apolloClient.cache.writeFragment({
      id: `Patient:${patient.id}`,
      fragment: PATIENT_FIELDS,
      data: patient,
    });

    if (isNew) {
      apolloClient.cache.modify({
        fields: {
          patients(existing, { readField, toReference }) {
            const list = existing as Page<Patient> | null;
            if (!list) return existing;
            const items = list.items as Array<{ id?: string }>;
            if (items.some((item) => readField('id', item) === patient.id)) {
              return existing;
            }
            return {
              ...list,
              total: list.total + 1,
              items: [
                toReference({ __typename: 'Patient', id: patient.id }),
                ...list.items,
              ],
            };
          },
        },
      });
    }
  }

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
