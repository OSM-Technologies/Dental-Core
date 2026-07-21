import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';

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

const APPOINTMENTS_QUERY = gql`
  query Appointments($filter: AppointmentFilterInput) {
    appointments(filter: $filter) {
      id patientId staffId treatmentId startAt endAt durationMinutes
      status reason notes patientName staffName treatmentName
      createdAt updatedAt cancelledAt completedAt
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

export function useAppointments(filter?: any) {
  const { data, loading, error, refetch } = useQuery<any>(APPOINTMENTS_QUERY, { variables: { filter } });
  const [createM] = useMutation(CREATE_MUTATION); const [updateM] = useMutation(UPDATE_MUTATION);
  const [rescheduleM] = useMutation(RESCHEDULE_MUTATION); const [confirmM] = useMutation(CONFIRM_MUTATION);
  const [completeM] = useMutation(COMPLETE_MUTATION); const [cancelM] = useMutation(CANCEL_MUTATION);
  const [noShowM] = useMutation(NO_SHOW_MUTATION);

  const ref = () => refetch();
  return {
    appointments: (data?.appointments || []) as Appointment[],
    loading, error: error?.message || null,
    create: (i: AppointmentInput) => createM({ variables: { input: i } }).then(ref),
    update: (id: string, i: any) => updateM({ variables: { id, input: i } }).then(ref),
    reschedule: (id: string, i: any) => rescheduleM({ variables: { id, input: i } }).then(ref),
    confirm: (id: string) => confirmM({ variables: { id } }).then(ref),
    complete: (id: string) => completeM({ variables: { id } }).then(ref),
    cancel: (id: string, reason?: string) => cancelM({ variables: { id, input: reason ? { cancellationReason: reason } : undefined } }).then(ref),
    noShow: (id: string) => noShowM({ variables: { id } }).then(ref),
  };
}
