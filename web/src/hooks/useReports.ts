import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';

export interface ReportCountEntry {
  label: string;
  count: number;
}

export interface AppointmentsReport {
  total: number;
  byStatus: ReportCountEntry[];
  byProfessional: ReportCountEntry[];
  byTreatment: ReportCountEntry[];
  dailySeries: ReportCountEntry[];
}

export interface PatientsReport {
  total: number;
  newInPeriod: number;
  active: number;
  inactive: number;
  byGender: ReportCountEntry[];
  monthlyNew: ReportCountEntry[];
}

export interface InventoryReport {
  totalItems: number;
  lowStock: number;
  outOfStock: number;
  expiringSoon: number;
  expired: number;
  totalMovements: number;
  byMovementType: ReportCountEntry[];
  topConsumption: ReportCountEntry[];
}

export interface LaboratoryReport {
  total: number;
  byStatus: ReportCountEntry[];
  byLaboratory: ReportCountEntry[];
}

export interface ReportInput {
  startDate: string;
  endDate: string;
}

const APPOINTMENTS_REPORT = gql`
  query AppointmentsReport($input: ReportFilterInput!) {
    appointmentsReport(input: $input) {
      total
      byStatus { label count }
      byProfessional { label count }
      byTreatment { label count }
      dailySeries { label count }
    }
  }
`;

const PATIENTS_REPORT = gql`
  query PatientsReport($input: ReportFilterInput!) {
    patientsReport(input: $input) {
      total
      newInPeriod
      active
      inactive
      byGender { label count }
      monthlyNew { label count }
    }
  }
`;

const INVENTORY_REPORT = gql`
  query InventoryReport($input: ReportFilterInput!) {
    inventoryReport(input: $input) {
      totalItems
      lowStock
      outOfStock
      expiringSoon
      expired
      totalMovements
      byMovementType { label count }
      topConsumption { label count }
    }
  }
`;

const LABORATORY_REPORT = gql`
  query LaboratoryReport($input: ReportFilterInput!) {
    laboratoryReport(input: $input) {
      total
      byStatus { label count }
      byLaboratory { label count }
    }
  }
`;

interface AppointmentsReportData {
  appointmentsReport: AppointmentsReport | null;
}

interface PatientsReportData {
  patientsReport: PatientsReport | null;
}

interface InventoryReportData {
  inventoryReport: InventoryReport | null;
}

interface LaboratoryReportData {
  laboratoryReport: LaboratoryReport | null;
}

export function useAppointmentsReport(input: ReportInput) {
  const { data, loading, error, refetch } = useQuery<AppointmentsReportData>(
    APPOINTMENTS_REPORT,
    { variables: { input }, skip: !input.startDate || !input.endDate },
  );
  return {
    report: data?.appointmentsReport ?? null,
    loading,
    error: error?.message ?? null,
    refetch,
  };
}

export function usePatientsReport(input: ReportInput) {
  const { data, loading, error, refetch } = useQuery<PatientsReportData>(
    PATIENTS_REPORT,
    { variables: { input }, skip: !input.startDate || !input.endDate },
  );
  return {
    report: data?.patientsReport ?? null,
    loading,
    error: error?.message ?? null,
    refetch,
  };
}

export function useInventoryReport(input: ReportInput) {
  const { data, loading, error, refetch } = useQuery<InventoryReportData>(
    INVENTORY_REPORT,
    { variables: { input }, skip: !input.startDate || !input.endDate },
  );
  return {
    report: data?.inventoryReport ?? null,
    loading,
    error: error?.message ?? null,
    refetch,
  };
}

export function useLaboratoryReport(input: ReportInput) {
  const { data, loading, error, refetch } = useQuery<LaboratoryReportData>(
    LABORATORY_REPORT,
    { variables: { input }, skip: !input.startDate || !input.endDate },
  );
  return {
    report: data?.laboratoryReport ?? null,
    loading,
    error: error?.message ?? null,
    refetch,
  };
}
