import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { STAFF_QUERY } from '@/hooks/useStaff';
import { usePatients } from '@/hooks/usePatients';
import { useTreatments } from '@/hooks/useTreatments';
import {
  useLaboratories,
  useLaboratoryOrder,
  useLaboratoryOrderMutations,
  type LaboratoryOrderInput,
} from '@/hooks/useLaboratoryOrders';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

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

interface StaffOption {
  id: string;
  userName: string;
  role: string;
}

interface StaffQueryData {
  staff: StaffOption[];
}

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
  const { patients } = usePatients(undefined, true);
  const { laboratories } = useLaboratories({ isActive: true });
  const { treatments } = useTreatments();
  const { data: staffData } = useQuery<StaffQueryData>(STAFF_QUERY, {
    variables: { status: 'ACTIVE', role: undefined, search: undefined },
  });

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
  const [error, setError] = useState<string | null>(null);

  const selectedPatientId = form.patientId;
  const { data: planData } = useQuery<PatientPlansForLabData>(PLANS_QUERY, {
    variables: { patientId: selectedPatientId },
    skip: !selectedPatientId,
  });

  const set = (key: keyof typeof form, value: string) => {
    setFormOverrides((prev) => ({ ...prev, [key]: value }));
  };

  const buildInput = (): LaboratoryOrderInput => {
    const toothNumbers = form.toothNumbers
      .split(',')
      .map((value) => Number(value.trim()))
      .filter((value) => !Number.isNaN(value));

    return {
      patientId: form.patientId,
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

  const validate = () => {
    if (!form.patientId) return 'Selecciona paciente.';
    if (!form.staffId) return 'Selecciona odontólogo responsable.';
    if (!form.laboratoryId) return 'Selecciona laboratorio.';
    if (!form.workType) return 'Selecciona tipo de trabajo.';
    if (!form.toothNumbers.trim()) return 'Indica piezas dentales.';
    if (!form.description.trim()) return 'La descripción es obligatoria.';
    return null;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validate();
    if (validation) {
      setError(validation);
      return;
    }
    setError(null);
    const input = buildInput();
    if (isEdit && orderId) {
      await updateOrder(orderId, input);
      navigate(`/lab/${orderId}`);
    } else {
      const result = await createOrder(input);
      const id = result.data?.createLaboratoryOrder?.id;
      navigate(id ? `/lab/${id}` : '/lab');
    }
  };

  const plans = planData?.treatmentPlansByPatient?.items || [];
  const selectedPlan = plans.find((plan) => plan.id === form.treatmentPlanId);
  const staff = staffData?.staff || [];

  if (orderLoading) return <div className="p-6 animate-pulse">Cargando orden...</div>;

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto">
      <div className="mb-4">
        <Link to={isEdit && orderId ? `/lab/${orderId}` : '/lab'} className="text-sm text-muted-foreground hover:underline">← Volver</Link>
        <h1 className="text-2xl font-heading font-bold mt-2">{isEdit ? 'Editar orden de laboratorio' : 'Nueva orden de laboratorio'}</h1>
      </div>

      <Card>
        <CardContent className="p-4">
          {error && <p className="mb-3 text-sm text-destructive">{error}</p>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-3">
              <div>
                <Label>Paciente *</Label>
                <select value={form.patientId} onChange={(e) => set('patientId', e.target.value)} className="h-9 w-full rounded-4xl border border-input bg-input/30 px-3 text-sm">
                  <option value="">Seleccionar paciente</option>
                  {patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.firstName} {patient.lastName}</option>)}
                </select>
              </div>
              <div>
                <Label>Odontólogo responsable *</Label>
                <select value={form.staffId} onChange={(e) => set('staffId', e.target.value)} className="h-9 w-full rounded-4xl border border-input bg-input/30 px-3 text-sm">
                  <option value="">Seleccionar odontólogo</option>
                  {staff.map((member) => <option key={member.id} value={member.id}>{member.userName} · {member.role}</option>)}
                </select>
              </div>
              <div>
                <Label>Laboratorio *</Label>
                <select value={form.laboratoryId} onChange={(e) => set('laboratoryId', e.target.value)} className="h-9 w-full rounded-4xl border border-input bg-input/30 px-3 text-sm">
                  <option value="">Seleccionar laboratorio</option>
                  {laboratories.map((lab) => <option key={lab.id} value={lab.id}>{lab.name}</option>)}
                </select>
              </div>
              <div>
                <Label>Tratamiento</Label>
                <select value={form.treatmentId} onChange={(e) => set('treatmentId', e.target.value)} className="h-9 w-full rounded-4xl border border-input bg-input/30 px-3 text-sm">
                  <option value="">Sin tratamiento</option>
                  {treatments.filter((t) => t.isActive).map((treatment) => <option key={treatment.id} value={treatment.id}>{treatment.name}</option>)}
                </select>
              </div>
              <div>
                <Label>Plan de tratamiento</Label>
                <select value={form.treatmentPlanId} onChange={(e) => set('treatmentPlanId', e.target.value)} className="h-9 w-full rounded-4xl border border-input bg-input/30 px-3 text-sm">
                  <option value="">Sin plan</option>
                  {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.title} · {plan.status}</option>)}
                </select>
              </div>
              <div>
                <Label>Ítem del plan</Label>
                <select value={form.treatmentPlanItemId} onChange={(e) => set('treatmentPlanItemId', e.target.value)} disabled={!form.treatmentPlanId} className="h-9 w-full rounded-4xl border border-input bg-input/30 px-3 text-sm disabled:opacity-50">
                  <option value="">Sin ítem</option>
                  {(selectedPlan?.items || []).map((item) => <option key={item.id} value={item.id}>{item.treatmentName}{item.toothNumber ? ` · #${item.toothNumber}` : ''}</option>)}
                </select>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-3">
              <div>
                <Label>Tipo de trabajo *</Label>
                <select value={form.workType} onChange={(e) => set('workType', e.target.value)} className="h-9 w-full rounded-4xl border border-input bg-input/30 px-3 text-sm">
                  {WORK_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                </select>
              </div>
              <div><Label>Piezas dentales *</Label><Input value={form.toothNumbers} onChange={(e) => set('toothNumbers', e.target.value)} placeholder="11, 12, 21" /></div>
              <div><Label>Entrega estimada</Label><Input type="date" value={form.expectedDeliveryAt} onChange={(e) => set('expectedDeliveryAt', e.target.value)} /></div>
            </div>

            <div className="grid md:grid-cols-2 gap-3">
              <div><Label>Material</Label><Input value={form.material} onChange={(e) => set('material', e.target.value)} placeholder="Zirconia, acrílico..." /></div>
              <div><Label>Tono/color</Label><Input value={form.shade} onChange={(e) => set('shade', e.target.value)} placeholder="A2" /></div>
              <div><Label>Costo estimado</Label><Input type="number" min="0" value={form.estimatedCost} onChange={(e) => set('estimatedCost', e.target.value)} /></div>
              <div><Label>Costo final</Label><Input type="number" min="0" value={form.finalCost} onChange={(e) => set('finalCost', e.target.value)} /></div>
            </div>

            <div><Label>Descripción / instrucciones *</Label><Textarea value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Instrucciones para el laboratorio" /></div>
            <div><Label>Notas clínicas</Label><Textarea value={form.clinicalNotes} onChange={(e) => set('clinicalNotes', e.target.value)} /></div>
            <div><Label>Notas internas</Label><Textarea value={form.internalNotes} onChange={(e) => set('internalNotes', e.target.value)} /></div>

            <div className="flex justify-end gap-2">
              <Link to={isEdit && orderId ? `/lab/${orderId}` : '/lab'}><Button type="button" variant="outline">Cancelar</Button></Link>
              <Button type="submit">{isEdit ? 'Guardar cambios' : 'Crear orden'}</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
