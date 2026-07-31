import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FlaskConical, Plus, Search, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { useLaboratoryOrders, type LaboratoryOrderStatus } from '@/hooks/useLaboratoryOrders';
import { useQueryParams } from '@/hooks/useQueryParams';
import { hasPermission } from '@/lib/auth';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { CardListSkeleton } from '@/components/shared/CardListSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { formatDate } from '@/lib/formatters';
import { PageHeader } from '@/components/shared/PageHeader';
import { ActionDialog } from '@/components/shared/ActionDialog';
import { ErrorAlert } from '@/components/shared/ErrorAlert';

type PendingOrderAction = {
  type: 'sent' | 'deliver' | 'cancel';
  orderId: string;
};

const STATUS_LABELS: Record<LaboratoryOrderStatus, string> = {
  DRAFT: 'Borrador',
  REQUESTED: 'Solicitada',
  SENT: 'Enviada',
  IN_PROGRESS: 'En proceso',
  READY: 'Lista',
  DELIVERED: 'Entregada',
  CANCELLED: 'Cancelada',
};

const STATUS_OPTIONS: { label: string; value?: LaboratoryOrderStatus }[] = [
  { label: 'Todos' },
  { label: 'Borrador', value: 'DRAFT' },
  { label: 'Solicitada', value: 'REQUESTED' },
  { label: 'Enviada', value: 'SENT' },
  { label: 'En proceso', value: 'IN_PROGRESS' },
  { label: 'Lista', value: 'READY' },
  { label: 'Entregada', value: 'DELIVERED' },
  { label: 'Cancelada', value: 'CANCELLED' },
];

function statusVariant(status: LaboratoryOrderStatus) {
  if (status === 'CANCELLED') return 'destructive';
  if (status === 'READY' || status === 'DELIVERED') return 'secondary';
  return 'outline';
}

