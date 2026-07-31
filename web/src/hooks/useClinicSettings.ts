import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';

export const CLINIC_SETTINGS_QUERY = gql`
  query ClinicSettings {
    clinicSettings {
      id name address city state zipCode phone email website logoUrl
      timezone smsEnabled autoSyncEnabled theme isActive
      businessHours { id dayOfWeek openTime closeTime isClosed }
      staffMembers { id role isActive userId userName userEmail }
    }
  }
`;

export const UPDATE_CLINIC_MUTATION = gql`
  mutation UpdateClinicSettings($input: UpdateClinicInput!) {
    updateClinicSettings(input: $input) {
      id name address city state zipCode phone email website logoUrl timezone
    }
  }
`;

export const UPDATE_HOURS_MUTATION = gql`
  mutation UpdateBusinessHours($input: [UpdateHoursInput!]!) {
    updateBusinessHours(input: $input) {
      id dayOfWeek openTime closeTime isClosed
    }
  }
`;

export const UPDATE_PREFERENCES_MUTATION = gql`
  mutation UpdateAppPreferences($input: AppPreferencesInput!) {
    updateAppPreferences(input: $input) {
      id smsEnabled autoSyncEnabled theme
    }
  }
`;

export const DEACTIVATE_CLINIC_MUTATION = gql`
  mutation DeactivateClinic {
    deactivateClinic { id isActive }
  }
`;

export interface BusinessHour {
  id: string;
  dayOfWeek: number;
  openTime: string;
  closeTime: string;
  isClosed: boolean;
}

export interface ClinicStaffMember {
  id: string;
  role: string;
  isActive: boolean;
  userId: string;
  userName: string;
  userEmail: string;
}

export interface ClinicSettings {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  logoUrl: string | null;
  timezone: string;
  smsEnabled: boolean;
  autoSyncEnabled: boolean;
  theme: string;
  isActive: boolean;
  businessHours: BusinessHour[];
  staffMembers: ClinicStaffMember[];
}

export interface ClinicProfileUpdateInput {
  name: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  phone: string;
  email: string;
  website: string;
}

export function useClinicSettings() {
  const { data, loading, error, refetch } = useQuery<{
    clinicSettings: ClinicSettings;
  }>(CLINIC_SETTINGS_QUERY);

  const [updateClinic, { loading: savingClinic }] = useMutation(UPDATE_CLINIC_MUTATION);
  const [updateHours, { loading: savingHours }] = useMutation(UPDATE_HOURS_MUTATION);
  const [updatePreferences, { loading: savingPreferences }] = useMutation(UPDATE_PREFERENCES_MUTATION);
  const [deactivateClinic, { loading: deactivating }] = useMutation(DEACTIVATE_CLINIC_MUTATION);

  const r = () => refetch();

  return {
    settings: (data?.clinicSettings ?? null) as ClinicSettings | null,
    loading,
    error: error?.message ?? null,
    savingClinic,
    savingHours,
    savingPreferences,
    deactivating,
    updateClinic: (input: ClinicProfileUpdateInput) =>
      updateClinic({ variables: { input } }).then(r),
    updateBusinessHours: (input: Record<string, unknown>[]) =>
      updateHours({ variables: { input } }).then(r),
    updatePreferences: (input: Record<string, unknown>) =>
      updatePreferences({ variables: { input } }).then(r),
    deactivate: () => deactivateClinic().then(r),
    refetch: r,
  };
}
