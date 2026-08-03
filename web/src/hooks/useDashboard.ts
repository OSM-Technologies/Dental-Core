import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { useVisiblePolling } from './useVisiblePolling';

const DASHBOARD_QUERY = gql`
  query DashboardSummary($input: DashboardFilterInput!) {
    dashboardSummary(input: $input) {
      totalPatients newPatients todayAppointments upcomingAppointmentsCount
      completedAppointments cancelledAppointments
      estimatedRevenue confirmedRevenue
      dentistOccupancy { staffId staffName occupancyPercent occupiedMinutes availableMinutes }
      mostUsedTreatments { treatmentName count revenue }
      upcomingAppointments { id patientId patientName staffName treatmentName startAt endAt status }
    }
  }
`;

export interface DashboardData {
  totalPatients: number; newPatients: number; todayAppointments: number;
  upcomingAppointmentsCount: number; completedAppointments: number;
  cancelledAppointments: number; estimatedRevenue: number; confirmedRevenue: number;
  dentistOccupancy: { staffId: string; staffName: string; occupancyPercent: number; occupiedMinutes: number; availableMinutes: number }[];
  mostUsedTreatments: { treatmentName: string; count: number; revenue: number }[];
  upcomingAppointments: { id: string; patientId: string; patientName: string; staffName: string; treatmentName?: string; startAt: string; endAt: string; status: string }[];
}

interface DashboardQueryData {
  dashboardSummary: DashboardData;
}

export function useDashboard(startDate: string, endDate: string) {
  const { data, loading, error, refetch } = useQuery<DashboardQueryData>(DASHBOARD_QUERY, {
    variables: { input: { startDate, endDate } },
    fetchPolicy: 'cache-and-network',
  });
  useVisiblePolling(refetch);
  return {
    dashboard: data?.dashboardSummary ?? undefined,
    loading, error: error?.message || null, refetch,
  };
}
