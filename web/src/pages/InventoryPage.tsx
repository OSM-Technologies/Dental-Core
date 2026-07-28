import { useState } from 'react';
import { useInventory } from '@/hooks/useInventory';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormField } from '@/components/ui/form-field';
import { Package, AlertTriangle, ArrowDown, ArrowUp, Wrench, Search, CalendarClock } from 'lucide-react';
import { hasPermission } from '@/lib/auth';
import { formatDate } from '@/lib/formatters';
import { EmptyState } from '@/components/shared/EmptyState';

const MOVEMENT_LABELS: Record<string, string> = { STOCK_IN: 'Entrada', CONSUMPTION: 'Consumo', ADJUSTMENT_IN: 'Ajuste +', ADJUSTMENT_OUT: 'Ajuste -', INITIAL_STOCK: 'Stock inicial', EXPIRED: 'Caducado', DAMAGED: 'Dañado', LOST: 'Perdido' };

function StockBadge({ current, min }: { current: number; min: number }) {
  if (current <= 0) return <span className="text-xs px-2 py-0.5 rounded-full font-semibold bg-red-100 text-red-700">Sin stock</span>;
  if (current <= min) return <span className="text-xs px-2 py-0.5 rounded-full font-semibold bg-amber-100 text-amber-700">Bajo</span>;
  return <span className="text-xs px-2 py-0.5 rounded-full font-semibold bg-muted text-secondary">OK</span>;
}

