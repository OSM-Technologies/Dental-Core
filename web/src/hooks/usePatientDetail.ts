import { useAppointments } from './useAppointments';
import { useClinicalSummary } from './clinical-record/useClinicalSummary';
import { useLaboratoryOrders } from './useLaboratoryOrders';
import { usePatients } from './usePatients';
import { useTreatmentPlans } from './useTreatmentPlans';

export function usePatientDetail(patientId: string) {
  const { patients, loading: patientLoading } = usePatients(undefined, undefined, patientId);
  const appointments = useAppointments({ patientId });
  const plans = useTreatmentPlans(patientId);
  const labs = useLaboratoryOrders({ patientId }, 0, 20);
  const clinical = useClinicalSummary(patientId);

  const patient = patients.find((p) => p.id === patientId) || null;

  return {
    patient,
    loading: patientLoading,
    patientError: null,
    summary: clinical.summary,
    appointments: appointments.appointments,
    appointmentsLoading: appointments.loading,
    plans: plans.plans,
    plansLoading: plans.loading,
    labOrders: labs.orders,
    labOrdersLoading: labs.loading,
    error:
      appointments.error ||
      plans.error ||
      labs.error ||
      clinical.error ||
      null,
  };
}
