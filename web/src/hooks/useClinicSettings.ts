import { gql } from '@apollo/client';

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

export const ADD_STAFF_MUTATION = gql`
  mutation AddStaffMember($input: AddStaffInput!) {
    addStaffMember(input: $input) {
      id role isActive userId userName userEmail
    }
  }
`;

export const REMOVE_STAFF_MUTATION = gql`
  mutation RemoveStaffMember($id: String!) {
    removeStaffMember(id: $id)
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
