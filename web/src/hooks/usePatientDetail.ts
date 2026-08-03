import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import type { Patient } from './usePatients';
import type { Appointment } from './useAppointments';
import type { TreatmentPlan } from './useTreatmentPlans';
import type { LaboratoryOrder } from './useLaboratoryOrders';
import type { ClinicalRecord, PatientClinicalSummary } from './useClinicalRecord';

const PATIENT_DETAIL_QUERY = gql`
  query PatientDetail($patientId: String!) {
    patientDetail(patientId: $patientId) {
      patient {
        id firstName lastName email phone dateOfBirth gender address
        emergencyContactName emergencyContactPhone emergencyContactRelationship
        isActive createdAt updatedAt
      }
      summary {
        patientId patientName age gender phone email emergencyContact
        allergies medications conditions lastVisit nextAppointment recordStatus lastUpdated
      }
      record {
        id patientId status bloodType generalNotes createdById updatedById createdAt updatedAt
      }
      appointments {
        id patientId staffId treatmentId startAt endAt durationMinutes
        status reason notes patientName staffName treatmentName
        createdAt updatedAt cancelledAt completedAt
      }
      plans {
        id patientId clinicalRecordId title description status discountAmount
        estimatedTotal finalTotal paidAmount balance progressPercentage
        totalPlannedSessions totalCompletedSessions proposedAt approvedAt
        startedAt completedAt cancelledAt cancellationReason createdById
        updatedById createdAt updatedAt
        items { id treatmentPlanId treatmentId treatmentName diagnosisId toothNumber quantity unitPrice subtotal estimatedDurationMinutes plannedSessions completedSessions notes displayOrder }
        sessions { id treatmentPlanId treatmentPlanItemId appointmentId sessionNumber scheduledAt completedAt status notes performedById }
      }
      labOrders {
        id patientId patientName staffId dentistName laboratoryId laboratoryName
        treatmentId treatmentName orderNumber workType toothNumbers description material shade status
        requestedAt sentAt expectedDeliveryAt readyAt receivedAt deliveredAt
        cancelledAt cancellationReason estimatedCost finalCost clinicalNotes internalNotes
        createdById updatedById archivedAt createdAt updatedAt
        isOverdue isDueSoon isReadyForPickup
      }
    }
  }
`;

interface PatientDetailQueryData {
  patientDetail: {
    patient: Patient;
    summary?: PatientClinicalSummary | null;
    record?: ClinicalRecord | null;
    appointments: Appointment[];
    plans: TreatmentPlan[];
    labOrders: LaboratoryOrder[];
  };
}

export function usePatientDetail(patientId: string) {
  const { data, loading, error } = useQuery<PatientDetailQueryData>(
    PATIENT_DETAIL_QUERY,
    {
      variables: { patientId },
      skip: !patientId,
    },
  );

  const detail = data?.patientDetail;

  return {
    patient: detail?.patient ?? null,
    loading,
    patientError: null,
    summary: detail?.summary ?? null,
    appointments: detail?.appointments ?? [],
    appointmentsLoading: loading,
    plans: detail?.plans ?? [],
    plansLoading: loading,
    labOrders: detail?.labOrders ?? [],
    labOrdersLoading: loading,
    error: error?.message || null,
  };
}
