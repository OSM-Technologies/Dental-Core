import { useState } from 'react';
import { useInventory } from '@/hooks/useInventory';
import type {
  InventoryCategory,
  InventoryCategoryInput,
  InventoryItemInput,
} from '@/hooks/useInventory';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { NativeSelect } from '@/components/ui/select';
import { FormField, FormMessage } from '@/components/ui/form-field';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Package,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Wrench,
  Search,
  CalendarClock,
  FolderPlus,
  PackagePlus,
} from 'lucide-react';
import { hasPermission } from '@/lib/auth';
import { formatDate } from '@/lib/formatters';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';

const MOVEMENT_LABELS: Record<string, string> = { STOCK_IN: 'Entrada', CONSUMPTION: 'Consumo', ADJUSTMENT_IN: 'Ajuste +', ADJUSTMENT_OUT: 'Ajuste -', INITIAL_STOCK: 'Stock inicial', EXPIRED: 'Caducado', DAMAGED: 'Dañado', LOST: 'Perdido' };

function normalizeOptional(value: string): string | undefined {
  const normalized = value.trim();
  return normalized || undefined;
}

function CategoryDialog({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (input: InventoryCategoryInput) => Promise<unknown>;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [nameError, setNameError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const normalizedName = name.trim();
    setNameError('');
    setSubmitError('');
    if (!normalizedName) {
      setNameError('El nombre es obligatorio.');
      return;
    }

    setSaving(true);
    try {
      const normalizedDescription = normalizeOptional(description);
      await onCreate({
        name: normalizedName,
        ...(normalizedDescription ? { description: normalizedDescription } : {}),
      });
      onClose();
    } catch {
      setSubmitError('No se pudo crear la categoría.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent aria-busy={saving}>
        <DialogHeader>
          <DialogTitle>Nueva categoría</DialogTitle>
          <DialogDescription>
            Agrupa artículos relacionados para organizar el inventario.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <fieldset disabled={saving} className="flex flex-col gap-4">
            <FormField data-invalid={!!nameError}>
              <Label htmlFor="inventory-category-name">Nombre de categoría *</Label>
              <Input
                id="inventory-category-name"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setNameError('');
                  setSubmitError('');
                }}
                aria-invalid={!!nameError}
                aria-describedby={nameError ? 'inventory-category-name-error' : undefined}
                autoFocus
              />
              {nameError && (
                <FormMessage id="inventory-category-name-error">{nameError}</FormMessage>
              )}
            </FormField>
            <FormField>
              <Label htmlFor="inventory-category-description">Descripción</Label>
              <Textarea
                id="inventory-category-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </FormField>
          </fieldset>
          {submitError && <FormMessage role="alert">{submitError}</FormMessage>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Creando...' : 'Crear categoría'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ItemDialog({
  categories,
  onClose,
  onCreate,
}: {
  categories: InventoryCategory[];
  onClose: () => void;
  onCreate: (input: InventoryItemInput) => Promise<unknown>;
}) {
  const [form, setForm] = useState({
    code: '',
    name: '',
    categoryId: '',
    description: '',
    unitOfMeasure: 'UNIT',
    minimumStock: '0',
    unitCost: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (field: string, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: '' }));
    setSubmitError('');
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.code.trim()) nextErrors.code = 'El código es obligatorio.';
    if (!form.name.trim()) nextErrors.name = 'El nombre es obligatorio.';
    if (!form.categoryId) nextErrors.categoryId = 'Selecciona una categoría.';
    if (Number(form.minimumStock) < 0) {
      nextErrors.minimumStock = 'El stock mínimo no puede ser negativo.';
    }
    if (form.unitCost && Number(form.unitCost) < 0) {
      nextErrors.unitCost = 'El costo no puede ser negativo.';
    }
    setErrors(nextErrors);
    setSubmitError('');
    if (Object.keys(nextErrors).length > 0) return;

    const input: InventoryItemInput = {
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      categoryId: form.categoryId,
      unitOfMeasure: form.unitOfMeasure.trim() || 'UNIT',
      minimumStock: Number(form.minimumStock) || 0,
    };
    const description = normalizeOptional(form.description);
    if (description) input.description = description;
    if (form.unitCost !== '') input.unitCost = Number(form.unitCost);

    setSaving(true);
    try {
      await onCreate(input);
      onClose();
    } catch {
      setSubmitError('No se pudo crear el artículo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto" aria-busy={saving}>
        <DialogHeader>
          <DialogTitle>Nuevo artículo</DialogTitle>
          <DialogDescription>
            Crea un artículo para poder registrar entradas, consumos y ajustes.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <fieldset disabled={saving} className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField data-invalid={!!errors.code}>
                <Label htmlFor="inventory-item-code">Código *</Label>
                <Input
                  id="inventory-item-code"
                  value={form.code}
                  onChange={(event) => set('code', event.target.value)}
                  aria-invalid={!!errors.code}
                  aria-describedby={errors.code ? 'inventory-item-code-error' : undefined}
                  autoFocus
                />
                {errors.code && <FormMessage id="inventory-item-code-error">{errors.code}</FormMessage>}
              </FormField>
              <FormField data-invalid={!!errors.name}>
                <Label htmlFor="inventory-item-name">Nombre *</Label>
                <Input
                  id="inventory-item-name"
                  value={form.name}
                  onChange={(event) => set('name', event.target.value)}
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? 'inventory-item-name-error' : undefined}
                />
                {errors.name && <FormMessage id="inventory-item-name-error">{errors.name}</FormMessage>}
              </FormField>
            </div>
            <FormField data-invalid={!!errors.categoryId}>
              <Label htmlFor="inventory-item-category">Categoría *</Label>
              <NativeSelect
                id="inventory-item-category"
                value={form.categoryId}
                onChange={(event) => set('categoryId', event.target.value)}
                aria-invalid={!!errors.categoryId}
                aria-describedby={errors.categoryId ? 'inventory-item-category-error' : undefined}
              >
                <option value="">Selecciona una categoría</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </NativeSelect>
              {errors.categoryId && (
                <FormMessage id="inventory-item-category-error">{errors.categoryId}</FormMessage>
              )}
            </FormField>
            <FormField>
              <Label htmlFor="inventory-item-description">Descripción</Label>
              <Textarea
                id="inventory-item-description"
                value={form.description}
                onChange={(event) => set('description', event.target.value)}
              />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField>
                <Label htmlFor="inventory-item-unit">Unidad</Label>
                <Input
                  id="inventory-item-unit"
                  value={form.unitOfMeasure}
                  onChange={(event) => set('unitOfMeasure', event.target.value)}
                />
              </FormField>
              <FormField data-invalid={!!errors.minimumStock}>
                <Label htmlFor="inventory-item-minimum-stock">Stock mínimo</Label>
                <Input
                  id="inventory-item-minimum-stock"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.minimumStock}
                  onChange={(event) => set('minimumStock', event.target.value)}
                  aria-invalid={!!errors.minimumStock}
                  aria-describedby={errors.minimumStock ? 'inventory-item-minimum-stock-error' : undefined}
                />
                {errors.minimumStock && (
                  <FormMessage id="inventory-item-minimum-stock-error">{errors.minimumStock}</FormMessage>
                )}
              </FormField>
              <FormField data-invalid={!!errors.unitCost}>
                <Label htmlFor="inventory-item-unit-cost">Costo unitario</Label>
                <Input
                  id="inventory-item-unit-cost"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.unitCost}
                  onChange={(event) => set('unitCost', event.target.value)}
                  aria-invalid={!!errors.unitCost}
                  aria-describedby={errors.unitCost ? 'inventory-item-unit-cost-error' : undefined}
                />
                {errors.unitCost && (
                  <FormMessage id="inventory-item-unit-cost-error">{errors.unitCost}</FormMessage>
                )}
              </FormField>
            </div>
          </fieldset>
          {submitError && <FormMessage role="alert">{submitError}</FormMessage>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Creando...' : 'Crear artículo'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function StockBadge({ current, min }: { current: number; min: number }) {
  if (current <= 0) return <span className="text-xs px-2 py-0.5 rounded-full font-semibold bg-red-100 text-red-700">Sin stock</span>;
  if (current <= min) return <span className="text-xs px-2 py-0.5 rounded-full font-semibold bg-amber-100 text-amber-700">Bajo</span>;
  return <span className="text-xs px-2 py-0.5 rounded-full font-semibold bg-muted text-secondary">OK</span>;
}

export default function InventoryPage() {
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState<string | null>(null);
  const [showCategoryDialog, setShowCategoryDialog] = useState(false);
  const [showItemDialog, setShowItemDialog] = useState(false);
  const [movementSaving, setMovementSaving] = useState(false);
  const [movementError, setMovementError] = useState('');
  const [form, setForm] = useState({ itemId: '', quantity: 1, reason: '', batchId: '' });

  const {
    items, summary, lowStockItems, expiringBatches, recentMovements, categories,
    itemsLoading, summaryLoading, lowStockLoading, expiringLoading, movementsLoading,
    error, createCategory, createItem, stockIn, consume, adjust,
  } = useInventory(search ? { search } : undefined);
  const canCreateCategory = hasPermission('inventory.category.create');
  const canCreateItem = hasPermission('inventory.item.create');
  const canCreateMovement = hasPermission('inventory.movement.create');
  const canAdjustMovement = hasPermission('inventory.movement.adjust');

  if (itemsLoading && items.length === 0) return (
    <div className="p-6 animate-pulse space-y-3">
      <div className="h-8 bg-gray-200 rounded w-1/4" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[1,2,3,4].map(i => <div key={i} className="h-20 bg-gray-100 rounded" />)}
      </div>
    </div>
  );
  if (error) return <div className="p-6"><Card><CardContent className="py-8 text-center"><Package className="mx-auto h-12 w-12 text-gray-300 mb-3" /><p className="text-gray-500">No se pudo cargar el inventario.</p></CardContent></Card></div>;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isAdjustment = showForm === 'adj';
    const quantityIsValid = isAdjustment ? form.quantity !== 0 : form.quantity > 0;
    if (!form.itemId || !quantityIsValid || (isAdjustment && !form.reason.trim())) return;

    const reason = normalizeOptional(form.reason);
    const batchId = normalizeOptional(form.batchId);
    const input = {
      inventoryItemId: form.itemId,
      quantity: form.quantity,
      ...(reason ? { reason } : {}),
      ...(batchId ? { batchId } : {}),
    };

    setMovementSaving(true);
    setMovementError('');
    try {
      if (showForm === 'in') await stockIn(input);
      else if (showForm === 'out') await consume(input);
      else if (showForm === 'adj') {
        await adjust({ ...input, reason: form.reason.trim() });
      }
      setShowForm(null);
      setForm({ itemId: '', quantity: 1, reason: '', batchId: '' });
    } catch {
      setMovementError('No se pudo registrar el movimiento.');
    } finally {
      setMovementSaving(false);
    }
  };

  const openMovementForm = (movement: string) => {
    setMovementError('');
    setForm({ itemId: '', quantity: 1, reason: '', batchId: '' });
    setShowForm(movement);
  };

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-4">
      <PageHeader
        title="Inventario"
        action={
          <div className="flex flex-wrap gap-2">
            {canCreateCategory && (
              <Button type="button" variant="outline" onClick={() => setShowCategoryDialog(true)}>
                <FolderPlus data-icon="inline-start" />
                Nueva categoría
              </Button>
            )}
            {canCreateItem && (
              <Button
                type="button"
                onClick={() => setShowItemDialog(true)}
                disabled={categories.length === 0}
                title={categories.length === 0 ? 'Crea una categoría primero' : undefined}
              >
                <PackagePlus data-icon="inline-start" />
                Nuevo artículo
              </Button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Card><CardContent className="p-3 text-center">{summaryLoading ? <div className="animate-pulse h-6 bg-gray-200 rounded mx-auto w-12" /> : <p className="text-2xl font-bold">{summary?.totalItems ?? 0}</p>}<p className="text-xs text-gray-500">Artículos</p></CardContent></Card>
        <Card className="border-amber-200"><CardContent className="p-3 text-center">{summaryLoading ? <div className="animate-pulse h-6 bg-gray-200 rounded mx-auto w-12" /> : <p className="text-2xl font-bold text-amber-600">{summary?.lowStockCount ?? 0}</p>}<p className="text-xs text-gray-500">Stock bajo</p></CardContent></Card>
        <Card className="border-red-200"><CardContent className="p-3 text-center">{summaryLoading ? <div className="animate-pulse h-6 bg-gray-200 rounded mx-auto w-12" /> : <p className="text-2xl font-bold text-red-600">{summary?.outOfStockCount ?? 0}</p>}<p className="text-xs text-gray-500">Sin stock</p></CardContent></Card>
        <Card><CardContent className="p-3 text-center">{summaryLoading ? <div className="animate-pulse h-6 bg-gray-200 rounded mx-auto w-12" /> : <p className="text-2xl font-bold text-blue-600">{summary?.expiringSoonCount ?? 0}</p>}<p className="text-xs text-gray-500">Próximos a caducar</p></CardContent></Card>
        <Card><CardContent className="p-3 text-center">{summaryLoading ? <div className="animate-pulse h-6 bg-gray-200 rounded mx-auto w-12" /> : <p className="text-2xl font-bold text-red-500">{summary?.expiredCount ?? 0}</p>}<p className="text-xs text-gray-500">Caducados</p></CardContent></Card>
      </div>

      <div className="flex gap-2 flex-wrap">
        {canCreateMovement && <Button type="button" variant="secondary" className="text-xs" onClick={() => openMovementForm('in')} disabled={items.length === 0}><ArrowDown data-icon="inline-start" size={14} />Entrada</Button>}
        {canCreateMovement && <Button type="button" variant="secondary" className="text-xs" onClick={() => openMovementForm('out')} disabled={items.length === 0}><ArrowUp data-icon="inline-start" size={14} />Consumir</Button>}
        {canAdjustMovement && <Button type="button" variant="outline" className="text-xs" onClick={() => openMovementForm('adj')} disabled={items.length === 0}><Wrench data-icon="inline-start" size={14} />Ajustar</Button>}
      </div>

      {showForm && (
        <Card className="border-primary"><CardContent className="p-4">
          <form onSubmit={handleSubmit} className="space-y-3">
            <h3 className="font-semibold text-sm">{showForm === 'in' ? 'Entrada de stock' : showForm === 'out' ? 'Consumo' : 'Ajuste'}</h3>
            <fieldset disabled={movementSaving} className="flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <FormField>
                  <Label htmlFor="inventory-item-id" className="text-xs">Artículo *</Label>
                  <NativeSelect
                    id="inventory-item-id"
                    value={form.itemId}
                    onChange={(event) => {
                      setForm((current) => ({ ...current, itemId: event.target.value }));
                      setMovementError('');
                    }}
                    required
                  >
                    <option value="">Selecciona un artículo</option>
                    {items.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.code} · {item.name}
                      </option>
                    ))}
                  </NativeSelect>
                </FormField>
                <FormField>
                  <Label htmlFor="inventory-quantity" className="text-xs">Cantidad *</Label>
                  <Input
                    id="inventory-quantity"
                    type="number"
                    value={form.quantity}
                    onChange={(event) => {
                      setForm((current) => ({ ...current, quantity: Number(event.target.value) }));
                      setMovementError('');
                    }}
                    min={showForm === 'adj' ? undefined : 0.01}
                    step="0.01"
                    required
                  />
                </FormField>
                {(showForm === 'adj' || showForm === 'out') && (
                  <FormField>
                    <Label htmlFor="inventory-reason" className="text-xs">
                      Motivo{showForm === 'adj' ? ' *' : ''}
                    </Label>
                    <Input
                      id="inventory-reason"
                      value={form.reason}
                      onChange={(event) => {
                        setForm((current) => ({ ...current, reason: event.target.value }));
                        setMovementError('');
                      }}
                      required={showForm === 'adj'}
                    />
                  </FormField>
                )}
              </div>
            </fieldset>
            {movementError && <FormMessage role="alert">{movementError}</FormMessage>}
            <div className="flex gap-2">
              <Button type="submit" className="text-xs h-7" disabled={movementSaving}>
                {movementSaving ? 'Registrando...' : 'Confirmar'}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="text-xs h-7"
                onClick={() => setShowForm(null)}
                disabled={movementSaving}
              >
                Cancelar
              </Button>
            </div>
          </form>
        </CardContent></Card>
      )}

      {lowStockLoading && lowStockItems.length === 0 && expiringLoading && expiringBatches.length === 0 && (
        <div className="animate-pulse space-y-2">
          <div className="h-10 bg-gray-100 rounded" />
        </div>
      )}

      {(lowStockItems.length > 0 || expiringBatches.length > 0) && (
        <div className="space-y-2">
          {lowStockItems.slice(0, 3).map((i) => (
            <div key={i.id} className="flex items-center gap-2 p-2 rounded bg-amber-50 border border-amber-200 text-sm">
              <AlertTriangle size={14} className="text-amber-600 shrink-0" />
              <span className="font-medium">{i.name}</span>
              <span className="text-amber-700">{i.currentStock}/{i.minimumStock} {i.unitOfMeasure}</span>
            </div>
          ))}
          {expiringBatches.slice(0, 3).map((b) => (
            <div key={b.id} className="flex items-center gap-2 p-2 rounded bg-blue-50 border border-blue-200 text-sm">
              <CalendarClock size={14} className="text-blue-600 shrink-0" />
              <span>Lote {b.batchNumber}</span>
              <span className="text-blue-700">Caduca {formatDate(b.expirationDate)}</span>
            </div>
          ))}
        </div>
      )}

      <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><Input aria-label="Buscar en inventario" placeholder="Buscar artículos..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9" /></div>

      <div className="space-y-2">
        {!itemsLoading && items.length === 0 ? (
          <EmptyState message="No se encontraron artículos." icon={<Package className="mx-auto h-12 w-12 text-gray-300 mb-3" />} />
        ) : items.map((item) => (
          <Card key={item.id} className="hover:shadow-sm transition-shadow">
            <CardContent className="p-3 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-sm truncate">{item.name}</p>
                <p className="text-xs text-gray-500">{item.code} · {item.unitOfMeasure}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-semibold text-sm">{item.currentStock}</p>
                <StockBadge current={item.currentStock} min={item.minimumStock} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {recentMovements.length > 0 && (
        <Card><CardContent className="p-4 space-y-2">
          <h3 className="font-semibold text-sm">Movimientos recientes</h3>
          {recentMovements.map((m) => (
            <div key={m.id} className="flex items-center justify-between text-xs border-b last:border-0 py-1">
              <div><span className="font-medium">{MOVEMENT_LABELS[m.movementType] || m.movementType}</span> <span className="text-gray-500">{m.quantity} unidades</span></div>
              <div className="text-right"><span className="text-gray-400">{formatDate(m.createdAt)}</span> <span className="text-gray-500">{m.previousStock}→{m.resultingStock}</span></div>
            </div>
          ))}
        </CardContent></Card>
      )}

      {movementsLoading && recentMovements.length === 0 && (
        <Card><CardContent className="p-4 space-y-2">
          <h3 className="font-semibold text-sm">Movimientos recientes</h3>
          <div className="animate-pulse space-y-2">
            <div className="h-4 bg-gray-100 rounded" />
            <div className="h-4 bg-gray-100 rounded" />
          </div>
        </CardContent></Card>
      )}

      {showCategoryDialog && (
        <CategoryDialog
          onClose={() => setShowCategoryDialog(false)}
          onCreate={createCategory}
        />
      )}
      {showItemDialog && (
        <ItemDialog
          categories={categories}
          onClose={() => setShowItemDialog(false)}
          onCreate={createItem}
        />
      )}
    </div>
  );
}
