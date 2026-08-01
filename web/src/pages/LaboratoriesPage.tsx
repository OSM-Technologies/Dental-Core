import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FlaskConical, Plus } from 'lucide-react';
import { useLaboratories, type Laboratory } from '@/hooks/useLaboratoryOrders';
import { hasPermission } from '@/lib/auth';
import { EmptyState } from '@/components/shared/EmptyState';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormField, FormMessage } from '@/components/ui/form-field';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { ErrorAlert } from '@/components/shared/ErrorAlert';

function LaboratoryForm({
  laboratory,
  onSave,
  onCancel,
}: {
  laboratory?: Laboratory;
  onSave: (input: Partial<Laboratory>) => Promise<unknown> | unknown;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({
    name: laboratory?.name || '',
    contactName: laboratory?.contactName || '',
    phone: laboratory?.phone || '',
    email: laboratory?.email || '',
    address: laboratory?.address || '',
    specialties: laboratory?.specialties?.join(', ') || '',
    estimatedTurnaroundDays: laboratory?.estimatedTurnaroundDays?.toString() || '',
    notes: laboratory?.notes || '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key === 'name') setError('');
  };
  const nameError = error === 'El nombre es obligatorio.' ? error : '';

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setError('El nombre es obligatorio.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        name: form.name,
        contactName: form.contactName || undefined,
        phone: form.phone || undefined,
        email: form.email || undefined,
        address: form.address || undefined,
        specialties: form.specialties.split(',').map((item) => item.trim()).filter(Boolean),
        estimatedTurnaroundDays: form.estimatedTurnaroundDays ? Number(form.estimatedTurnaroundDays) : undefined,
        notes: form.notes || undefined,
      });
    } catch {
      setError('No se pudo guardar el laboratorio.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3 p-3 border rounded-2xl">
      {error && !nameError && <FormMessage role="alert">{error}</FormMessage>}
      <div className="grid md:grid-cols-2 gap-3">
        <FormField data-invalid={!!nameError}>
          <Label htmlFor="laboratory-name">Nombre *</Label>
          <Input
            id="laboratory-name"
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            disabled={saving}
            aria-invalid={!!nameError}
            aria-describedby={nameError ? 'laboratory-name-error' : undefined}
          />
          {nameError && <FormMessage id="laboratory-name-error">{nameError}</FormMessage>}
        </FormField>
        <FormField><Label htmlFor="laboratory-contact">Contacto</Label><Input id="laboratory-contact" value={form.contactName} onChange={(e) => set('contactName', e.target.value)} disabled={saving} /></FormField>
        <FormField><Label htmlFor="laboratory-phone">Teléfono</Label><Input id="laboratory-phone" value={form.phone} onChange={(e) => set('phone', e.target.value)} disabled={saving} /></FormField>
        <FormField><Label htmlFor="laboratory-email">Correo</Label><Input id="laboratory-email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} disabled={saving} /></FormField>
        <FormField><Label htmlFor="laboratory-specialties">Especialidades</Label><Input id="laboratory-specialties" value={form.specialties} onChange={(e) => set('specialties', e.target.value)} placeholder="CROWN, BRIDGE" disabled={saving} /></FormField>
        <FormField><Label htmlFor="laboratory-turnaround">Días estimados</Label><Input id="laboratory-turnaround" type="number" min="1" value={form.estimatedTurnaroundDays} onChange={(e) => set('estimatedTurnaroundDays', e.target.value)} disabled={saving} /></FormField>
      </div>
      <FormField><Label htmlFor="laboratory-address">Dirección</Label><Input id="laboratory-address" value={form.address} onChange={(e) => set('address', e.target.value)} disabled={saving} /></FormField>
      <FormField><Label htmlFor="laboratory-notes">Notas</Label><Textarea id="laboratory-notes" value={form.notes} onChange={(e) => set('notes', e.target.value)} disabled={saving} /></FormField>
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onCancel} disabled={saving}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? 'Guardando...' : 'Guardar'}</Button></div>
    </form>
  );
}

