import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTreatments } from '@/hooks/useTreatments';
import type { Treatment, TreatmentInput } from '@/hooks/useTreatments';
import { hasPermission } from '@/lib/auth';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormField, FormMessage } from '@/components/ui/form-field';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Trash2 } from 'lucide-react';
import { CardListSkeleton } from '@/components/shared/CardListSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { SearchInput } from '@/components/shared/SearchInput';
import { ErrorAlert } from '@/components/shared/ErrorAlert';
import { PageHeader } from '@/components/shared/PageHeader';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';

function TreatmentCard({
  treatment,
  onEdit,
  canEdit,
}: {
  treatment: Treatment;
  onEdit: () => void;
  canEdit: boolean;
}) {
  return (
    <Card className="hover:shadow-sm transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-foreground text-sm">{treatment.name}</h3>
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{treatment.description}</p>
            <div className="flex items-center gap-3 mt-2">
              <span className="text-sm font-semibold text-secondary">${treatment.price}</span>
              <Badge variant="outline">{treatment.estimatedDuration} min</Badge>
            </div>
          </div>
          {canEdit && (
            <Button variant="secondary" size="xs" onClick={onEdit}>
              Editar
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function TreatmentDialog({
  open,
  treatment,
  canDelete,
  onClose,
  onSave,
  onDelete,
}: {
  open: boolean;
  treatment?: Treatment;
  canDelete: boolean;
  onClose: () => void;
  onSave: (data: TreatmentInput) => Promise<void>;
  onDelete?: () => void;
}) {
  const [name, setName] = useState(treatment?.name || '');
  const [description, setDescription] = useState(treatment?.description || '');
  const [price, setPrice] = useState(treatment?.price?.toString() || '');
  const [duration, setDuration] = useState(treatment?.estimatedDuration?.toString() || '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const isEdit = !!treatment;

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'El nombre es obligatorio';
    if (!description.trim()) e.description = 'La descripcion es obligatoria';
    const p = parseFloat(price);
    if (isNaN(p) || p <= 0) e.price = 'El precio debe ser un numero positivo';
    const d = parseInt(duration);
    if (isNaN(d) || d <= 0) e.duration = 'La duracion debe ser un numero positivo';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    setSaveError('');
    if (!validate()) return;
    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        description: description.trim(),
        price: parseFloat(price),
        estimatedDuration: parseInt(duration),
      });
      onClose();
    } catch {
      setSaveError('No se pudo guardar el tratamiento.');
    } finally {
      setSaving(false);
    }
  };
  const handleClose = () => {
    if (!saving) onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) handleClose(); }}>
      <DialogContent className="sm:max-w-lg" aria-busy={saving}>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Editar Tratamiento' : 'Nuevo Tratamiento'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <FormField data-invalid={!!errors.name}>
            <Label htmlFor="treatment-name">Nombre</Label>
            <Input id="treatment-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre del tratamiento" aria-invalid={!!errors.name} aria-describedby={errors.name ? 'treatment-name-error' : undefined} disabled={saving} />
            {errors.name && <FormMessage id="treatment-name-error">{errors.name}</FormMessage>}
          </FormField>
          <FormField data-invalid={!!errors.description}>
            <Label htmlFor="treatment-description">Descripcion</Label>
            <Textarea
              id="treatment-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe el procedimiento..."
              className="h-20 resize-none"
              aria-invalid={!!errors.description}
              aria-describedby={errors.description ? 'treatment-description-error' : undefined}
              disabled={saving}
            />
            {errors.description && <FormMessage id="treatment-description-error">{errors.description}</FormMessage>}
          </FormField>
          <div className="grid gap-3 md:grid-cols-2">
            <FormField data-invalid={!!errors.price}>
              <Label htmlFor="treatment-price">Precio ($)</Label>
              <Input id="treatment-price" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0.00" type="number" min="0" step="0.01" aria-invalid={!!errors.price} aria-describedby={errors.price ? 'treatment-price-error' : undefined} disabled={saving} />
              {errors.price && <FormMessage id="treatment-price-error">{errors.price}</FormMessage>}
            </FormField>
            <FormField data-invalid={!!errors.duration}>
              <Label htmlFor="treatment-duration">Duracion (min)</Label>
              <Input id="treatment-duration" value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="0" type="number" min="1" aria-invalid={!!errors.duration} aria-describedby={errors.duration ? 'treatment-duration-error' : undefined} disabled={saving} />
              {errors.duration && <FormMessage id="treatment-duration-error">{errors.duration}</FormMessage>}
            </FormField>
          </div>
          {saveError && <FormMessage role="alert">{saveError}</FormMessage>}
        </div>
        <DialogFooter className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {isEdit && canDelete && onDelete && (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={onDelete}
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 w-full sm:w-auto"
            >
              <Trash2 className="size-4 shrink-0" aria-hidden />
              <span>Eliminar tratamiento</span>
            </Button>
          )}
          <div className="flex items-center justify-end gap-3">
            <Button type="button" variant="outline" onClick={handleClose} disabled={saving}>Cancelar</Button>
            <Button type="button" onClick={handleSave} disabled={saving}>
              {isEdit ? 'Guardar Cambios' : 'Agregar Tratamiento'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function TreatmentCatalogPage() {
  const navigate = useNavigate();
  const { treatments, loading, error, search, create, update, deactivate } = useTreatments();
  const [query, setQuery] = useState('');
  const [showDialog, setShowDialog] = useState(false);
  const [editing, setEditing] = useState<Treatment | undefined>();
  const [deletingTarget, setDeletingTarget] = useState<Treatment | null>(null);

  const canCreate = hasPermission('treatment.create');
  const canUpdate = hasPermission('treatment.update');
  const canDeactivate = hasPermission('treatment.deactivate');

  const handleSearch = (value: string) => {
    setQuery(value);
    search(value);
  };

  const handleSave = async (data: TreatmentInput) => {
    if (editing) {
      await update(editing.id, data);
      setEditing(undefined);
    } else {
      await create(data);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingTarget) return;
    await deactivate(deletingTarget.id);
  };

  return (
    <div className="min-h-svh bg-background">
      <div className="max-w-3xl mx-auto p-4 md:p-6">
        <Button variant="link" onClick={() => { if (window.history.length > 1) navigate(-1); else navigate('/treatments'); }} className="mb-3 inline-block px-0">← Volver</Button>

        <PageHeader
          title="Catalogo de Tratamientos"
          description="Administra el catalogo de procedimientos y precios de la clinica."
        />

        <div className="mb-4">
          <SearchInput
            placeholder="Buscar tratamientos..."
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>

        {loading && treatments.length === 0 && <CardListSkeleton count={3} />}
        {error && <ErrorAlert error={error} />}

        {!loading && !error && treatments.length === 0 && (
          <EmptyState
            message="No se encontraron tratamientos"
            action={
              canCreate
                ? <Button onClick={() => setShowDialog(true)}>+ Nuevo Tratamiento</Button>
                : undefined
            }
          />
        )}

        <div className="space-y-2">
          {treatments.map((t) => (
            <TreatmentCard
              key={t.id}
              treatment={t}
              onEdit={() => { setEditing(t); }}
              canEdit={canUpdate}
            />
          ))}
        </div>

        {canCreate && (
          <div className="mt-4">
            <Button className="w-full" onClick={() => setShowDialog(true)}>
              + Nuevo Tratamiento
            </Button>
          </div>
        )}
      </div>

      {canCreate && (
        <TreatmentDialog
          open={showDialog}
          onClose={() => setShowDialog(false)}
          onSave={handleSave}
          canDelete={false}
        />
      )}
      <TreatmentDialog
        key={editing?.id || 'create'}
        open={!!editing}
        treatment={editing}
        canDelete={canDeactivate}
        onClose={() => setEditing(undefined)}
        onSave={handleSave}
        onDelete={() => {
          if (!editing) return;
          setDeletingTarget(editing);
          setEditing(undefined);
        }}
      />

      <ConfirmDialog
        open={!!deletingTarget}
        title="Eliminar tratamiento"
        description={`¿Seguro que deseas eliminar “${deletingTarget?.name || ''}”? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        errorMessage="No se pudo eliminar el tratamiento."
        variant="destructive"
        onClose={() => setDeletingTarget(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