export default function LaboratoryOrdersPage() {
  const [pendingAction, setPendingAction] = useState<PendingOrderAction | null>(null);
  const [runningAction, setRunningAction] = useState('');
  const [actionError, setActionError] = useState('');
  const { get, set } = useQueryParams();
  const search = get('search') || '';
  const status = (get('status') || undefined) as LaboratoryOrderStatus | undefined;
  const patientId = get('patientId') || undefined;
  const treatmentPlanId = get('treatmentPlanId') || undefined;
  const page = Number(get('page') || '0');
  const take = 10;

  const canCreate = hasPermission('laboratory_order.create');
  const canReadCost = hasPermission('laboratory_order.cost.read');
  const canUpdate = hasPermission('laboratory_order.update');
  const canCancel = hasPermission('laboratory_order.cancel');
  const canRequest = hasPermission('laboratory_order.request');
  const canSend = hasPermission('laboratory_order.send');
  const canProgress = hasPermission('laboratory_order.mark_in_progress');
  const canReady = hasPermission('laboratory_order.mark_ready');
  const canDeliver = hasPermission('laboratory_order.deliver');

  const {
    orders,
    total,
    summary,
    loading,
    error,
    requestOrder,
    markSent,
    markInProgress,
    markReady,
    markDelivered,
    cancelOrder,
  } = useLaboratoryOrders(
    {
      search: search || undefined,
      status,
      patientId,
      treatmentPlanId,
      overdue: get('overdue') === 'true' || undefined,
    },
    page * take,
    take,
  );

  const runDirectAction = async (
    key: string,
    operation: () => Promise<unknown>,
    failureMessage: string,
  ) => {
    if (runningAction) return;
    setRunningAction(key);
    setActionError('');
    try {
      await operation();
    } catch {
      setActionError(failureMessage);
    } finally {
      setRunningAction('');
    }
  };

  const handleAction = async (action: string, id: string) => {
    if (runningAction) return;
    if (action === 'request') {
      await runDirectAction(
        `request:${id}`,
        () => requestOrder(id),
        'No se pudo solicitar la orden.',
      );
    }
    if (action === 'sent') setPendingAction({ type: 'sent', orderId: id });
    if (action === 'progress') {
      await runDirectAction(
        `progress:${id}`,
        () => markInProgress(id),
        'No se pudo marcar la orden en proceso.',
      );
    }
    if (action === 'ready') {
      await runDirectAction(
        `ready:${id}`,
        () => markReady(id),
        'No se pudo marcar la orden como lista.',
      );
    }
    if (action === 'deliver') setPendingAction({ type: 'deliver', orderId: id });
    if (action === 'cancel') setPendingAction({ type: 'cancel', orderId: id });
  };

  const handleActionSubmit = async (value: string) => {
    if (!pendingAction) return;

    if (pendingAction.type === 'sent') {
      await markSent(pendingAction.orderId, `${value}T00:00:00.000Z`);
    }
    if (pendingAction.type === 'deliver') {
      await markDelivered(pendingAction.orderId, {
        finalCost: value ? Number(value) : undefined,
      });
    }
    if (pendingAction.type === 'cancel') {
      await cancelOrder(pendingAction.orderId, value);
    }
  };

  if (!hasPermission('laboratory_order.read')) {
    return (
      <div className="p-6">
        <Card><CardContent className="py-12 text-center text-muted-foreground">Sin permisos para ver órdenes de laboratorio.</CardContent></Card>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-4">
      <PageHeader
        responsive
        title={<><FlaskConical className="size-6" /> Laboratorio</>}
        description="Seguimiento de trabajos enviados a laboratorios externos."
        action={<>
          <Link to="/lab/laboratories" className={buttonVariants({ variant: 'outline' })}>Catálogo</Link>
          {canCreate && <Link to={`/lab/new${patientId ? `?patientId=${patientId}` : ''}`} className={buttonVariants()}><Plus className="size-4" /> Nueva orden</Link>}
        </>}
      />

      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <Card><CardContent className="p-3 text-sm"><Clock className="size-4 text-muted-foreground" /> Total <strong>{summary.total}</strong></CardContent></Card>
          <Card><CardContent className="p-3 text-sm"><AlertTriangle className="size-4 text-amber-600" /> Atrasadas <strong>{summary.overdueCount}</strong></CardContent></Card>
          <Card><CardContent className="p-3 text-sm"><Clock className="size-4 text-blue-600" /> Próximas <strong>{summary.dueSoonCount}</strong></CardContent></Card>
          <Card><CardContent className="p-3 text-sm"><CheckCircle2 className="size-4 text-green-600" /> Listas <strong>{summary.readyForPickupCount}</strong></CardContent></Card>
        </div>
      )}

      {actionError && <ErrorAlert message={actionError} />}

      <Card><CardContent className="p-3 space-y-3">
        <div className="flex flex-col md:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input aria-label="Buscar órdenes de laboratorio" className="pl-9" placeholder="Buscar por número, paciente o laboratorio" value={search} onChange={(e) => set('search', e.target.value)} />
          </div>
          <NativeSelect aria-label="Filtrar por estado" value={status || ''} onChange={(e) => set('status', e.target.value || undefined)} className="md:w-52">
            {STATUS_OPTIONS.map((option) => <option key={option.label} value={option.value || ''}>{option.label}</option>)}
          </NativeSelect>
          <Button variant={get('overdue') ? 'default' : 'outline'} onClick={() => set('overdue', get('overdue') ? undefined : 'true')}>Atrasadas</Button>
        </div>
      </CardContent></Card>

      {loading && orders.length === 0 && <CardListSkeleton count={4} className="h-28 rounded-2xl" />}
      {error && <Card><CardContent className="py-8 text-center text-destructive">{error}</CardContent></Card>}
      {!loading && !error && orders.length === 0 && <EmptyState message="No hay órdenes de laboratorio." />}

      <div className="space-y-2">
        {orders.map((order) => (
          <Card key={order.id} className={order.isOverdue ? 'border-amber-300' : ''}>
            <CardContent className="p-4 space-y-3">
              <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link className="font-semibold hover:underline" to={`/lab/${order.id}`}>{order.orderNumber}</Link>
                    <Badge variant={statusVariant(order.status)}>{STATUS_LABELS[order.status]}</Badge>
                    {order.isOverdue && <Badge variant="outline">Atrasada</Badge>}
                    {order.isDueSoon && <Badge variant="outline">Próxima a vencer</Badge>}
                    {order.isReadyForPickup && <Badge variant="secondary">Lista para recoger</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground">{order.patientName} · {order.dentistName} · {order.laboratoryName}</p>
                  <p className="text-sm">{order.workType} · Piezas {order.toothNumbers.join(', ')} · {order.description}</p>
                </div>
                <div className="text-sm md:text-right">
                  <p>Solicitada: {formatDate(order.requestedAt)}</p>
                  <p>Entrega estimada: {formatDate(order.expectedDeliveryAt)}</p>
                  <p>{canReadCost ? `Costo: $${(order.finalCost ?? order.estimatedCost ?? 0).toFixed(2)}` : 'Costo: sin permiso'}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link to={`/lab/${order.id}`} className={buttonVariants({ variant: 'outline', className: 'h-8 text-xs' })}>Detalle</Link>
                {canUpdate && !['DELIVERED', 'CANCELLED'].includes(order.status) && <Link to={`/lab/${order.id}/edit`} className={buttonVariants({ variant: 'outline', className: 'h-8 text-xs' })}>Editar</Link>}
                {canRequest && order.status === 'DRAFT' && <Button className="h-8 text-xs" disabled={Boolean(runningAction)} onClick={() => handleAction('request', order.id)}>{runningAction === `request:${order.id}` ? 'Solicitando...' : 'Solicitar'}</Button>}
                {canSend && order.status === 'REQUESTED' && <Button className="h-8 text-xs" disabled={Boolean(runningAction)} onClick={() => handleAction('sent', order.id)}>Enviar</Button>}
                {canProgress && order.status === 'SENT' && <Button className="h-8 text-xs" disabled={Boolean(runningAction)} onClick={() => handleAction('progress', order.id)}>{runningAction === `progress:${order.id}` ? 'Guardando...' : 'En proceso'}</Button>}
                {canReady && order.status === 'IN_PROGRESS' && <Button className="h-8 text-xs" disabled={Boolean(runningAction)} onClick={() => handleAction('ready', order.id)}>{runningAction === `ready:${order.id}` ? 'Guardando...' : 'Lista'}</Button>}
                {canDeliver && order.status === 'READY' && <Button className="h-8 text-xs" disabled={Boolean(runningAction)} onClick={() => handleAction('deliver', order.id)}>Entregar</Button>}
                {canCancel && !['DELIVERED', 'CANCELLED'].includes(order.status) && <Button variant="outline" className="h-8 text-xs border-red-200 text-red-500" disabled={Boolean(runningAction)} onClick={() => handleAction('cancel', order.id)}>Cancelar</Button>}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {total > take && (
        <div className="flex justify-center gap-2">
          <Button variant="outline" disabled={page === 0} onClick={() => set('page', String(page - 1))}>Anterior</Button>
          <Button variant="outline" disabled={(page + 1) * take >= total} onClick={() => set('page', String(page + 1))}>Siguiente</Button>
        </div>
      )}

      {pendingAction && (
        <ActionDialog
          open
          onClose={() => setPendingAction(null)}
          onSubmit={handleActionSubmit}
          title={
            pendingAction.type === 'sent'
              ? 'Enviar orden'
              : pendingAction.type === 'deliver'
                ? 'Entregar orden'
                : 'Cancelar orden'
          }
          label={
            pendingAction.type === 'sent'
              ? 'Fecha de envío'
              : pendingAction.type === 'deliver'
                ? 'Costo final (opcional)'
                : 'Motivo de cancelación'
          }
          description={
            pendingAction.type === 'cancel'
              ? 'Esta acción cancelará la orden de laboratorio.'
              : undefined
          }
          type={
            pendingAction.type === 'sent'
              ? 'date'
              : pendingAction.type === 'deliver'
                ? 'number'
                : 'text'
          }
          defaultValue={
            pendingAction.type === 'sent'
              ? new Date().toISOString().slice(0, 10)
              : ''
          }
          required={pendingAction.type !== 'deliver'}
          confirmLabel={
            pendingAction.type === 'sent'
              ? 'Enviar orden'
              : pendingAction.type === 'deliver'
                ? 'Entregar orden'
                : 'Cancelar orden'
          }
          pendingLabel="Guardando..."
          errorMessage={
            pendingAction.type === 'sent'
              ? 'No se pudo enviar la orden.'
              : pendingAction.type === 'deliver'
                ? 'No se pudo entregar la orden.'
                : 'No se pudo cancelar la orden.'
          }
          variant={pendingAction.type === 'cancel' ? 'destructive' : 'default'}
        />
      )}
    </div>
  );
}
