import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';
import { notifySuccess } from '@/lib/toast';
import { notifyMutationError } from '@/lib/mutationErrors';
import type { Page } from '@/types/gql';
import { hasPermission } from '@/lib/auth';

export interface TreatmentPlanItem {
  id: string; treatmentPlanId: string; treatmentId: string; treatmentName: string;
  diagnosisId?: string | null; toothNumber?: number | null;
  quantity: number; unitPrice: number; subtotal: number;
  estimatedDurationMinutes: number; plannedSessions: number; completedSessions: number;
  treatmentSnapshot: Record<string, unknown>; notes?: string | null; displayOrder: number;
  createdById: string; archivedAt?: string | null; createdAt: string;
}

export interface TreatmentPlanSession {
  id: string; treatmentPlanId: string; treatmentPlanItemId?: string | null;
  appointmentId?: string | null; sessionNumber: number;
  scheduledAt?: string | null; completedAt?: string | null;
  status: string; notes?: string | null; performedById?: string | null;
}

export interface TreatmentPlan {
  id: string; patientId: string; clinicalRecordId?: string | null;
  title: string; description?: string | null;
  status: 'PROPOSED' | 'APPROVED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  discountAmount?: number | null; estimatedTotal: number; finalTotal: number;
  paidAmount: number; balance: number; progressPercentage: number;
  totalPlannedSessions: number; totalCompletedSessions: number;
  proposedAt: string; approvedAt?: string | null; startedAt?: string | null;
  completedAt?: string | null; cancelledAt?: string | null; cancellationReason?: string | null;
  createdById: string; updatedById?: string | null; approvedById?: string | null;
  cancelledById?: string | null; createdAt: string; updatedAt: string;
  items: TreatmentPlanItem[]; sessions: TreatmentPlanSession[];
}

export type PaymentMethod = 'CASH' | 'CARD' | 'TRANSFER' | 'OTHER';

export interface TreatmentPlanPayment {
  id: string;
  treatmentPlanId: string;
  amount: number;
  method: PaymentMethod;
  paidAt: string;
  createdById: string;
  createdAt: string;
}

const PLANS_QUERY = gql`query Plans($patientId: String!, $filter: TreatmentPlanFilterInput, $skip: Int, $take: Int) {
  treatmentPlansByPatient(patientId: $patientId, filter: $filter, skip: $skip, take: $take) {
    items { id patientId clinicalRecordId title description status discountAmount estimatedTotal finalTotal paidAmount balance progressPercentage totalPlannedSessions totalCompletedSessions proposedAt approvedAt startedAt completedAt cancelledAt cancellationReason createdById updatedById createdAt updatedAt items { id treatmentPlanId treatmentId treatmentName diagnosisId toothNumber quantity unitPrice subtotal estimatedDurationMinutes plannedSessions completedSessions notes displayOrder } sessions { id treatmentPlanId treatmentPlanItemId appointmentId sessionNumber scheduledAt completedAt status notes performedById } }
    total skip take
  }
}`;

const PLAN_QUERY = gql`query Plan($id: String!) { treatmentPlanById(id: $id) {
  id patientId clinicalRecordId title description status discountAmount estimatedTotal finalTotal paidAmount balance progressPercentage totalPlannedSessions totalCompletedSessions proposedAt approvedAt startedAt completedAt cancelledAt cancellationReason createdById updatedById approvedById cancelledById createdAt updatedAt
  items { id treatmentPlanId treatmentId treatmentName diagnosisId toothNumber quantity unitPrice subtotal estimatedDurationMinutes plannedSessions completedSessions treatmentSnapshot notes displayOrder createdById archivedAt createdAt }
  sessions { id treatmentPlanId treatmentPlanItemId appointmentId sessionNumber scheduledAt completedAt status notes performedById }
}}`;

interface PlansQueryData {
  treatmentPlansByPatient: Page<TreatmentPlan>;
}

interface PlanQueryData {
  treatmentPlanById: TreatmentPlan | null;
}

interface PaymentsQueryData {
  treatmentPlanPayments: TreatmentPlanPayment[];
}

type PlanMutationInput = Record<string, unknown>;

