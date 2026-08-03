import { useMemo, useRef, useState } from 'react';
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
import { NativeSelect } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Trash2, RotateCcw, ChevronDown } from 'lucide-react';
import { CardListSkeleton } from '@/components/shared/CardListSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { SearchInput } from '@/components/shared/SearchInput';
import { ErrorAlert } from '@/components/shared/ErrorAlert';
import { PageHeader } from '@/components/shared/PageHeader';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { formatCurrencyMXN } from '@/lib/formatters';

type SortKey = 'created' | 'name' | 'price' | 'duration';

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'created', label: 'Más recientes' },
  { value: 'name', label: 'Nombre A-Z' },
  { value: 'price', label: 'Precio ↑' },
  { value: 'duration', label: 'Duración ↑' },
];

function sortTreatments(items: Treatment[], sortKey: SortKey): Treatment[] {
  const sorted = [...items];
  switch (sortKey) {
    case 'name':
      return sorted.sort((a, b) => a.name.localeCompare(b.name));
    case 'price':
      return sorted.sort((a, b) => a.price - b.price);
    case 'duration':
      return sorted.sort((a, b) => a.estimatedDuration - b.estimatedDuration);
    default:
      return sorted;
  }
}

function TreatmentCard({
  treatment,
  onEdit,
  canEdit,
  canReactivate,
  canViewRevenue,
  onReactivate,
}: {
  treatment: Treatment;
  onEdit: () => void;
  canEdit: boolean;
  canReactivate: boolean;
  canViewRevenue: boolean;
  onReactivate: () => void;
}) {
  return (
    <Card className="hover:shadow-sm transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-foreground text-sm">{treatment.name}</h3>
              {!treatment.isActive && <Badge variant="secondary">Inactivo</Badge>}
            </div>
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{treatment.description}</p>
            <div className="flex items-center gap-3 mt-2 flex-wrap">
              <span className="text-sm font-semibold text-secondary">{formatCurrencyMXN(treatment.price)}</span>
              <Badge variant="outline">{treatment.estimatedDuration} min</Badge>
              <span className="text-xs text-muted-foreground">{treatment.usageCount} citas</span>
              {canViewRevenue && (
                <span className="text-xs text-muted-foreground">{formatCurrencyMXN(treatment.confirmedRevenue)} ingresos</span>
              )}
            </div>
          </div>
          <div className="flex flex-col items-end gap-2 shrink-0">
            {canEdit && (
              <Button variant="secondary" size="xs" onClick={onEdit}>
                Editar
              </Button>
            )}
            {!treatment.isActive && canReactivate && (
              <Button variant="outline" size="xs" onClick={onReactivate}>
                <RotateCcw className="size-3" /> Reactivar
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function TreatmentDialog({
  open,
  treatment,
  canDelete,
  canReactivate,
  onClose,
  onSave,
  onDelete,
  onReactivate,
}: {
  open: boolean;
  treatment?: Treatment;
  canDelete: boolean;
  canReactivate: boolean;
  onClose: () => void;
  onSave: (data: TreatmentInput) => Promise<void>;
  onDelete?: () => void;
  onReactivate?: () => void;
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

  const handleReactivate = async () => {
    if (!onReactivate) return;
    setSaveError('');
    setSaving(true);
    try {
      await onReactivate();
      onClose();
    } catch {
      setSaveError('No se pudo reactivar el tratamiento.');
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
            <Input id="treatment-name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name} aria-describedby={errors.name ? 'treatment-name-error' : undefined} disabled={saving} />
            {errors.name && <FormMessage id="treatment-name-error">{errors.name}</FormMessage>}
          </FormField>
          <FormField data-invalid={!!errors.description}>
            <Label htmlFor="treatment-description">Descripcion</Label>
            <Textarea
              id="treatment-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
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
              <Input id="treatment-price" value={price} onChange={(e) => setPrice(e.target.value)} type="number" min="0" step="0.01" aria-invalid={!!errors.price} aria-describedby={errors.price ? 'treatment-price-error' : undefined} disabled={saving} />
              {errors.price && <FormMessage id="treatment-price-error">{errors.price}</FormMessage>}
            </FormField>
            <FormField data-invalid={!!errors.duration}>
              <Label htmlFor="treatment-duration">Duracion (min)</Label>
              <Input id="treatment-duration" value={duration} onChange={(e) => setDuration(e.target.value)} type="number" min="1" aria-invalid={!!errors.duration} aria-describedby={errors.duration ? 'treatment-duration-error' : undefined} disabled={saving} />
              {errors.duration && <FormMessage id="treatment-duration-error">{errors.duration}</FormMessage>}
            </FormField>
          </div>
          {saveError && <FormMessage role="alert">{saveError}</FormMessage>}
        </div>
        <DialogFooter className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {isEdit && !treatment?.isActive && canReactivate && onReactivate && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleReactivate}
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 w-full sm:w-auto"
            >
              <RotateCcw className="size-4 shrink-0" aria-hidden />
              <span>Reactivar tratamiento</span>
            </Button>
          )}
          {isEdit && treatment?.isActive && canDelete && onDelete && (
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
  const { treatments, loading, error, search, create, update, deactivate, reactivate } = useTreatments();
  const [query, setQuery] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('created');
  const [showDialog, setShowDialog] = useState(false);
  const [editing, setEditing] = useState<Treatment | undefined>();
  const [deletingTarget, setDeletingTarget] = useState<Treatment | null>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const canCreate = hasPermission('treatment.create');
  const canUpdate = hasPermission('treatment.update');
  const canDeactivate = hasPermission('treatment.deactivate');
  const canReactivate = hasPermission('treatment.reactivate');
  const canViewRevenue = hasPermission('dashboard.revenue.read');

  const handleSearch = (value: string) => {
    setQuery(value);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => search(value), 300);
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

  const handleReactivate = (treatment: Treatment) => {
    reactivate(treatment.id).catch(() => {});
  };

  const visibleTreatments = useMemo(() => {
    const filtered = showInactive ? treatments : treatments.filter((t) => t.isActive);
    return sortTreatments(filtered, sortKey);
  }, [treatments, showInactive, sortKey]);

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

        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(e) => setShowInactive(e.target.checked)}
              className="accent-secondary"
            />
            Mostrar inactivos
          </label>
          <div className="relative w-full sm:w-44">
            <NativeSelect
              aria-label="Ordenar tratamientos"
              className="w-full appearance-none pr-8 text-foreground"
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as SortKey)}
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </NativeSelect>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          </div>
        </div>

        {loading && treatments.length === 0 && <CardListSkeleton count={3} />}
        {error && <ErrorAlert error={error} />}

        {!loading && !error && visibleTreatments.length === 0 && (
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
          {visibleTreatments.map((t) => (
            <TreatmentCard
              key={t.id}
              treatment={t}
              onEdit={() => { setEditing(t); }}
              canEdit={canUpdate}
              canReactivate={canReactivate}
              canViewRevenue={canViewRevenue}
              onReactivate={() => handleReactivate(t)}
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
          canReactivate={false}
        />
      )}
      <TreatmentDialog
        key={editing?.id || 'create'}
        open={!!editing}
        treatment={editing}
        canDelete={canDeactivate}
        canReactivate={canReactivate}
        onClose={() => setEditing(undefined)}
        onSave={handleSave}
        onDelete={() => {
          if (!editing) return;
          setDeletingTarget(editing);
          setEditing(undefined);
        }}
        onReactivate={() => {
          if (!editing) return;
          handleReactivate(editing);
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
