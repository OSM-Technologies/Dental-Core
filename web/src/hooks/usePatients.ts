import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';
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

const PATIENTS_QUERY = gql`
  query Patients($filter: PatientFilterInput, $skip: Int, $take: Int) {
    patients(filter: $filter, skip: $skip, take: $take) {
      items { id firstName lastName email phone dateOfBirth gender address allergies emergencyContactName emergencyContactPhone emergencyContactRelationship isActive createdAt updatedAt }
      total skip take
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

export function usePatients(search?: string, activeOnly?: boolean) {
  const filter: PatientFilter = {};
  if (search) filter.search = search;
  if (activeOnly !== undefined) filter.isActive = activeOnly;

  const { data, loading, error, refetch, fetchMore } = useQuery<PatientsQueryData>(PATIENTS_QUERY, {
    variables: { filter, skip: 0, take: 20 },
    notifyOnNetworkStatusChange: true,
  });

  const [createMutation] = useMutation(CREATE_MUTATION);
  const [updateMutation] = useMutation(UPDATE_MUTATION);
  const [deactivateMutation] = useMutation(DEACTIVATE_MUTATION);
  const [reactivateMutation] = useMutation(REACTIVATE_MUTATION);

  const patients: Patient[] = data?.patients?.items || [];
  const total = data?.patients?.total || 0;

  const loadMore = () => {
    if (patients.length < total) {
      fetchMore({ variables: { skip: patients.length } });
    }
  };

  const create = (input: PatientInput) => createMutation({ variables: { input } }).then(() => refetch());
  const update = (id: string, input: Partial<PatientInput>) => updateMutation({ variables: { id, input } }).then(() => refetch());
  const deactivate = (id: string) => deactivateMutation({ variables: { id } }).then(() => refetch());
  const reactivate = (id: string) => reactivateMutation({ variables: { id } }).then(() => refetch());

  return { patients, total, loading, error: error?.message || null, loadMore, create, update, deactivate, reactivate, refetch };
}
