import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTreatmentPlans } from '@/hooks/useTreatmentPlans';
import { Card, CardContent } from '@/components/ui/card';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormField, FormMessage } from '@/components/ui/form-field';
import { ArrowLeft } from 'lucide-react';

export default function TreatmentPlanFormPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const nav = useNavigate();
  const { create } = useTreatmentPlans(patientId || '');
  const [form, setForm] = useState({ title: '', description: '', discountAmount: 0 });
  const [saving, setSaving] = useState(false);
  const [titleError, setTitleError] = useState('');
  const [submitError, setSubmitError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTitleError('');
    setSubmitError('');
    if (!form.title.trim()) {
      setTitleError('El título es obligatorio.');
      return;
    }
    setSaving(true);
    try {
      const result = await create({ patientId, title: form.title, description: form.description || undefined, discountAmount: form.discountAmount || undefined });
      const planId = (result.data as { createTreatmentPlan?: { id: string } } | undefined)?.createTreatmentPlan?.id;
      nav(planId ? `/patients/${patientId}/treatment-plans/${planId}` : `/patients/${patientId}/treatment-plans`);
    } catch {
      setSubmitError('No se pudo crear el plan de tratamiento.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 md:p-6 max-w-lg mx-auto space-y-4">
      <div className="flex items-center gap-3">
        <Link
          to={`/patients/${patientId}/treatment-plans`}
          className={buttonVariants({ variant: 'outline', className: 'h-8 w-8 p-0' })}
          aria-label="Volver a planes de tratamiento"
        >
          <ArrowLeft size={16} />
        </Link>
        <h1 className="text-xl font-bold font-heading">Nuevo plan de tratamiento</h1>
      </div>
      <Card>
        <CardContent className="p-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField data-invalid={!!titleError}>
              <Label htmlFor="plan-title">Título *</Label>
              <Input id="plan-title" value={form.title} onChange={e => { setForm(p => ({ ...p, title: e.target.value })); setTitleError(''); }} aria-invalid={!!titleError} aria-describedby={titleError ? 'plan-title-error' : undefined} disabled={saving} />
              {titleError && <FormMessage id="plan-title-error">{titleError}</FormMessage>}
            </FormField>
            <FormField><Label htmlFor="plan-description">Descripción</Label><Input id="plan-description" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} disabled={saving} /></FormField>
            <FormField><Label htmlFor="plan-discount">Descuento (MXN)</Label><Input id="plan-discount" type="number" min="0" value={form.discountAmount} onChange={e => setForm(p => ({ ...p, discountAmount: +e.target.value }))} disabled={saving} /></FormField>
            {submitError && <FormMessage role="alert">{submitError}</FormMessage>}
            <Button type="submit" disabled={saving} className="w-full">{saving ? 'Creando...' : 'Crear plan'}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
