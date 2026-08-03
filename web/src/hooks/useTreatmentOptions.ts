import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';

export interface TreatmentOption {
  id: string;
  name: string;
  price: number;
  estimatedDuration: number;
}

interface TreatmentOptionsData {
  treatmentOptions: TreatmentOption[];
}

export const TREATMENT_OPTIONS_QUERY = gql`
  query TreatmentOptions($search: String) {
    treatmentOptions(search: $search) {
      id
      name
      price
      estimatedDuration
    }
  }
`;

export function useTreatmentOptions(search?: string) {
  const { data, loading, error } = useQuery<TreatmentOptionsData>(
    TREATMENT_OPTIONS_QUERY,
    { variables: { search: search || undefined } },
  );

  return {
    treatments: data?.treatmentOptions || [],
    loading,
    error: error?.message || null,
  };
}
