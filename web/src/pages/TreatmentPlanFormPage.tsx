import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTreatmentPlans } from '@/hooks/useTreatmentPlans';
import { Card, CardContent } from '@/components/ui/card';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormField } from '@/components/ui/form-field';
import { ArrowLeft } from 'lucide-react';

export default function TreatmentPlanFormPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const nav = useNavigate();
  const { create } = useTreatmentPlans(patientId || '');
  const [form, setForm] = useState({ title: '', description: '', discountAmount: 0 });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      const result = await create({ patientId, title: form.title, description: form.description || undefined, discountAmount: form.discountAmount || undefined });
      const planId = (result.data as { createTreatmentPlan?: { id: string } } | undefined)?.createTreatmentPlan?.id;
      nav(planId ? `/patients/${patientId}/treatment-plans/${planId}` : `/patients/${patientId}/treatment-plans`);
    } catch { setSaving(false); }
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
        <h1 className="text-xl font-bold font-heading">New Treatment Plan</h1>
      </div>
      <Card>
        <CardContent className="p-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField><Label>Title *</Label><Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required className="h-9" /></FormField>
            <FormField><Label>Description</Label><Input value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} className="h-9" /></FormField>
            <FormField><Label>Discount (MXN)</Label><Input type="number" value={form.discountAmount} onChange={e => setForm(p => ({ ...p, discountAmount: +e.target.value }))} className="h-9" /></FormField>
            <Button type="submit" disabled={saving || !form.title.trim()} className="w-full">{saving ? 'Creating...' : 'Create Plan'}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