const CREATE_MUT = gql`mutation CreatePlan($input: CreateTreatmentPlanInput!) { createTreatmentPlan(input: $input) { id patientId title status createdAt } }`;
const UPDATE_MUT = gql`mutation UpdatePlan($id: String!, $input: UpdateTreatmentPlanInput!) { updateTreatmentPlan(id: $id, input: $input) { id title } }`;
const ADD_ITEM = gql`mutation AddItem($input: AddTreatmentPlanItemInput!) { addTreatmentPlanItem(input: $input) { id items { id treatmentName subtotal } } }`;
const ARCHIVE_ITEM = gql`mutation ArchiveItem($id: String!) { archiveTreatmentPlanItem(id: $id) { id } }`;
const APPROVE = gql`mutation Approve($id: String!) { approveTreatmentPlan(id: $id) { id status } }`;
const START = gql`mutation Start($id: String!) { startTreatmentPlan(id: $id) { id status } }`;
const COMPLETE = gql`mutation Complete($id: String!) { completeTreatmentPlan(id: $id) { id status } }`;
const CANCEL = gql`mutation Cancel($id: String!, $input: CancelTreatmentPlanInput!) { cancelTreatmentPlan(id: $id, input: $input) { id status cancellationReason } }`;
const COMPLETE_SESSION = gql`mutation CompleteSession($input: CompleteSessionInput!) { completeTreatmentPlanSession(input: $input) { id sessions { id sessionNumber status completedAt } progressPercentage } }`;
const CREATE_SESSIONS = gql`mutation CreateSessions($planId: String!) { createTreatmentPlanSessions(planId: $planId) { id sessions { id sessionNumber status } } }`;
const PAYMENTS_QUERY = gql`query TreatmentPlanPayments($treatmentPlanId: String!) { treatmentPlanPayments(treatmentPlanId: $treatmentPlanId) { id treatmentPlanId amount method paidAt createdById createdAt } }`;
const CREATE_PAYMENT = gql`mutation CreateTreatmentPlanPayment($input: CreateTreatmentPlanPaymentInput!) { createTreatmentPlanPayment(input: $input) { id treatmentPlanId amount method paidAt createdById createdAt } }`;

