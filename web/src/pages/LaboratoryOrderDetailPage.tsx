import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, FlaskConical } from 'lucide-react';
import { useLaboratoryOrder, useLaboratoryOrders, type LaboratoryOrderStatus } from '@/hooks/useLaboratoryOrders';
import { hasPermission } from '@/lib/auth';
import { formatDateTime } from '@/lib/formatters';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ActionDialog } from '@/components/shared/ActionDialog';
import { ErrorAlert } from '@/components/shared/ErrorAlert';

type PendingOrderAction = 'sent' | 'cancel';

const STATUS_LABELS: Record<LaboratoryOrderStatus, string> = {
  DRAFT: 'Borrador',
  REQUESTED: 'Solicitada',
  SENT: 'Enviada',
  IN_PROGRESS: 'En proceso',
  READY: 'Lista',
  DELIVERED: 'Entregada',
  CANCELLED: 'Cancelada',
};

export default function LaboratoryOrderDetailPage() {
  const [pendingAction, setPendingAction] = useState<PendingOrderAction | null>(null);
  const [runningAction, setRunningAction] = useState('');
  const [actionError, setActionError] = useState('');
  const { orderId } = useParams<{ orderId: string }>();
  const { order, loading, error, refetch } = useLaboratoryOrder(orderId || '');
  const actions = useLaboratoryOrders();
  const canCost = hasPermission('laboratory_order.cost.read');
  const canUpdate = hasPermission('laboratory_order.update');
  const canCancel = hasPermission('laboratory_order.cancel');

  const runAction = async (action: string) => {
    if (!order || runningAction) return;
    if (action === 'sent') {
      setPendingAction('sent');
      return;
    }
    if (action === 'cancel') {
      setPendingAction('cancel');
      return;
    }

    setRunningAction(action);
    setActionError('');
    try {
      if (action === 'request') await actions.requestOrder(order.id);
      if (action === 'progress') await actions.markInProgress(order.id);
      if (action === 'ready') await actions.markReady(order.id);
      if (action === 'deliver') await actions.markDelivered(order.id, {});
      await refetch();
    } catch {
      setActionError('No se pudo actualizar el estado de la orden.');
    } finally {
      setRunningAction('');
    }
  };

  const submitPendingAction = async (value: string) => {
    if (!order || !pendingAction) return;

    if (pendingAction === 'sent') {
      await actions.markSent(order.id, `${value}T00:00:00.000Z`);
    } else {
      await actions.cancelOrder(order.id, value);
    }
    await refetch();
  };

  if (loading && !order) return <div className="p-6 animate-pulse">Cargando orden...</div>;
  if (error || !order) return <div className="p-6"><Card><CardContent className="py-12 text-center text-destructive">{error || 'Orden no encontrada'}</CardContent></Card></div>;

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-4">
      <div className="flex items-start gap-3">
        <Link
          to="/lab"
          className={buttonVariants({ variant: 'outline', className: 'h-8 w-8 p-0' })}
          aria-label="Volver a órdenes de laboratorio"
        >
          <ArrowLeft className="size-4" />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-heading font-bold flex items-center gap-2"><FlaskConical className="size-6" /> {order.orderNumber}</h1>
          <p className="text-sm text-muted-foreground">{order.patientName} · {order.laboratoryName}</p>
        </div>
        <Badge variant={order.status === 'CANCELLED' ? 'destructive' : 'secondary'}>{STATUS_LABELS[order.status]}</Badge>
      </div>

      {(order.isOverdue || order.isDueSoon || order.isReadyForPickup) && (
        <Card className="border-amber-300">
          <CardContent className="p-3 text-sm flex gap-2">
            <AlertTriangle className="size-4 text-amber-600" />
            <div>
              {order.isOverdue && <p>Orden atrasada: la entrega estimada ya venció.</p>}
              {order.isDueSoon && <p>Orden próxima a vencer.</p>}
              {order.isReadyForPickup && <p>Orden lista para recoger.</p>}
            </div>
          </CardContent>
        </Card>
      )}

      {actionError && <ErrorAlert message={actionError} />}

      <div className="flex flex-wrap gap-2">
        {canUpdate && !['DELIVERED', 'CANCELLED'].includes(order.status) && <Link to={`/lab/${order.id}/edit`} className={buttonVariants({ variant: 'outline' })}>Editar</Link>}
        {hasPermission('laboratory_order.request') && order.status === 'DRAFT' && <Button disabled={Boolean(runningAction)} onClick={() => runAction('request')}>{runningAction === 'request' ? 'Solicitando...' : 'Solicitar'}</Button>}
        {hasPermission('laboratory_order.send') && order.status === 'REQUESTED' && <Button disabled={Boolean(runningAction)} onClick={() => runAction('sent')}>Enviar</Button>}
        {hasPermission('laboratory_order.mark_in_progress') && order.status === 'SENT' && <Button disabled={Boolean(runningAction)} onClick={() => runAction('progress')}>{runningAction === 'progress' ? 'Guardando...' : 'Marcar en proceso'}</Button>}
        {hasPermission('laboratory_order.mark_ready') && order.status === 'IN_PROGRESS' && <Button disabled={Boolean(runningAction)} onClick={() => runAction('ready')}>{runningAction === 'ready' ? 'Guardando...' : 'Marcar lista'}</Button>}
        {hasPermission('laboratory_order.deliver') && order.status === 'READY' && <Button disabled={Boolean(runningAction)} onClick={() => runAction('deliver')}><CheckCircle2 data-icon="inline-start" /> {runningAction === 'deliver' ? 'Entregando...' : 'Entregar'}</Button>}
        {canCancel && !['DELIVERED', 'CANCELLED'].includes(order.status) && <Button variant="outline" className="border-red-200 text-red-500" disabled={Boolean(runningAction)} onClick={() => runAction('cancel')}>Cancelar</Button>}
      </div>

      <div className="grid md:grid-cols-2 gap-3">
        <Card><CardContent className="p-4 space-y-2 text-sm">
          <h2 className="font-semibold text-sm">Datos clínicos</h2>
          <p><span className="text-muted-foreground">Paciente:</span> {order.patientName}</p>
          <p><span className="text-muted-foreground">Odontólogo:</span> {order.dentistName}</p>
          <p><span className="text-muted-foreground">Tratamiento:</span> {order.treatmentName || '—'}</p>
          <p><span className="text-muted-foreground">Plan:</span> {order.treatmentPlanId ? <Link className="underline" to={`/patients/${order.patientId}/treatment-plans/${order.treatmentPlanId}`}>Ver plan</Link> : '—'}</p>
          <p><span className="text-muted-foreground">Piezas:</span> {order.toothNumbers.join(', ')}</p>
        </CardContent></Card>

        <Card><CardContent className="p-4 space-y-2 text-sm">
          <h2 className="font-semibold text-sm">Laboratorio y fechas</h2>
          <p><span className="text-muted-foreground">Laboratorio:</span> {order.laboratoryName}</p>
          <p><span className="text-muted-foreground">Solicitada:</span> {formatDateTime(order.requestedAt)}</p>
          <p><span className="text-muted-foreground">Enviada:</span> {formatDateTime(order.sentAt)}</p>
          <p><span className="text-muted-foreground">Entrega estimada:</span> {formatDateTime(order.expectedDeliveryAt)}</p>
          <p><span className="text-muted-foreground">Lista:</span> {formatDateTime(order.readyAt)}</p>
          <p><span className="text-muted-foreground">Entregada:</span> {formatDateTime(order.deliveredAt)}</p>
        </CardContent></Card>
      </div>

      <Card><CardContent className="p-4 space-y-2 text-sm">
        <h2 className="font-semibold text-sm">Trabajo</h2>
        <p><span className="text-muted-foreground">Tipo:</span> {order.workType}</p>
        <p><span className="text-muted-foreground">Material:</span> {order.material || '—'}</p>
        <p><span className="text-muted-foreground">Tono/color:</span> {order.shade || '—'}</p>
        <p className="whitespace-pre-wrap">{order.description}</p>
        {order.clinicalNotes && <p className="text-muted-foreground whitespace-pre-wrap">Notas clínicas: {order.clinicalNotes}</p>}
        {order.internalNotes && <p className="text-muted-foreground whitespace-pre-wrap">Notas internas: {order.internalNotes}</p>}
      </CardContent></Card>

      <Card><CardContent className="p-4 space-y-2 text-sm">
        <h2 className="font-semibold text-sm">Costos</h2>
        {canCost ? (
          <>
            <p>Estimado: ${order.estimatedCost?.toFixed(2) || '0.00'}</p>
            <p>Final: ${order.finalCost?.toFixed(2) || '0.00'}</p>
          </>
        ) : <p className="text-muted-foreground">Sin permiso para ver costos.</p>}
      </CardContent></Card>

      <Card><CardContent className="p-4">
        <h2 className="font-semibold text-sm mb-3">Historial</h2>
        {order.history.length === 0 && <p className="text-sm text-muted-foreground">Sin eventos.</p>}
        <div className="space-y-2">
          {order.history.map((event) => (
            <div key={event.id} className="border-b last:border-0 pb-2 text-sm">
              <p className="font-medium">{event.action}</p>
              <p className="text-xs text-muted-foreground">{formatDateTime(event.createdAt)} · {event.fromStatus || '—'} → {event.toStatus || '—'}</p>
              {event.notes && <p className="text-xs">{event.notes}</p>}
            </div>
          ))}
        </div>
      </CardContent></Card>

      {pendingAction && (
        <ActionDialog
          open
          onClose={() => setPendingAction(null)}
          onSubmit={submitPendingAction}
          title={pendingAction === 'sent' ? 'Enviar orden' : 'Cancelar orden'}
          label={pendingAction === 'sent' ? 'Fecha de envío' : 'Motivo de cancelación'}
          description={
            pendingAction === 'cancel'
              ? 'Esta acción cancelará la orden de laboratorio.'
              : undefined
          }
          type={pendingAction === 'sent' ? 'date' : 'text'}
          defaultValue={
            pendingAction === 'sent' ? new Date().toISOString().slice(0, 10) : ''
          }
          confirmLabel={pendingAction === 'sent' ? 'Enviar orden' : 'Cancelar orden'}
          pendingLabel="Guardando..."
          errorMessage={
            pendingAction === 'sent'
              ? 'No se pudo enviar la orden.'
              : 'No se pudo cancelar la orden.'
          }
          variant={pendingAction === 'cancel' ? 'destructive' : 'default'}
        />
      )}
    </div>
  );
}