export default function LaboratoriesPage() {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Laboratory | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [deactivateTarget, setDeactivateTarget] = useState<Laboratory | null>(null);
  const [reactivatingId, setReactivatingId] = useState('');
  const [actionError, setActionError] = useState('');
  const { laboratories, total, loading, error, create, update, deactivate, reactivate } = useLaboratories({ search: search || undefined });
  const canCreate = hasPermission('laboratory.create');
  const canUpdate = hasPermission('laboratory.update');
  const canDeactivate = hasPermission('laboratory.deactivate');
  const canReactivate = hasPermission('laboratory.reactivate');

  const handleReactivate = async (id: string) => {
    if (!canReactivate || reactivatingId) return;
    setReactivatingId(id);
    setActionError('');
    try {
      await reactivate(id);
    } catch {
      setActionError('No se pudo reactivar el laboratorio.');
    } finally {
      setReactivatingId('');
    }
  };

  if (!hasPermission('laboratory.read')) {
    return <div className="p-6"><Card><CardContent className="py-12 text-center text-muted-foreground">Sin permisos para ver laboratorios.</CardContent></Card></div>;
  }

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-4">
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <Link to="/lab" className="text-sm text-muted-foreground hover:underline">← Órdenes</Link>
          <h1 className="text-2xl font-heading font-bold flex items-center gap-2"><FlaskConical className="size-6" /> Laboratorios</h1>
          <p className="text-sm text-muted-foreground">{total} laboratorios</p>
        </div>
        {canCreate && <Button onClick={() => setShowNew(true)}><Plus className="size-4" /> Nuevo</Button>}
      </div>

      <Input aria-label="Buscar laboratorio" placeholder="Buscar laboratorio" value={search} onChange={(e) => setSearch(e.target.value)} />
      {error && <p className="text-sm text-destructive">{error}</p>}
      {actionError && <ErrorAlert message={actionError} />}
      {showNew && <LaboratoryForm onSave={async (input) => { await create(input); setShowNew(false); }} onCancel={() => setShowNew(false)} />}
      {editing && <LaboratoryForm laboratory={editing} onSave={async (input) => { await update(editing.id, input); setEditing(null); }} onCancel={() => setEditing(null)} />}

      {loading && <p className="text-sm text-muted-foreground">Cargando...</p>}
      <div className="space-y-2">
        {laboratories.map((lab) => (
          <Card key={lab.id}>
            <CardContent className="p-4 flex flex-col md:flex-row md:items-center gap-3 md:justify-between">
              <div>
                <div className="flex items-center gap-2"><p className="font-semibold">{lab.name}</p><Badge variant={lab.isActive ? 'secondary' : 'outline'}>{lab.isActive ? 'Activo' : 'Inactivo'}</Badge></div>
                <p className="text-sm text-muted-foreground">{lab.contactName || 'Sin contacto'} · {lab.phone || 'Sin teléfono'} · {lab.email || 'Sin correo'}</p>
                <p className="text-xs text-muted-foreground">{lab.specialties?.join(', ') || 'Sin especialidades'}{lab.estimatedTurnaroundDays ? ` · ${lab.estimatedTurnaroundDays} días` : ''}</p>
              </div>
              <div className="flex gap-2">
                {canUpdate && <Button variant="outline" className="h-8 text-xs" onClick={() => setEditing(lab)}>Editar</Button>}
                {canDeactivate && lab.isActive && <Button variant="outline" className="h-8 text-xs border-red-200 text-red-500" onClick={() => setDeactivateTarget(lab)}>Desactivar</Button>}
                {canReactivate && !lab.isActive && <Button variant="outline" className="h-8 text-xs" disabled={Boolean(reactivatingId)} onClick={() => handleReactivate(lab.id)}>{reactivatingId === lab.id ? 'Reactivando...' : 'Reactivar'}</Button>}
              </div>
            </CardContent>
          </Card>
        ))}
        {!loading && laboratories.length === 0 && <EmptyState message="No hay laboratorios." />}
      </div>
      <ConfirmDialog
        open={!!deactivateTarget}
        title="Desactivar laboratorio"
        description={`¿Seguro que deseas desactivar “${deactivateTarget?.name || ''}”?`}
        confirmLabel="Desactivar"
        errorMessage="No se pudo desactivar el laboratorio."
        variant="destructive"
        onClose={() => setDeactivateTarget(null)}
        onConfirm={() => deactivateTarget ? deactivate(deactivateTarget.id) : undefined}
      />
    </div>
  );
}