export function useTreatmentPlans(patientId: string, filter?: { status?: string }) {
  const { data, loading, error, refetch } = useQuery<PlansQueryData>(PLANS_QUERY, {
    variables: { patientId, filter: filter || {}, skip: 0, take: 20 },
  });
  const [createMut] = useMutation(CREATE_MUT);
  const [updateMut] = useMutation(UPDATE_MUT);
  const [addItemMut] = useMutation(ADD_ITEM);
  const [archiveItemMut] = useMutation(ARCHIVE_ITEM);
  const [approveMut] = useMutation(APPROVE);
  const [startMut] = useMutation(START);
  const [completeMut] = useMutation(COMPLETE);
  const [cancelMut] = useMutation(CANCEL);
  const [completeSessionMut] = useMutation(COMPLETE_SESSION);
  const [createSessionsMut] = useMutation(CREATE_SESSIONS);

  const plans: TreatmentPlan[] = data?.treatmentPlansByPatient?.items || [];
  const total = data?.treatmentPlansByPatient?.total || 0;

  const r = () => refetch();
  return {
    plans, total, loading, error: error?.message || null,
    create: (input: PlanMutationInput) => createMut({ variables: { input } }).then((res) => { notifySuccess('Plan de tratamiento creado'); r(); return res; }).catch((e) => { throw notifyMutationError(e, 'No se pudo crear el plan de tratamiento.'); }),
    update: (id: string, input: PlanMutationInput) => updateMut({ variables: { id, input } }).then(() => { notifySuccess('Plan de tratamiento actualizado'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo actualizar el plan de tratamiento.'); }),
    addItem: (input: PlanMutationInput) => addItemMut({ variables: { input } }).then(() => { notifySuccess('Tratamiento agregado al plan'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo agregar el tratamiento al plan.'); }),
    archiveItem: (id: string) => archiveItemMut({ variables: { id } }).then(() => { notifySuccess('Tratamiento archivado del plan'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo archivar el tratamiento.'); }),
    approve: (id: string) => approveMut({ variables: { id } }).then(() => { notifySuccess('Plan aprobado'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo aprobar el plan.'); }),
    start: (id: string) => startMut({ variables: { id } }).then(() => { notifySuccess('Plan iniciado'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo iniciar el plan.'); }),
    complete: (id: string) => completeMut({ variables: { id } }).then(() => { notifySuccess('Plan completado'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo completar el plan.'); }),
    cancel: (id: string, reason: string) => cancelMut({ variables: { id, input: { reason } } }).then(() => { notifySuccess('Plan cancelado'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo cancelar el plan.'); }),
    completeSession: (input: PlanMutationInput) => completeSessionMut({ variables: { input } }).then(() => { notifySuccess('Sesión completada'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo completar la sesión.'); }),
    createSessions: (planId: string) => createSessionsMut({ variables: { planId } }).then(() => { notifySuccess('Sesiones generadas'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudieron generar las sesiones.'); }),
    refetch: r,
  };
}

export function useTreatmentPlan(id: string) {
  const { data, loading, error, refetch } = useQuery<PlanQueryData>(PLAN_QUERY, { variables: { id }, skip: !id });
  const canViewPayments = hasPermission('treatment_plan.financial.read');
  const {
    data: paymentsData,
    loading: paymentsLoading,
    refetch: refetchPayments,
  } = useQuery<PaymentsQueryData>(PAYMENTS_QUERY, {
    variables: { treatmentPlanId: id },
    skip: !id || !canViewPayments,
  });
  const [addItemMut] = useMutation(ADD_ITEM);
  const [archiveItemMut] = useMutation(ARCHIVE_ITEM);
  const [approveMut] = useMutation(APPROVE);
  const [startMut] = useMutation(START);
  const [completeMut] = useMutation(COMPLETE);
  const [cancelMut] = useMutation(CANCEL);
  const [completeSessionMut] = useMutation(COMPLETE_SESSION);
  const [createSessionsMut] = useMutation(CREATE_SESSIONS);
  const [createPaymentMut] = useMutation<{
    createTreatmentPlanPayment: TreatmentPlanPayment;
  }>(CREATE_PAYMENT);

  const plan: TreatmentPlan | null = data?.treatmentPlanById || null;
  const r = () => refetch();
  return {
    plan,
    payments: paymentsData?.treatmentPlanPayments || [],
    paymentsLoading,
    loading,
    error: error?.message || null,
    addItem: (input: PlanMutationInput) => addItemMut({ variables: { input } }).then(() => { notifySuccess('Tratamiento agregado al plan'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo agregar el tratamiento al plan.'); }),
    archiveItem: (id: string) => archiveItemMut({ variables: { id } }).then(() => { notifySuccess('Tratamiento archivado del plan'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo archivar el tratamiento.'); }),
    approve: () => approveMut({ variables: { id } }).then(() => { notifySuccess('Plan aprobado'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo aprobar el plan.'); }),
    start: () => startMut({ variables: { id } }).then(() => { notifySuccess('Plan iniciado'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo iniciar el plan.'); }),
    complete: () => completeMut({ variables: { id } }).then(() => { notifySuccess('Plan completado'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo completar el plan.'); }),
    cancel: (reason: string) => cancelMut({ variables: { id, input: { reason } } }).then(() => { notifySuccess('Plan cancelado'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo cancelar el plan.'); }),
    completeSession: (input: PlanMutationInput) => completeSessionMut({ variables: { input } }).then(() => { notifySuccess('Sesión completada'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo completar la sesión.'); }),
    createSessions: () => createSessionsMut({ variables: { planId: id } }).then(() => { notifySuccess('Sesiones generadas'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudieron generar las sesiones.'); }),
    createPayment: (input: {
      amount: number;
      method: PaymentMethod;
      paidAt?: string;
    }) => createPaymentMut({
      variables: { input: { treatmentPlanId: id, ...input } },
    }).then((result) => {
      notifySuccess('Pago registrado');
      void r();
      void refetchPayments();
      return result.data?.createTreatmentPlanPayment;
    }).catch((e) => {
      throw notifyMutationError(e, 'No se pudo registrar el pago.');
    }),
    refetch: r,
  };
}
