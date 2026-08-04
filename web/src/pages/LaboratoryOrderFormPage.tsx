import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useStaff } from '@/hooks/useStaff';
import { useTreatments } from '@/hooks/useTreatments';
import {
  useLaboratories,
  useLaboratoryOrder,
  useLaboratoryOrderMutations,
  type LaboratoryOrderInput,
  type LaboratoryOrderUpdateInput,
} from '@/hooks/useLaboratoryOrders';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormField, FormMessage } from '@/components/ui/form-field';
import { Textarea } from '@/components/ui/textarea';
import { NativeSelect } from '@/components/ui/select';
import { PatientCombobox } from '@/components/shared/PatientCombobox';
import { DatePicker } from '@/components/shared/DatePicker';
import { isCalendarDateBefore, toLocalDateInputValue } from '@/lib/date';
import { getGraphQLErrorMessage } from '@/lib/mutationErrors';

const PLANS_QUERY = gql`
  query PatientPlansForLab($patientId: String!) {
    treatmentPlansByPatient(patientId: $patientId) {
      items {
        id title status
        items { id treatmentName toothNumber }
      }
    }
  }
`;

const WORK_TYPES = [
  'CROWN',
  'BRIDGE',
  'DENTURE',
  'ORTHODONTIC_APPLIANCE',
  'NIGHT_GUARD',
  'IMPLANT_COMPONENT',
  'VENEER',
  'OTHER',
];

interface PlanItemOption {
  id: string;
  treatmentName: string;
  toothNumber?: number | null;
}

interface PlanOption {
  id: string;
  title: string;
  status: string;
  items: PlanItemOption[];
}

interface PatientPlansForLabData {
  treatmentPlansByPatient: {
    items: PlanOption[];
  };
}

interface LaboratoryOrderFormState {
  patientId: string;
  staffId: string;
  laboratoryId: string;
  treatmentId: string;
  treatmentPlanId: string;
  treatmentPlanItemId: string;
  appointmentId: string;
  workType: string;
  toothNumbers: string;
  description: string;
  material: string;
  shade: string;
  expectedDeliveryAt: string;
  estimatedCost: string;
  finalCost: string;
  clinicalNotes: string;
  internalNotes: string;
}

function toDateInput(value?: string | null) {
  return value ? value.slice(0, 10) : '';
}

