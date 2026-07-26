import { Link, useSearchParams } from 'react-router-dom';
import { FlaskConical, Plus, Search, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { useLaboratoryOrders, type LaboratoryOrderStatus } from '@/hooks/useLaboratoryOrders';
import { hasPermission } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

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

function dateLabel(value?: string | null) {
  return value ? new Date(value).toLocaleDateString() : 'Sin fecha';
}

function statusVariant(status: LaboratoryOrderStatus) {
  if (status === 'CANCELLED') return 'destructive';
  if (status === 'READY' || status === 'DELIVERED') return 'secondary';
  return 'outline';
}

export default function LaboratoryOrdersPage() {
  const [params, setParams] = useSearchParams();
  const search = params.get('search') || '';
  const status = (params.get('status') || undefined) as LaboratoryOrderStatus | undefined;
  const patientId = params.get('patientId') || undefined;
  const treatmentPlanId = params.get('treatmentPlanId') || undefined;
  const page = Number(params.get('page') || '0');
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
      overdue: params.get('overdue') === 'true' || undefined,
    },
    page * take,
    take,
  );

  const updateParam = (key: string, value?: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
  };

  const handleAction = async (action: string, id: string) => {
    if (action === 'request') await requestOrder(id);
    if (action === 'sent') {
      const sentAt = window.prompt('Fecha de envío (YYYY-MM-DD)', new Date().toISOString().slice(0, 10));
      if (sentAt) await markSent(id, `${sentAt}T00:00:00.000Z`);
    }
    if (action === 'progress') await markInProgress(id);
    if (action === 'ready') await markReady(id);
    if (action === 'deliver') {
      const finalCostRaw = window.prompt('Costo final opcional');
      const finalCost = finalCostRaw ? Number(finalCostRaw) : undefined;
      await markDelivered(id, { finalCost });
    }
    if (action === 'cancel') {
      const reason = window.prompt('Motivo de cancelación');
      if (reason?.trim()) await cancelOrder(id, reason);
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
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-heading font-bold flex items-center gap-2"><FlaskConical className="size-6" /> Laboratorio</h1>
          <p className="text-sm text-muted-foreground">Seguimiento de trabajos enviados a laboratorios externos.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/lab/laboratories"><Button variant="outline">Catálogo</Button></Link>
          {canCreate && <Link to={`/lab/new${patientId ? `?patientId=${patientId}` : ''}`}><Button><Plus className="size-4" /> Nueva orden</Button></Link>}
        </div>
      </div>

      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <Card><CardContent className="p-3 text-sm"><Clock className="size-4 text-muted-foreground" /> Total <strong>{summary.total}</strong></CardContent></Card>
          <Card><CardContent className="p-3 text-sm"><AlertTriangle className="size-4 text-amber-600" /> Atrasadas <strong>{summary.overdueCount}</strong></CardContent></Card>
          <Card><CardContent className="p-3 text-sm"><Clock className="size-4 text-blue-600" /> Próximas <strong>{summary.dueSoonCount}</strong></CardContent></Card>
          <Card><CardContent className="p-3 text-sm"><CheckCircle2 className="size-4 text-green-600" /> Listas <strong>{summary.readyForPickupCount}</strong></CardContent></Card>
        </div>
      )}

      <Card><CardContent className="p-3 space-y-3">
        <div className="flex flex-col md:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input className="pl-9" placeholder="Buscar por número, paciente o laboratorio" value={search} onChange={(e) => updateParam('search', e.target.value)} />
          </div>
          <NativeSelect value={status || ''} onChange={(e) => updateParam('status', e.target.value || undefined)} className="md:w-52">
            {STATUS_OPTIONS.map((option) => <option key={option.label} value={option.value || ''}>{option.label}</option>)}
          </NativeSelect>
          <Button variant={params.get('overdue') ? 'default' : 'outline'} onClick={() => updateParam('overdue', params.get('overdue') ? undefined : 'true')}>Atrasadas</Button>
        </div>
      </CardContent></Card>

      {loading && <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>}
      {error && <Card><CardContent className="py-8 text-center text-destructive">{error}</CardContent></Card>}
      {!loading && !error && orders.length === 0 && <Card><CardContent className="py-12 text-center text-muted-foreground">No hay órdenes de laboratorio.</CardContent></Card>}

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
                  <p>Solicitada: {dateLabel(order.requestedAt)}</p>
                  <p>Entrega estimada: {dateLabel(order.expectedDeliveryAt)}</p>
                  <p>{canReadCost ? `Costo: $${(order.finalCost ?? order.estimatedCost ?? 0).toFixed(2)}` : 'Costo: sin permiso'}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link to={`/lab/${order.id}`}><Button variant="outline" className="h-8 text-xs">Detalle</Button></Link>
                {canUpdate && !['DELIVERED', 'CANCELLED'].includes(order.status) && <Link to={`/lab/${order.id}/edit`}><Button variant="outline" className="h-8 text-xs">Editar</Button></Link>}
                {canRequest && order.status === 'DRAFT' && <Button className="h-8 text-xs" onClick={() => handleAction('request', order.id)}>Solicitar</Button>}
                {canSend && order.status === 'REQUESTED' && <Button className="h-8 text-xs" onClick={() => handleAction('sent', order.id)}>Enviar</Button>}
                {canProgress && order.status === 'SENT' && <Button className="h-8 text-xs" onClick={() => handleAction('progress', order.id)}>En proceso</Button>}
                {canReady && order.status === 'IN_PROGRESS' && <Button className="h-8 text-xs" onClick={() => handleAction('ready', order.id)}>Lista</Button>}
                {canDeliver && order.status === 'READY' && <Button className="h-8 text-xs" onClick={() => handleAction('deliver', order.id)}>Entregar</Button>}
                {canCancel && !['DELIVERED', 'CANCELLED'].includes(order.status) && <Button variant="outline" className="h-8 text-xs border-red-200 text-red-500" onClick={() => handleAction('cancel', order.id)}>Cancelar</Button>}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {total > take && (
        <div className="flex justify-center gap-2">
          <Button variant="outline" disabled={page === 0} onClick={() => updateParam('page', String(page - 1))}>Anterior</Button>
          <Button variant="outline" disabled={(page + 1) * take >= total} onClick={() => updateParam('page', String(page + 1))}>Siguiente</Button>
        </div>
      )}
    </div>
  );
}
