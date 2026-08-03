import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';
import { notifySuccess } from '@/lib/toast';
import { notifyMutationError } from '@/lib/mutationErrors';
import type { Page } from '@/types/gql';
import { useVisiblePolling } from './useVisiblePolling';

export type LaboratoryOrderStatus =
  | 'DRAFT'
  | 'REQUESTED'
  | 'SENT'
  | 'IN_PROGRESS'
  | 'READY'
  | 'DELIVERED'
  | 'CANCELLED';

export interface Laboratory {
  id: string;
  name: string;
  contactName?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  specialties: string[];
  estimatedTurnaroundDays?: number | null;
  notes?: string | null;
  isActive: boolean;
  createdById: string;
  updatedById?: string | null;
  deactivatedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LaboratoryOrder {
  id: string;
  patientId: string;
  patientName: string;
  staffId: string;
  dentistName: string;
  laboratoryId: string;
  laboratoryName: string;
  treatmentId?: string | null;
  treatmentName?: string | null;
  treatmentPlanId?: string | null;
  treatmentPlanItemId?: string | null;
  appointmentId?: string | null;
  orderNumber: string;
  workType: string;
  toothNumbers: number[];
  description: string;
  material?: string | null;
  shade?: string | null;
  status: LaboratoryOrderStatus;
  requestedAt?: string | null;
  sentAt?: string | null;
  expectedDeliveryAt?: string | null;
  readyAt?: string | null;
  receivedAt?: string | null;
  deliveredAt?: string | null;
  cancelledAt?: string | null;
  cancellationReason?: string | null;
  estimatedCost?: number | null;
  finalCost?: number | null;
  clinicalNotes?: string | null;
  internalNotes?: string | null;
  createdById: string;
  updatedById?: string | null;
  archivedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  isOverdue: boolean;
  isDueSoon: boolean;
  isReadyForPickup: boolean;
  history: {
    id: string;
    action: string;
    fromStatus?: LaboratoryOrderStatus | null;
    toStatus?: LaboratoryOrderStatus | null;
    notes?: string | null;
    changedById: string;
    createdAt: string;
  }[];
}

export interface LaboratoryOrderInput {
  patientId: string;
  staffId: string;
  laboratoryId: string;
  treatmentId?: string;
  treatmentPlanId?: string;
  treatmentPlanItemId?: string;
  appointmentId?: string;
  workType: string;
  toothNumbers: number[];
  description: string;
  material?: string;
  shade?: string;
  expectedDeliveryAt?: string;
  estimatedCost?: number;
  finalCost?: number;
  clinicalNotes?: string;
  internalNotes?: string;
}

export type LaboratoryOrderUpdateInput = Omit<LaboratoryOrderInput, 'patientId'>;

export interface LaboratoryOrderFilter {
  search?: string;
  status?: LaboratoryOrderStatus;
  patientId?: string;
  staffId?: string;
  laboratoryId?: string;
  treatmentId?: string;
  treatmentPlanId?: string;
  treatmentPlanItemId?: string;
  overdue?: boolean;
}

interface LaboratoryOrderSummary {
  total: number;
  overdueCount: number;
  dueSoonCount: number;
  readyForPickupCount: number;
  cancelledCount: number;
}

interface LaboratoryOrdersQueryData {
  laboratoryOrders: Page<LaboratoryOrder>;
  laboratoryOrderSummary: LaboratoryOrderSummary;
}

interface LaboratoryOrderQueryData {
  laboratoryOrderById: LaboratoryOrder | null;
}

interface LaboratoriesQueryData {
  laboratories: Page<Laboratory>;
}

interface CreateLaboratoryOrderMutationData {
  createLaboratoryOrder: LaboratoryOrder;
}

interface UpdateLaboratoryOrderMutationData {
  updateLaboratoryOrder: LaboratoryOrder;
}

export const ORDER_FIELDS = gql`
  fragment LaboratoryOrderFields on LaboratoryOrderPayload {
    id patientId patientName staffId dentistName laboratoryId laboratoryName
    treatmentId treatmentName treatmentPlanId treatmentPlanItemId appointmentId
    orderNumber workType toothNumbers description material shade status
    requestedAt sentAt expectedDeliveryAt readyAt receivedAt deliveredAt
    cancelledAt cancellationReason estimatedCost finalCost clinicalNotes internalNotes
    createdById updatedById archivedAt createdAt updatedAt
    isOverdue isDueSoon isReadyForPickup
    history { id action fromStatus toStatus notes changedById createdAt }
  }
`;

const ORDERS_QUERY = gql`
  ${ORDER_FIELDS}
  query LaboratoryOrders($filter: LaboratoryOrderFilterInput, $skip: Int, $take: Int) {
    laboratoryOrders(filter: $filter, skip: $skip, take: $take) {
      items { ...LaboratoryOrderFields }
      total skip take
    }
    laboratoryOrderSummary {
      total overdueCount dueSoonCount readyForPickupCount cancelledCount
    }
  }
`;

const ORDER_QUERY = gql`
  ${ORDER_FIELDS}
  query LaboratoryOrder($id: String!) {
    laboratoryOrderById(id: $id) { ...LaboratoryOrderFields }
  }
`;

const LABS_QUERY = gql`
  query Laboratories($filter: LaboratoryFilterInput, $skip: Int, $take: Int) {
    laboratories(filter: $filter, skip: $skip, take: $take) {
      items {
        id name contactName phone email address specialties estimatedTurnaroundDays
        notes isActive createdById updatedById deactivatedAt createdAt updatedAt
      }
      total skip take
    }
  }
`;

const CREATE_LAB = gql`
  mutation CreateLaboratory($input: CreateLaboratoryInput!) {
    createLaboratory(input: $input) { id name isActive }
  }
`;
const UPDATE_LAB = gql`
  mutation UpdateLaboratory($id: String!, $input: UpdateLaboratoryInput!) {
    updateLaboratory(id: $id, input: $input) { id name isActive }
  }
`;
const DEACTIVATE_LAB = gql`mutation DeactivateLaboratory($id: String!) { deactivateLaboratory(id: $id) { id isActive } }`;
const REACTIVATE_LAB = gql`mutation ReactivateLaboratory($id: String!) { reactivateLaboratory(id: $id) { id isActive } }`;

const CREATE_ORDER = gql`
  ${ORDER_FIELDS}
  mutation CreateLaboratoryOrder($input: CreateLaboratoryOrderInput!) {
    createLaboratoryOrder(input: $input) { ...LaboratoryOrderFields }
  }
`;
const UPDATE_ORDER = gql`
  ${ORDER_FIELDS}
  mutation UpdateLaboratoryOrder($id: String!, $input: UpdateLaboratoryOrderInput!) {
    updateLaboratoryOrder(id: $id, input: $input) { ...LaboratoryOrderFields }
  }
`;
const REQUEST_ORDER = gql`mutation RequestLaboratoryOrder($id: String!) { requestLaboratoryOrder(id: $id) { id status requestedAt } }`;
const SENT_ORDER = gql`mutation MarkLaboratoryOrderSent($id: String!, $input: MarkLaboratoryOrderSentInput!) { markLaboratoryOrderSent(id: $id, input: $input) { id status sentAt } }`;
const IN_PROGRESS_ORDER = gql`mutation MarkLaboratoryOrderInProgress($id: String!) { markLaboratoryOrderInProgress(id: $id) { id status } }`;
const READY_ORDER = gql`mutation MarkLaboratoryOrderReady($id: String!) { markLaboratoryOrderReady(id: $id) { id status readyAt } }`;
const DELIVER_ORDER = gql`mutation MarkLaboratoryOrderDelivered($id: String!, $input: MarkLaboratoryOrderDeliveredInput!) { markLaboratoryOrderDelivered(id: $id, input: $input) { id status deliveredAt finalCost } }`;
const CANCEL_ORDER = gql`mutation CancelLaboratoryOrder($id: String!, $input: CancelLaboratoryOrderInput!) { cancelLaboratoryOrder(id: $id, input: $input) { id status cancellationReason } }`;

export function useLaboratoryOrders(filter?: LaboratoryOrderFilter, skip = 0, take = 20) {
  const { data, loading, error, refetch } = useQuery<LaboratoryOrdersQueryData>(ORDERS_QUERY, {
    variables: { filter: filter || {}, skip, take },
  });
  const [requestMut, requestState] = useMutation(REQUEST_ORDER);
  const [sentMut, sentState] = useMutation(SENT_ORDER);
  const [progressMut, progressState] = useMutation(IN_PROGRESS_ORDER);
  const [readyMut, readyState] = useMutation(READY_ORDER);
  const [deliverMut, deliverState] = useMutation(DELIVER_ORDER);
  const [cancelMut, cancelState] = useMutation(CANCEL_ORDER);
  const r = () => refetch();
  useVisiblePolling(refetch, {
    paused: [requestState.loading, sentState.loading, progressState.loading, readyState.loading, deliverState.loading, cancelState.loading].some(Boolean),
  });

  return {
    orders: (data?.laboratoryOrders?.items || []) as LaboratoryOrder[],
    total: data?.laboratoryOrders?.total || 0,
    summary: data?.laboratoryOrderSummary || null,
    loading,
    error: error?.message || null,
    refetch: r,
    requestOrder: (id: string) => requestMut({ variables: { id } }).then(() => { notifySuccess('Orden solicitada'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo solicitar la orden.'); }),
    markSent: (id: string, sentAt: string) => sentMut({ variables: { id, input: { sentAt } } }).then(() => { notifySuccess('Orden enviada al laboratorio'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo marcar la orden como enviada.'); }),
    markInProgress: (id: string) => progressMut({ variables: { id } }).then(() => { notifySuccess('Orden en proceso'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo marcar la orden en proceso.'); }),
    markReady: (id: string) => readyMut({ variables: { id } }).then(() => { notifySuccess('Orden lista'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo marcar la orden como lista.'); }),
    markDelivered: (id: string, input: { receivedAt?: string; deliveredAt?: string; finalCost?: number; notes?: string }) => deliverMut({ variables: { id, input } }).then(() => { notifySuccess('Orden entregada'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo marcar la orden como entregada.'); }),
    cancelOrder: (id: string, reason: string) => cancelMut({ variables: { id, input: { reason } } }).then(() => { notifySuccess('Orden cancelada'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo cancelar la orden.'); }),
  };
}

export function useLaboratoryOrder(id: string) {
  const { data, loading, error, refetch } = useQuery<LaboratoryOrderQueryData>(ORDER_QUERY, {
    variables: { id },
    skip: !id,
  });
  const [updateMut, updateState] = useMutation(UPDATE_ORDER);
  useVisiblePolling(refetch, { paused: updateState.loading });
  return {
    order: (data?.laboratoryOrderById || null) as LaboratoryOrder | null,
    loading,
    error: error?.message || null,
    update: (input: Partial<LaboratoryOrderUpdateInput>) => updateMut({ variables: { id, input } }).then(() => { notifySuccess('Orden actualizada'); refetch(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo actualizar la orden.'); }),
    refetch,
  };
}

export function useLaboratories(filter?: { search?: string; isActive?: boolean }, skip = 0, take = 50) {
  const { data, loading, error, refetch } = useQuery<LaboratoriesQueryData>(LABS_QUERY, {
    variables: { filter: filter || {}, skip, take },
  });
  const [createMut, createState] = useMutation(CREATE_LAB);
  const [updateMut, updateState] = useMutation(UPDATE_LAB);
  const [deactivateMut, deactivateState] = useMutation(DEACTIVATE_LAB);
  const [reactivateMut, reactivateState] = useMutation(REACTIVATE_LAB);
  const r = () => refetch();
  useVisiblePolling(refetch, {
    paused: [createState.loading, updateState.loading, deactivateState.loading, reactivateState.loading].some(Boolean),
  });
  return {
    laboratories: (data?.laboratories?.items || []) as Laboratory[],
    total: data?.laboratories?.total || 0,
    loading,
    error: error?.message || null,
    create: (input: Partial<Laboratory>) => createMut({ variables: { input } }).then(() => { notifySuccess('Laboratorio creado'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo crear el laboratorio.'); }),
    update: (id: string, input: Partial<Laboratory>) => updateMut({ variables: { id, input } }).then(() => { notifySuccess('Laboratorio actualizado'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo actualizar el laboratorio.'); }),
    deactivate: (id: string) => deactivateMut({ variables: { id } }).then(() => { notifySuccess('Laboratorio desactivado'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo desactivar el laboratorio.'); }),
    reactivate: (id: string) => reactivateMut({ variables: { id } }).then(() => { notifySuccess('Laboratorio reactivado'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo reactivar el laboratorio.'); }),
    refetch: r,
  };
}

export function useLaboratoryOrderMutations() {
  const [createMut] = useMutation<CreateLaboratoryOrderMutationData>(CREATE_ORDER);
  const [updateMut] = useMutation<UpdateLaboratoryOrderMutationData>(UPDATE_ORDER);
  return {
    createOrder: (input: LaboratoryOrderInput) => createMut({ variables: { input } }).then((res) => { notifySuccess('Orden de laboratorio creada'); return res; }).catch((e) => { throw notifyMutationError(e, 'No se pudo crear la orden de laboratorio.'); }),
    updateOrder: (id: string, input: LaboratoryOrderUpdateInput) =>
      updateMut({ variables: { id, input } }).then((res) => { notifySuccess('Orden de laboratorio actualizada'); return res; }).catch((e) => { throw notifyMutationError(e, 'No se pudo actualizar la orden de laboratorio.'); }),
  };
}