export default function LaboratoryOrderFormPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const isEdit = Boolean(orderId);
  const { order, loading: orderLoading } = useLaboratoryOrder(orderId || '');
  const { createOrder, updateOrder } = useLaboratoryOrderMutations();
  const { laboratories } = useLaboratories({ isActive: true });
  const { treatments, loading: treatmentsLoading, error: treatmentsError } = useTreatments();
  const { staff } = useStaff({ status: 'ACTIVE' });

  const defaultForm: LaboratoryOrderFormState = {
    patientId: params.get('patientId') || '',
    staffId: '',
    laboratoryId: '',
    treatmentId: '',
    treatmentPlanId: params.get('treatmentPlanId') || '',
    treatmentPlanItemId: '',
    appointmentId: '',
    workType: 'CROWN',
    toothNumbers: '',
    description: '',
    material: '',
    shade: '',
    expectedDeliveryAt: '',
    estimatedCost: '',
    finalCost: '',
    clinicalNotes: '',
    internalNotes: '',
  };
  const loadedOrderForm: LaboratoryOrderFormState | null = order
    ? {
        patientId: order.patientId,
        staffId: order.staffId,
        laboratoryId: order.laboratoryId,
        treatmentId: order.treatmentId || '',
        treatmentPlanId: order.treatmentPlanId || '',
        treatmentPlanItemId: order.treatmentPlanItemId || '',
        appointmentId: order.appointmentId || '',
        workType: order.workType,
        toothNumbers: order.toothNumbers.join(', '),
        description: order.description,
        material: order.material || '',
        shade: order.shade || '',
        expectedDeliveryAt: toDateInput(order.expectedDeliveryAt),
        estimatedCost: order.estimatedCost?.toString() || '',
        finalCost: order.finalCost?.toString() || '',
        clinicalNotes: order.clinicalNotes || '',
        internalNotes: order.internalNotes || '',
      }
    : null;
  const [formOverrides, setFormOverrides] = useState<Partial<LaboratoryOrderFormState>>({});
  const form = { ...(loadedOrderForm || defaultForm), ...formOverrides };
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);

  const selectedPatientId = form.patientId;
  const { data: planData } = useQuery<PatientPlansForLabData>(PLANS_QUERY, {
    variables: { patientId: selectedPatientId },
    skip: !selectedPatientId,
  });

  const set = (key: keyof typeof form, value: string) => {
    setFormOverrides((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setSubmitError('');
  };

  const buildMutableInput = (): LaboratoryOrderUpdateInput => {
    const toothNumbers = form.toothNumbers
      .split(',')
      .map((value) => Number(value.trim()))
      .filter((value) => !Number.isNaN(value));

    return {
      staffId: form.staffId,
      laboratoryId: form.laboratoryId,
      treatmentId: form.treatmentId || undefined,
      treatmentPlanId: form.treatmentPlanId || undefined,
      treatmentPlanItemId: form.treatmentPlanItemId || undefined,
      appointmentId: form.appointmentId || undefined,
      workType: form.workType,
      toothNumbers,
      description: form.description,
      material: form.material || undefined,
      shade: form.shade || undefined,
      expectedDeliveryAt: form.expectedDeliveryAt ? `${form.expectedDeliveryAt}T00:00:00.000Z` : undefined,
      estimatedCost: form.estimatedCost ? Number(form.estimatedCost) : undefined,
      finalCost: form.finalCost ? Number(form.finalCost) : undefined,
      clinicalNotes: form.clinicalNotes || undefined,
      internalNotes: form.internalNotes || undefined,
    };
  };

  const buildCreateInput = (): LaboratoryOrderInput => ({
    patientId: form.patientId,
    ...buildMutableInput(),
  });

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (!form.patientId) nextErrors.patientId = 'Selecciona paciente.';
    if (!form.staffId) nextErrors.staffId = 'Selecciona odontólogo responsable.';
    if (!form.laboratoryId) nextErrors.laboratoryId = 'Selecciona laboratorio.';
    if (!form.workType) nextErrors.workType = 'Selecciona tipo de trabajo.';
    if (!form.toothNumbers.trim()) nextErrors.toothNumbers = 'Indica piezas dentales.';
    if (!form.description.trim()) nextErrors.description = 'La descripción es obligatoria.';
    const deliveryDateUnchanged = isEdit
      && form.expectedDeliveryAt === loadedOrderForm?.expectedDeliveryAt;
    if (
      form.expectedDeliveryAt
      && !deliveryDateUnchanged
      && isCalendarDateBefore(form.expectedDeliveryAt, toLocalDateInputValue())
    ) {
      nextErrors.expectedDeliveryAt = 'La entrega estimada no puede ser anterior a hoy.';
    }
    return nextErrors;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validate();
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setErrors({});
    setSubmitError('');
    setSaving(true);
    try {
      if (isEdit && orderId) {
        await updateOrder(orderId, buildMutableInput());
        navigate(`/lab/${orderId}`);
      } else {
        const result = await createOrder(buildCreateInput());
        const id = result.data?.createLaboratoryOrder?.id;
        navigate(id ? `/lab/${id}` : '/lab');
      }
    } catch (error) {
      setSubmitError(getGraphQLErrorMessage(error, 'No se pudo guardar la orden de laboratorio.'));
    } finally {
      setSaving(false);
    }
  };

  const plans = planData?.treatmentPlansByPatient?.items || [];
  const selectedPlan = plans.find((plan) => plan.id === form.treatmentPlanId);

  if (orderLoading) return <div className="p-6 animate-pulse">Cargando orden...</div>;

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto">
      <div className="mb-4">
        <Link to={isEdit && orderId ? `/lab/${orderId}` : '/lab'} className="text-sm text-muted-foreground hover:underline">← Volver</Link>
        <h1 className="text-2xl font-heading font-bold mt-2">{isEdit ? 'Editar orden de laboratorio' : 'Nueva orden de laboratorio'}</h1>
      </div>

      <Card>
        <CardContent className="p-4">
          {submitError && <FormMessage role="alert" className="mb-3">{submitError}</FormMessage>}
          <form onSubmit={handleSubmit} noValidate className="space-y-4" aria-busy={saving}>
            <div className="grid md:grid-cols-2 gap-3">
              <FormField data-invalid={!!errors.patientId}>
                <Label htmlFor="lab-order-patient">Paciente *</Label>
                <PatientCombobox
                  id="lab-order-patient"
                  value={form.patientId}
                  selectedLabel={order?.patientName}
                  onValueChange={(patientId) => set('patientId', patientId)}
                  disabled={saving || isEdit}
                  ariaInvalid={!!errors.patientId}
                  ariaDescribedby={errors.patientId ? 'lab-order-patient-error' : undefined}
                />
                {errors.patientId && <FormMessage id="lab-order-patient-error">{errors.patientId}</FormMessage>}
              </FormField>
              <FormField data-invalid={!!errors.staffId}>
                <Label htmlFor="lab-order-staff">Odontólogo responsable *</Label>
                <NativeSelect
                  id="lab-order-staff"
                  value={form.staffId}
                  onChange={(e) => set('staffId', e.target.value)}
                  disabled={saving}
                  aria-invalid={!!errors.staffId}
                  aria-describedby={errors.staffId ? 'lab-order-staff-error' : undefined}
                >
                  <option value="">Seleccionar odontólogo</option>
                  {staff.map((member) => <option key={member.id} value={member.id}>{member.userName} · {member.role}</option>)}
                </NativeSelect>
                {errors.staffId && <FormMessage id="lab-order-staff-error">{errors.staffId}</FormMessage>}
              </FormField>
              <FormField data-invalid={!!errors.laboratoryId}>
                <Label htmlFor="lab-order-laboratory">Laboratorio *</Label>
                <NativeSelect
                  id="lab-order-laboratory"
                  value={form.laboratoryId}
                  onChange={(e) => set('laboratoryId', e.target.value)}
                  disabled={saving}
                  aria-invalid={!!errors.laboratoryId}
                  aria-describedby={errors.laboratoryId ? 'lab-order-laboratory-error' : undefined}
                >
                  <option value="">Seleccionar laboratorio</option>
                  {laboratories.map((lab) => <option key={lab.id} value={lab.id}>{lab.name}</option>)}
                </NativeSelect>
                {errors.laboratoryId && <FormMessage id="lab-order-laboratory-error">{errors.laboratoryId}</FormMessage>}
              </FormField>
              <FormField>
                <Label htmlFor="lab-order-treatment">Tratamiento</Label>
                <NativeSelect id="lab-order-treatment" value={form.treatmentId} onChange={(e) => set('treatmentId', e.target.value)} disabled={saving || treatmentsLoading}>
                  <option value="">{treatmentsLoading ? 'Cargando tratamientos...' : 'Sin tratamiento'}</option>
                  {treatments.filter((t) => t.isActive).map((treatment) => <option key={treatment.id} value={treatment.id}>{treatment.name}</option>)}
                </NativeSelect>
                {treatmentsError && <FormMessage id="lab-order-treatment-error">{treatmentsError}</FormMessage>}
              </FormField>
              <FormField>
                <Label htmlFor="lab-order-plan">Plan de tratamiento</Label>
                <NativeSelect id="lab-order-plan" value={form.treatmentPlanId} onChange={(e) => set('treatmentPlanId', e.target.value)} disabled={saving}>
                  <option value="">Sin plan</option>
                  {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.title} · {plan.status}</option>)}
                </NativeSelect>
              </FormField>
              <FormField>
                <Label htmlFor="lab-order-plan-item">Ítem del plan</Label>
                <NativeSelect id="lab-order-plan-item" value={form.treatmentPlanItemId} onChange={(e) => set('treatmentPlanItemId', e.target.value)} disabled={saving || !form.treatmentPlanId}>
                  <option value="">Sin ítem</option>
                  {(selectedPlan?.items || []).map((item) => <option key={item.id} value={item.id}>{item.treatmentName}{item.toothNumber ? ` · #${item.toothNumber}` : ''}</option>)}
                </NativeSelect>
              </FormField>
            </div>

            <div className="grid md:grid-cols-3 gap-3">
              <FormField data-invalid={!!errors.workType}>
                <Label htmlFor="lab-order-work-type">Tipo de trabajo *</Label>
                <NativeSelect
                  id="lab-order-work-type"
                  value={form.workType}
                  onChange={(e) => set('workType', e.target.value)}
                  disabled={saving}
                  aria-invalid={!!errors.workType}
                  aria-describedby={errors.workType ? 'lab-order-work-type-error' : undefined}
                >
                  {WORK_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                </NativeSelect>
                {errors.workType && <FormMessage id="lab-order-work-type-error">{errors.workType}</FormMessage>}
              </FormField>
              <FormField data-invalid={!!errors.toothNumbers}>
                <Label htmlFor="lab-order-teeth">Piezas dentales *</Label>
                <Input
                  id="lab-order-teeth"
                  value={form.toothNumbers}
                  onChange={(e) => set('toothNumbers', e.target.value)}
                  placeholder="11, 12, 21"
                  disabled={saving}
                  aria-invalid={!!errors.toothNumbers}
                  aria-describedby={errors.toothNumbers ? 'lab-order-teeth-error' : undefined}
                />
                {errors.toothNumbers && <FormMessage id="lab-order-teeth-error">{errors.toothNumbers}</FormMessage>}
              </FormField>
              <FormField data-invalid={!!errors.expectedDeliveryAt}>
                <Label htmlFor="lab-order-delivery">Entrega estimada</Label>
                <DatePicker
                  id="lab-order-delivery"
                  value={form.expectedDeliveryAt ? new Date(form.expectedDeliveryAt + 'T00:00:00') : null}
                  onChange={(date) => set('expectedDeliveryAt', `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`)}
                  disablePast
                  placeholder="Seleccionar fecha"
                  ariaInvalid={!!errors.expectedDeliveryAt}
                  ariaDescribedby={errors.expectedDeliveryAt ? 'lab-order-delivery-error' : undefined}
                  disabled={saving}
                />
                {errors.expectedDeliveryAt && <FormMessage id="lab-order-delivery-error">{errors.expectedDeliveryAt}</FormMessage>}
              </FormField>
            </div>

            <div className="grid md:grid-cols-2 gap-3">
              <FormField><Label htmlFor="lab-order-material">Material</Label><Input id="lab-order-material" value={form.material} onChange={(e) => set('material', e.target.value)} placeholder="Zirconia, acrílico..." disabled={saving} /></FormField>
              <FormField><Label htmlFor="lab-order-shade">Tono/color</Label><Input id="lab-order-shade" value={form.shade} onChange={(e) => set('shade', e.target.value)} placeholder="A2" disabled={saving} /></FormField>
              <FormField><Label htmlFor="lab-order-estimated-cost">Costo estimado</Label><Input id="lab-order-estimated-cost" type="number" min="0" value={form.estimatedCost} onChange={(e) => set('estimatedCost', e.target.value)} disabled={saving} /></FormField>
              <FormField><Label htmlFor="lab-order-final-cost">Costo final</Label><Input id="lab-order-final-cost" type="number" min="0" value={form.finalCost} onChange={(e) => set('finalCost', e.target.value)} disabled={saving} /></FormField>
            </div>

            <FormField data-invalid={!!errors.description}>
              <Label htmlFor="lab-order-description">Descripción / instrucciones *</Label>
              <Textarea
                id="lab-order-description"
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                disabled={saving}
                aria-invalid={!!errors.description}
                aria-describedby={errors.description ? 'lab-order-description-error' : undefined}
              />
              {errors.description && <FormMessage id="lab-order-description-error">{errors.description}</FormMessage>}
            </FormField>
            <FormField><Label htmlFor="lab-order-clinical-notes">Notas clínicas</Label><Textarea id="lab-order-clinical-notes" value={form.clinicalNotes} onChange={(e) => set('clinicalNotes', e.target.value)} disabled={saving} /></FormField>
            <FormField><Label htmlFor="lab-order-internal-notes">Notas internas</Label><Textarea id="lab-order-internal-notes" value={form.internalNotes} onChange={(e) => set('internalNotes', e.target.value)} disabled={saving} /></FormField>

            <div className="flex justify-end gap-2">
              <Link
                to={isEdit && orderId ? `/lab/${orderId}` : '/lab'}
                className={buttonVariants({ variant: 'outline' })}
                aria-disabled={saving}
                onClick={(event) => {
                  if (saving) event.preventDefault();
                }}
              >
                Cancelar
              </Link>
              <Button type="submit" disabled={saving}>{saving ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Crear orden'}</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
