import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTreatmentPlan } from '@/hooks/useTreatmentPlans';
import { Card, CardContent } from '@/components/ui/card';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormField, FormMessage } from '@/components/ui/form-field';
import { NativeSelect } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ActionDialog } from '@/components/shared/ActionDialog';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { ErrorAlert } from '@/components/shared/ErrorAlert';
import { TreatmentCombobox } from '@/components/shared/TreatmentCombobox';
import type { TreatmentOption } from '@/hooks/useTreatmentOptions';
import { ArrowLeft, ClipboardList, CheckCircle, Play, XCircle, Plus, Archive } from 'lucide-react';
import { hasPermission } from '@/lib/auth';
import { formatCurrencyMXN } from '@/lib/formatters';
import {
  enumLabel,
  paymentMethodLabel,
  SESSION_STATUS_LABELS,
  TREATMENT_PLAN_STATUS_LABELS,
} from '@/lib/labels';
import type { PaymentMethod } from '@/hooks/useTreatmentPlans';

const STATUS_COLORS: Record<string, string> = { PROPOSED: 'bg-gray-100 text-gray-600', APPROVED: 'bg-blue-100 text-blue-700', IN_PROGRESS: 'bg-amber-100 text-amber-700', COMPLETED: 'bg-muted text-secondary', CANCELLED: 'bg-red-100 text-red-600' };

function ProgressBar({ pct }: { pct: number }) {
  return <div className="w-full bg-gray-200 rounded-full h-2"><div className="bg-secondary h-2 rounded-full transition-all" style={{ width: `${pct}%` }} /></div>;
}

