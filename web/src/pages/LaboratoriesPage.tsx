import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FlaskConical, Plus } from 'lucide-react';
import { useLaboratories, type Laboratory } from '@/hooks/useLaboratoryOrders';
import { hasPermission } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormField } from '@/components/ui/form-field';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';

function LaboratoryForm({
  laboratory,
  onSave,
  onCancel,
}: {
  laboratory?: Laboratory;
  onSave: (input: Partial<Laboratory>) => void;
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
  const set = (key: keyof typeof form, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setError('El nombre es obligatorio.');
      return;
    }
    onSave({
      name: form.name,
      contactName: form.contactName || undefined,
      phone: form.phone || undefined,
      email: form.email || undefined,
      address: form.address || undefined,
      specialties: form.specialties.split(',').map((item) => item.trim()).filter(Boolean),
      estimatedTurnaroundDays: form.estimatedTurnaroundDays ? Number(form.estimatedTurnaroundDays) : undefined,
      notes: form.notes || undefined,
    });
  };

  return (
    <form onSubmit={submit} className="space-y-3 p-3 border rounded-2xl">
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="grid md:grid-cols-2 gap-3">
        <FormField><Label>Nombre *</Label><Input value={form.name} onChange={(e) => set('name', e.target.value)} /></FormField>
        <FormField><Label>Contacto</Label><Input value={form.contactName} onChange={(e) => set('contactName', e.target.value)} /></FormField>
        <FormField><Label>Teléfono</Label><Input value={form.phone} onChange={(e) => set('phone', e.target.value)} /></FormField>
        <FormField><Label>Correo</Label><Input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} /></FormField>
        <FormField><Label>Especialidades</Label><Input value={form.specialties} onChange={(e) => set('specialties', e.target.value)} placeholder="CROWN, BRIDGE" /></FormField>
        <FormField><Label>Días estimados</Label><Input type="number" min="1" value={form.estimatedTurnaroundDays} onChange={(e) => set('estimatedTurnaroundDays', e.target.value)} /></FormField>
      </div>
      <FormField><Label>Dirección</Label><Input value={form.address} onChange={(e) => set('address', e.target.value)} /></FormField>
      <FormField><Label>Notas</Label><Textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} /></FormField>
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button><Button type="submit">Guardar</Button></div>
    </form>
  );
}

export default function LaboratoriesPage() {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Laboratory | null>(null);
  const [showNew, setShowNew] = useState(false);
  const { laboratories, total, loading, error, create, update, deactivate, reactivate } = useLaboratories({ search: search || undefined });
  const canCreate = hasPermission('laboratory.create');
  const canUpdate = hasPermission('laboratory.update');
  const canDeactivate = hasPermission('laboratory.deactivate');

  if (!hasPermission('laboratory.read')) {
    return <div className="p-6"><Card><CardContent className="py-12 text-center text-muted-foreground">Sin permisos para ver laboratorios.</CardContent></Card></div>;
  }

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <Link to="/lab" className="text-sm text-muted-foreground hover:underline">← Órdenes</Link>
          <h1 className="text-2xl font-heading font-bold flex items-center gap-2"><FlaskConical className="size-6" /> Laboratorios</h1>
          <p className="text-sm text-muted-foreground">{total} laboratorios</p>
        </div>
        {canCreate && <Button onClick={() => setShowNew(true)}><Plus className="size-4" /> Nuevo</Button>}
      </div>

      <Input placeholder="Buscar laboratorio" value={search} onChange={(e) => setSearch(e.target.value)} />
      {error && <p className="text-sm text-destructive">{error}</p>}
      {showNew && <LaboratoryForm onSave={(input) => { create(input); setShowNew(false); }} onCancel={() => setShowNew(false)} />}
      {editing && <LaboratoryForm laboratory={editing} onSave={(input) => { update(editing.id, input); setEditing(null); }} onCancel={() => setEditing(null)} />}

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
                {canDeactivate && lab.isActive && <Button variant="outline" className="h-8 text-xs border-red-200 text-red-500" onClick={() => deactivate(lab.id)}>Desactivar</Button>}
                {canDeactivate && !lab.isActive && <Button variant="outline" className="h-8 text-xs" onClick={() => reactivate(lab.id)}>Reactivar</Button>}
              </div>
            </CardContent>
          </Card>
        ))}
        {!loading && laboratories.length === 0 && <Card><CardContent className="py-12 text-center text-muted-foreground">No hay laboratorios.</CardContent></Card>}
      </div>
    </div>
  );
}