export default function InventoryPage() {
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState<string | null>(null);
  const [form, setForm] = useState({ itemId: '', quantity: 1, reason: '', batchId: '' });

  const {
    items, summary, lowStockItems, expiringBatches, recentMovements,
    itemsLoading, summaryLoading, lowStockLoading, expiringLoading, movementsLoading,
    error, stockIn, consume, adjust,
  } = useInventory(search ? { search } : undefined);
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
  if (error) return <div className="p-6"><Card><CardContent className="py-8 text-center"><Package className="mx-auto h-12 w-12 text-gray-300 mb-3" /><p className="text-gray-500">{error}</p></CardContent></Card></div>;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.itemId || form.quantity <= 0) return;
    const input = { inventoryItemId: form.itemId, quantity: form.quantity, reason: form.reason || undefined, batchId: form.batchId || undefined };
    if (showForm === 'in') await stockIn(input);
    else if (showForm === 'out') await consume(input);
    else if (showForm === 'adj') await adjust({ ...input, reason: form.reason || 'Ajuste' });
    setShowForm(null); setForm({ itemId: '', quantity: 1, reason: '', batchId: '' });
  };

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-4">
      <h1 className="text-xl font-bold font-heading">Inventory</h1>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Card><CardContent className="p-3 text-center">{summaryLoading ? <div className="animate-pulse h-6 bg-gray-200 rounded mx-auto w-12" /> : <p className="text-2xl font-bold">{summary?.totalItems ?? 0}</p>}<p className="text-xs text-gray-500">Items</p></CardContent></Card>
        <Card className="border-amber-200"><CardContent className="p-3 text-center">{summaryLoading ? <div className="animate-pulse h-6 bg-gray-200 rounded mx-auto w-12" /> : <p className="text-2xl font-bold text-amber-600">{summary?.lowStockCount ?? 0}</p>}<p className="text-xs text-gray-500">Low stock</p></CardContent></Card>
        <Card className="border-red-200"><CardContent className="p-3 text-center">{summaryLoading ? <div className="animate-pulse h-6 bg-gray-200 rounded mx-auto w-12" /> : <p className="text-2xl font-bold text-red-600">{summary?.outOfStockCount ?? 0}</p>}<p className="text-xs text-gray-500">Out of stock</p></CardContent></Card>
        <Card><CardContent className="p-3 text-center">{summaryLoading ? <div className="animate-pulse h-6 bg-gray-200 rounded mx-auto w-12" /> : <p className="text-2xl font-bold text-blue-600">{summary?.expiringSoonCount ?? 0}</p>}<p className="text-xs text-gray-500">Expiring soon</p></CardContent></Card>
        <Card><CardContent className="p-3 text-center">{summaryLoading ? <div className="animate-pulse h-6 bg-gray-200 rounded mx-auto w-12" /> : <p className="text-2xl font-bold text-red-500">{summary?.expiredCount ?? 0}</p>}<p className="text-xs text-gray-500">Expired</p></CardContent></Card>
      </div>

      <div className="flex gap-2 flex-wrap">
        {canCreateMovement && <Button variant="secondary" className="text-xs" onClick={() => setShowForm('in')}><ArrowDown size={14} className="mr-1" />Stock In</Button>}
        {canCreateMovement && <Button variant="secondary" className="text-xs" onClick={() => setShowForm('out')}><ArrowUp size={14} className="mr-1" />Consume</Button>}
        {canAdjustMovement && <Button variant="outline" className="text-xs" onClick={() => setShowForm('adj')}><Wrench size={14} className="mr-1" />Adjust</Button>}
      </div>

      {showForm && (
        <Card className="border-primary"><CardContent className="p-4">
          <form onSubmit={handleSubmit} className="space-y-3">
            <h3 className="font-semibold text-sm">{showForm === 'in' ? 'Stock Entry' : showForm === 'out' ? 'Consumption' : 'Adjustment'}</h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <FormField><Label htmlFor="inventory-item-id" className="text-xs">Item ID *</Label><Input id="inventory-item-id" value={form.itemId} onChange={e => setForm(p => ({ ...p, itemId: e.target.value }))} placeholder="UUID" required /></FormField>
              <FormField><Label htmlFor="inventory-quantity" className="text-xs">Quantity *</Label><Input id="inventory-quantity" type="number" value={form.quantity} onChange={e => setForm(p => ({ ...p, quantity: +e.target.value }))} min={1} required /></FormField>
              {(showForm === 'adj' || showForm === 'out') && <FormField><Label htmlFor="inventory-reason" className="text-xs">Reason{showForm==='adj'?' *':''}</Label><Input id="inventory-reason" value={form.reason} onChange={e => setForm(p => ({ ...p, reason: e.target.value }))} required={showForm==='adj'} /></FormField>}
            </div>
            <div className="flex gap-2"><Button type="submit" className="text-xs h-7">Confirm</Button><Button type="button" variant="outline" className="text-xs h-7" onClick={() => setShowForm(null)}>Cancel</Button></div>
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
              <span>Batch {b.batchNumber}</span>
              <span className="text-blue-700">Expires {formatDate(b.expirationDate)}</span>
            </div>
          ))}
        </div>
      )}

      <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><Input aria-label="Search inventory" placeholder="Search items..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9" /></div>

      <div className="space-y-2">
        {!itemsLoading && items.length === 0 ? (
          <EmptyState message="No items found." icon={<Package className="mx-auto h-12 w-12 text-gray-300 mb-3" />} />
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
          <h3 className="font-semibold text-sm">Recent Movements</h3>
          {recentMovements.map((m) => (
            <div key={m.id} className="flex items-center justify-between text-xs border-b last:border-0 py-1">
              <div><span className="font-medium">{MOVEMENT_LABELS[m.movementType] || m.movementType}</span> <span className="text-gray-500">{m.quantity} units</span></div>
              <div className="text-right"><span className="text-gray-400">{formatDate(m.createdAt)}</span> <span className="text-gray-500">{m.previousStock}→{m.resultingStock}</span></div>
            </div>
          ))}
        </CardContent></Card>
      )}

      {movementsLoading && recentMovements.length === 0 && (
        <Card><CardContent className="p-4 space-y-2">
          <h3 className="font-semibold text-sm">Recent Movements</h3>
          <div className="animate-pulse space-y-2">
            <div className="h-4 bg-gray-100 rounded" />
            <div className="h-4 bg-gray-100 rounded" />
          </div>
        </CardContent></Card>
      )}
    </div>
  );
}