function localDateTimeValue(date = new Date()): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export default function TreatmentPlanDetailPage() {
  const { patientId, planId } = useParams<{ patientId: string; planId: string }>();
  const { plan, payments = [], paymentsLoading = false, loading, error, addItem, archiveItem, approve, start, complete, cancel, completeSession, createSessions, createPayment } = useTreatmentPlan(planId || '');
  const [showAddItem, setShowAddItem] = useState(false);
  const [showCancel, setShowCancel] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState<{ id: string; name: string } | null>(null);
  const [itemForm, setItemForm] = useState({ treatmentId: '', quantity: 1, unitPrice: 0, estimatedDurationMinutes: 0, plannedSessions: 1, toothNumber: '', notes: '' });
  const [itemSaving, setItemSaving] = useState(false);
  const [itemError, setItemError] = useState('');
  const [pendingAction, setPendingAction] = useState('');
  const [actionError, setActionError] = useState('');
  const [showPayment, setShowPayment] = useState(false);
  const [paymentForm, setPaymentForm] = useState<{
    amount: string;
    method: PaymentMethod;
    paidAt: string;
  }>({ amount: '', method: 'CASH', paidAt: localDateTimeValue() });
  const [paymentSaving, setPaymentSaving] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const canViewFinancial = hasPermission('treatment_plan.financial.read');
  const canCreatePayment = hasPermission('treatment_plan.payment.create');
  const canApprove = hasPermission('treatment_plan.approve');
  const canStart = hasPermission('treatment_plan.start');
  const canComplete = hasPermission('treatment_plan.complete');
  const canCancel = hasPermission('treatment_plan.cancel');
  const canAddItem = hasPermission('treatment_plan_item.create');
  const canArchiveItem = hasPermission('treatment_plan_item.archive');
  const canCreateSessions = hasPermission('treatment_plan_session.create');
  const canCompleteSession = hasPermission('treatment_plan_session.complete');
  const canReadLab = hasPermission('laboratory_order.read');

  if (loading) return <div className="p-6 animate-pulse space-y-3"><div className="h-8 bg-gray-200 rounded w-1/3" /></div>;
  if (error || !plan) return <div className="p-6"><Card><CardContent className="py-8 text-center"><ClipboardList className="mx-auto h-12 w-12 text-gray-300 mb-3" /><p className="text-gray-500 mb-3">{error ? 'No se pudo cargar el plan de tratamiento.' : 'Plan no encontrado'}</p><Link to={`/patients/${patientId}/treatment-plans`} className={buttonVariants()}>Volver a planes</Link></CardContent></Card></div>;

  const statusAllowsItemChanges = ['PROPOSED', 'APPROVED'].includes(plan.status);
  const canTransition = plan.status !== 'COMPLETED' && plan.status !== 'CANCELLED';

  const runAction = async (
    key: string,
    action: () => Promise<unknown>,
    failureMessage: string,
  ) => {
    if (pendingAction) return;
    setPendingAction(key);
    setActionError('');
    try {
      await action();
    } catch {
      setActionError(failureMessage);
    } finally {
      setPendingAction('');
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemForm.treatmentId.trim() || itemSaving) return;
    setItemSaving(true);
    setItemError('');
    try {
      await addItem({ treatmentPlanId: plan.id, treatmentId: itemForm.treatmentId, quantity: itemForm.quantity, ...(canViewFinancial && itemForm.unitPrice ? { unitPrice: itemForm.unitPrice } : {}), estimatedDurationMinutes: itemForm.estimatedDurationMinutes || undefined, plannedSessions: itemForm.plannedSessions, toothNumber: itemForm.toothNumber ? parseInt(itemForm.toothNumber) : undefined, notes: itemForm.notes || undefined });
      setShowAddItem(false);
      setItemForm({ treatmentId: '', quantity: 1, unitPrice: 0, estimatedDurationMinutes: 0, plannedSessions: 1, toothNumber: '', notes: '' });
    } catch {
      setItemError('No se pudo agregar el tratamiento al plan.');
    } finally {
      setItemSaving(false);
    }
  };

  const handleTreatmentSelection = (
    treatmentId: string,
    treatment: TreatmentOption | null,
  ) => {
    setItemForm((previous) => ({
      ...previous,
      treatmentId,
      unitPrice: treatment?.price || 0,
      estimatedDurationMinutes: treatment?.estimatedDuration || 0,
    }));
  };

  const openPaymentDialog = () => {
    setPaymentForm({
      amount: '',
      method: 'CASH',
      paidAt: localDateTimeValue(),
    });
    setPaymentError('');
    setShowPayment(true);
  };

  const handlePayment = async (event: React.FormEvent) => {
    event.preventDefault();
    const amount = Number(paymentForm.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setPaymentError('Ingresa un monto mayor a cero.');
      return;
    }
    if (amount > plan.balance) {
      setPaymentError('El monto no puede superar el saldo pendiente.');
      return;
    }
    setPaymentSaving(true);
    setPaymentError('');
    try {
      await createPayment({
        amount,
        method: paymentForm.method,
        paidAt: new Date(paymentForm.paidAt).toISOString(),
      });
      setShowPayment(false);
    } catch {
      setPaymentError('No se pudo registrar el pago.');
    } finally {
      setPaymentSaving(false);
    }
  };

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-4">
      <div className="flex items-center gap-3">
        <Link
          to={`/patients/${patientId}/treatment-plans`}
          className={buttonVariants({ variant: 'outline', className: 'h-8 w-8 p-0' })}
          aria-label="Volver a planes de tratamiento"
        >
          <ArrowLeft size={16} />
        </Link>
        <div>
          <h1 className="text-xl font-bold font-heading">{plan.title}</h1>
          <p className="text-xs text-gray-500">{plan.description || 'Sin descripción'}</p>
        </div>
        {canReadLab && (
          <Link
            to={`/lab?patientId=${patientId}&treatmentPlanId=${plan.id}`}
            className={buttonVariants({ variant: 'secondary', className: 'ml-auto h-8 text-xs' })}
          >
            Órdenes de laboratorio
          </Link>
        )}
        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${STATUS_COLORS[plan.status]}`}>{enumLabel(TREATMENT_PLAN_STATUS_LABELS, plan.status)}</span>
      </div>

      {actionError && <ErrorAlert message={actionError} />}

      {/* Progress */}
      <Card><CardContent className="p-4 space-y-2">
        <div className="flex items-center justify-between text-sm"><span>Progreso</span><span className="font-semibold">{plan.progressPercentage}%</span></div>
        <ProgressBar pct={plan.progressPercentage} />
        <div className="flex justify-between text-xs text-gray-500">
          <span>{plan.totalCompletedSessions}/{plan.totalPlannedSessions} sesiones</span>
          {canViewFinancial && <span>{formatCurrencyMXN(plan.finalTotal)}</span>}
        </div>
      </CardContent></Card>

      {/* Actions */}
      {canTransition && (canApprove || canStart || canComplete || canCreateSessions || canCancel) && (
        <div className="flex gap-2 flex-wrap">
          {canApprove && plan.status === 'PROPOSED' && <Button onClick={() => runAction('approve', approve, 'No se pudo aprobar el plan.')} disabled={!!pendingAction}><CheckCircle data-icon="inline-start" />Aprobar</Button>}
          {canStart && plan.status === 'APPROVED' && <Button onClick={() => runAction('start', start, 'No se pudo iniciar el plan.')} disabled={!!pendingAction}><Play data-icon="inline-start" />Iniciar</Button>}
          {canComplete && plan.status === 'IN_PROGRESS' && <Button onClick={() => runAction('complete', complete, 'No se pudo completar el plan.')} disabled={!!pendingAction}><CheckCircle data-icon="inline-start" />Completar</Button>}
          {canCreateSessions && ['APPROVED', 'IN_PROGRESS'].includes(plan.status) && !plan.sessions?.length && <Button variant="secondary" onClick={() => runAction('sessions', createSessions, 'No se pudieron generar las sesiones.')} disabled={!!pendingAction}>Generar sesiones</Button>}
          {canCancel && <Button variant="outline" className="border-red-200 text-red-500" onClick={() => setShowCancel(true)} disabled={!!pendingAction}><XCircle data-icon="inline-start" />Cancelar</Button>}
        </div>
      )}

      {/* Items */}
      <Card><CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between"><h3 className="font-semibold text-sm">Tratamientos ({plan.items?.length || 0})</h3>{statusAllowsItemChanges && canAddItem && <Button variant="secondary" className="text-xs h-7" onClick={() => setShowAddItem(!showAddItem)}><Plus data-icon="inline-start" />Agregar</Button>}</div>
        {showAddItem && (
          <form onSubmit={handleAddItem} className="space-y-2 p-3 border rounded">
            <FormField>
              <Label htmlFor="plan-item-treatment">Tratamiento</Label>
              <TreatmentCombobox
                id="plan-item-treatment"
                value={itemForm.treatmentId}
                onValueChange={handleTreatmentSelection}
                disabled={itemSaving}
              />
            </FormField>
            <div className="grid gap-2 sm:grid-cols-3">
              <FormField><Label htmlFor="plan-item-quantity">Cantidad</Label><Input id="plan-item-quantity" type="number" min="1" value={itemForm.quantity} onChange={e => setItemForm(p => ({ ...p, quantity: +e.target.value }))} disabled={itemSaving} /></FormField>
              <FormField><Label htmlFor="plan-item-price">Precio unitario</Label><Input id="plan-item-price" type="number" min="0" value={itemForm.unitPrice} onChange={e => setItemForm(p => ({ ...p, unitPrice: +e.target.value }))} disabled={itemSaving || !canViewFinancial} /></FormField>
              <FormField><Label htmlFor="plan-item-sessions">Sesiones</Label><Input id="plan-item-sessions" type="number" min="1" value={itemForm.plannedSessions} onChange={e => setItemForm(p => ({ ...p, plannedSessions: +e.target.value }))} disabled={itemSaving} /></FormField>
            </div>
            {itemError && <FormMessage role="alert">{itemError}</FormMessage>}
            <div className="flex gap-2"><Button type="submit" size="xs" disabled={!itemForm.treatmentId.trim() || itemSaving}>{itemSaving ? 'Guardando...' : 'Guardar'}</Button><Button type="button" variant="outline" size="xs" onClick={() => setShowAddItem(false)} disabled={itemSaving}>Cancelar</Button></div>
          </form>
        )}
        {plan.items?.map(i => (
          <div key={i.id} className="flex items-center justify-between p-2 rounded text-sm border-b last:border-0">
            <div>
              <p className="font-medium">{i.treatmentName || `Tratamiento ${i.treatmentId.slice(0,8)}`}</p>
              <p className="text-xs text-gray-500">{i.quantity}x {canViewFinancial ? `${formatCurrencyMXN(i.unitPrice)} | ` : ''}{i.completedSessions}/{i.plannedSessions} sesiones | {i.toothNumber ? `Diente #${i.toothNumber}` : 'General'}</p>
            </div>
            <div className="text-right">{canViewFinancial && <p className="font-semibold text-sm">{formatCurrencyMXN(i.subtotal)}</p>}{statusAllowsItemChanges && canArchiveItem && <Button variant="destructive" size="icon-xs" className="mt-1" aria-label={`Archivar ${i.treatmentName || 'tratamiento'}`} onClick={() => setArchiveTarget({ id: i.id, name: i.treatmentName || 'tratamiento' })}><Archive /></Button>}</div>
          </div>
        ))}
      </CardContent></Card>

      {/* Sessions */}
      {plan.sessions?.length > 0 && (
        <Card><CardContent className="p-4 space-y-2">
          <h3 className="font-semibold text-sm">Sesiones</h3>
          {plan.sessions.map(s => (
            <div key={s.id} className="flex items-center justify-between p-2 rounded text-sm border-b last:border-0">
              <div><span className="font-medium">#{s.sessionNumber}</span> <span className={`text-xs px-1.5 py-0.5 rounded-full ${s.status === 'COMPLETED' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{enumLabel(SESSION_STATUS_LABELS, s.status)}</span></div>
              {canCompleteSession && s.status !== 'COMPLETED' && plan.status === 'IN_PROGRESS' && <Button variant="secondary" className="text-xs h-6" onClick={() => runAction(`session-${s.id}`, () => completeSession({ treatmentPlanId: plan.id, sessionNumber: s.sessionNumber }), 'No se pudo completar la sesión.')} disabled={!!pendingAction}>Completar</Button>}
            </div>
          ))}
        </CardContent></Card>
      )}

      {/* Financial summary */}
      {canViewFinancial && (
        <Card><CardContent className="p-4 space-y-2 text-sm">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold text-xs uppercase text-gray-500 tracking-wide">Resumen financiero</h3>
            {canCreatePayment && plan.balance > 0 && plan.status !== 'CANCELLED' && (
              <Button size="xs" type="button" onClick={openPaymentDialog}>
                Registrar pago
              </Button>
            )}
          </div>
          <div className="flex justify-between"><span>Subtotal</span><span>{formatCurrencyMXN(plan.estimatedTotal)}</span></div>
          {plan.discountAmount ? <div className="flex justify-between"><span>Descuento</span><span>-{formatCurrencyMXN(plan.discountAmount)}</span></div> : null}
          <div className="flex justify-between font-semibold border-t pt-1"><span>Total</span><span>{formatCurrencyMXN(plan.finalTotal)}</span></div>
          <div className="flex justify-between text-gray-500"><span>Pagado</span><span>{formatCurrencyMXN(plan.paidAmount)}</span></div>
          <div className="flex justify-between font-semibold text-secondary"><span>Saldo</span><span>{formatCurrencyMXN(plan.balance)}</span></div>
          <div className="border-t pt-2">
            <h4 className="mb-2 font-medium">Historial de pagos</h4>
            {paymentsLoading ? (
              <p className="text-muted-foreground">Cargando pagos...</p>
            ) : payments.length === 0 ? (
              <p className="text-muted-foreground">Aún no hay pagos registrados.</p>
            ) : (
              <ul className="space-y-2">
                {payments.map((payment) => (
                  <li key={payment.id} className="flex items-center justify-between gap-3 rounded-xl bg-muted/40 px-3 py-2">
                    <span>
                      <span className="block font-medium">{paymentMethodLabel(payment.method)}</span>
                      <span className="block text-xs text-muted-foreground">{new Date(payment.paidAt).toLocaleString('es-MX')}</span>
                    </span>
                    <span className="font-semibold">{formatCurrencyMXN(payment.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </CardContent></Card>
      )}

      {canCreatePayment && (
        <Dialog open={showPayment} onOpenChange={(open) => { if (!paymentSaving) setShowPayment(open); }} disablePointerDismissal>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Registrar pago</DialogTitle>
            </DialogHeader>
            <form onSubmit={handlePayment} className="space-y-4">
              <FormField>
                <Label htmlFor="plan-payment-amount">Monto</Label>
                <Input
                  id="plan-payment-amount"
                  type="number"
                  min="0.01"
                  max={plan.balance}
                  step="0.01"
                  value={paymentForm.amount}
                  onChange={(event) => setPaymentForm((previous) => ({ ...previous, amount: event.target.value }))}
                  disabled={paymentSaving}
                  required
                />
              </FormField>
              <FormField>
                <Label htmlFor="plan-payment-method">Método de pago</Label>
                <NativeSelect
                  id="plan-payment-method"
                  value={paymentForm.method}
                  onChange={(event) => setPaymentForm((previous) => ({ ...previous, method: event.target.value as PaymentMethod }))}
                  disabled={paymentSaving}
                >
                  {(['CASH', 'CARD', 'TRANSFER', 'OTHER'] as PaymentMethod[]).map((method) => (
                    <option key={method} value={method}>{paymentMethodLabel(method)}</option>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField>
                <Label htmlFor="plan-payment-date">Fecha y hora</Label>
                <Input
                  id="plan-payment-date"
                  type="datetime-local"
                  value={paymentForm.paidAt}
                  onChange={(event) => setPaymentForm((previous) => ({ ...previous, paidAt: event.target.value }))}
                  disabled={paymentSaving}
                  required
                />
              </FormField>
              {paymentError && <FormMessage role="alert">{paymentError}</FormMessage>}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setShowPayment(false)} disabled={paymentSaving}>Cancelar</Button>
                <Button type="submit" disabled={paymentSaving}>{paymentSaving ? 'Registrando...' : 'Registrar pago'}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {canCancel && (
        <ActionDialog
          open={showCancel}
          onClose={() => setShowCancel(false)}
          onSubmit={cancel}
          title="Cancelar plan"
          label="Motivo de cancelación"
          description="El plan dejará de estar disponible para nuevas sesiones."
          confirmLabel="Cancelar plan"
          pendingLabel="Cancelando..."
          errorMessage="No se pudo cancelar el plan."
          variant="destructive"
        />
      )}

      {archiveTarget && (
        <ConfirmDialog
          open
          onClose={() => setArchiveTarget(null)}
          onConfirm={() => archiveItem(archiveTarget.id)}
          title="Archivar tratamiento"
          description={`Se archivará ${archiveTarget.name} del plan de tratamiento.`}
          confirmLabel="Archivar tratamiento"
          pendingLabel="Archivando..."
          errorMessage="No se pudo archivar el tratamiento."
        />
      )}
    </div>
  );
}
