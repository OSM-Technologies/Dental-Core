import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';
import { notifySuccess } from '@/lib/toast';
import { notifyMutationError } from '@/lib/mutationErrors';
import { apolloClient } from '@/lib/apollo';
import { useVisiblePolling } from './useVisiblePolling';

export interface Appointment {
  id: string; patientId: string; staffId: string; treatmentId?: string;
  startAt: string; endAt: string; durationMinutes: number;
  status: string; reason?: string; notes?: string;
  cancellationReason?: string; createdAt: string; updatedAt: string;
  cancelledAt?: string; completedAt?: string;
  patientName: string; staffName: string; treatmentName?: string;
}

export interface AppointmentInput {
  patientId: string; staffId: string; treatmentId?: string;
  startAt: string; endAt: string; durationMinutes: number;
  reason?: string; notes?: string;
}

export interface AppointmentUpdateInput {
  treatmentId?: string | null;
  reason?: string | null;
  notes?: string | null;
}

export interface AppointmentRescheduleInput {
  startAt: string;
  endAt: string;
  durationMinutes: number;
}

export interface AppointmentProfessional {
  id: string;
  name: string;
  specialty?: string;
}

interface AppointmentFilter {
  fromDate?: string;
  toDate?: string;
  staffId?: string;
  patientId?: string;
  status?: string;
}

interface AppointmentsQueryData {
  appointments: Appointment[];
}

interface AppointmentMutationResult {
  id: string;
  startAt?: string;
  endAt?: string;
  status?: string;
  patientName?: string;
  staffName?: string;
}

const APPOINTMENTS_QUERY = gql`
  query Appointments($filter: AppointmentFilterInput) {
    appointments(filter: $filter) {
      id patientId staffId treatmentId startAt endAt durationMinutes
      status reason notes patientName staffName treatmentName
      createdAt updatedAt cancelledAt completedAt
    }
  }
`;

const APPOINTMENT_PROFESSIONALS_QUERY = gql`
  query AppointmentProfessionals {
    appointmentProfessionals {
      id
      name
      specialty
    }
  }
`;

const CREATE_MUTATION = gql`
  mutation CreateAppointment($input: CreateAppointmentInput!) {
    createAppointment(input: $input) { id startAt endAt status patientName staffName }
  }
`;

const UPDATE_MUTATION = gql`mutation UpdateAppointment($id: String!, $input: UpdateAppointmentInput!) { updateAppointment(id: $id, input: $input) { id status } }`;
const RESCHEDULE_MUTATION = gql`mutation RescheduleAppointment($id: String!, $input: RescheduleAppointmentInput!) { rescheduleAppointment(id: $id, input: $input) { id startAt endAt } }`;
const CONFIRM_MUTATION = gql`mutation ConfirmAppointment($id: String!) { confirmAppointment(id: $id) { id status } }`;
const COMPLETE_MUTATION = gql`mutation CompleteAppointment($id: String!) { completeAppointment(id: $id) { id status } }`;
const CANCEL_MUTATION = gql`mutation CancelAppointment($id: String!, $input: CancelAppointmentInput) { cancelAppointment(id: $id, input: $input) { id status } }`;
const NO_SHOW_MUTATION = gql`mutation MarkAppointmentNoShow($id: String!) { markAppointmentNoShow(id: $id) { id status } }`;

interface AppointmentMutationShape {
  updateAppointment?: AppointmentMutationResult | null;
  confirmAppointment?: AppointmentMutationResult | null;
  completeAppointment?: AppointmentMutationResult | null;
  cancelAppointment?: AppointmentMutationResult | null;
  markAppointmentNoShow?: AppointmentMutationResult | null;
}

export function useAppointments(filter?: AppointmentFilter) {
  const { data, loading, error, refetch } = useQuery<AppointmentsQueryData>(APPOINTMENTS_QUERY, { variables: { filter } });
  const [createM, createState] = useMutation<AppointmentMutationResult>(CREATE_MUTATION); const [updateM, updateState] = useMutation<AppointmentMutationShape>(UPDATE_MUTATION);
  const [rescheduleM, rescheduleState] = useMutation<AppointmentMutationResult>(RESCHEDULE_MUTATION); const [confirmM, confirmState] = useMutation<AppointmentMutationShape>(CONFIRM_MUTATION);
  const [completeM, completeState] = useMutation<AppointmentMutationShape>(COMPLETE_MUTATION); const [cancelM, cancelState] = useMutation<AppointmentMutationShape>(CANCEL_MUTATION);
  const [noShowM, noShowState] = useMutation<AppointmentMutationShape>(NO_SHOW_MUTATION);

  const ref = () => refetch();
  useVisiblePolling(refetch, {
    paused: [createState.loading, updateState.loading, rescheduleState.loading, confirmState.loading, completeState.loading, cancelState.loading, noShowState.loading].some(Boolean),
  });
  return {
    appointments: data?.appointments ?? [],
    loading, error: error?.message || null,
    create: (i: AppointmentInput) => createM({ variables: { input: i } }).then(() => { notifySuccess('Cita agendada'); ref(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo agendar la cita.'); }),
    update: (id: string, i: AppointmentUpdateInput) => updateM({ variables: { id, input: i } }).then(() => { notifySuccess('Cita actualizada'); ref(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo actualizar la cita.'); }),
    reschedule: (id: string, i: AppointmentRescheduleInput) => rescheduleM({ variables: { id, input: i } }).then(() => { notifySuccess('Cita reprogramada'); ref(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo reprogramar la cita.'); }),
    confirm: (id: string) => confirmM({ variables: { id } }).then(({ data }) => { notifySuccess('Cita confirmada'); writeAppointmentStatus(data?.confirmAppointment); }).catch((e) => { throw notifyMutationError(e, 'No se pudo confirmar la cita.'); }),
    complete: (id: string) => completeM({ variables: { id } }).then(({ data }) => { notifySuccess('Cita completada'); writeAppointmentStatus(data?.completeAppointment); }).catch((e) => { throw notifyMutationError(e, 'No se pudo completar la cita.'); }),
    cancel: (id: string, reason?: string) => cancelM({ variables: { id, input: reason ? { cancellationReason: reason } : undefined } }).then(({ data }) => { notifySuccess('Cita cancelada'); writeAppointmentStatus(data?.cancelAppointment); }).catch((e) => { throw notifyMutationError(e, 'No se pudo cancelar la cita.'); }),
    noShow: (id: string) => noShowM({ variables: { id } }).then(({ data }) => { notifySuccess('Cita marcada como no asistida'); writeAppointmentStatus(data?.markAppointmentNoShow); }).catch((e) => { throw notifyMutationError(e, 'No se pudo marcar la cita como no asistida.'); }),
  };

  function writeAppointmentStatus(
    appointment: AppointmentMutationResult | undefined | null,
  ) {
    if (!appointment?.id) {
      ref();
      return;
    }
    apolloClient.cache.modify({
      id: `Appointment:${appointment.id}`,
      fields: {
        status: () => appointment.status ?? 'CANCELLED',
      },
    });
  }
}

export function useAppointmentProfessionals() {
  const { data, loading, error } = useQuery<{
    appointmentProfessionals: AppointmentProfessional[];
  }>(APPOINTMENT_PROFESSIONALS_QUERY);

  return {
    professionals: data?.appointmentProfessionals ?? [],
    loading,
    error: error?.message ?? null,
  };
}
