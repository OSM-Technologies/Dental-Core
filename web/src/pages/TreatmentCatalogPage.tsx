import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTreatments } from '@/hooks/useTreatments';
import type { Treatment, TreatmentInput } from '@/hooks/useTreatments';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormField, FormMessage } from '@/components/ui/form-field';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { X } from 'lucide-react';

type Tab = 'catalog' | 'patient';

function TreatmentCard({
  treatment,
  onEdit,
  onDeactivate,
}: {
  treatment: Treatment;
  onEdit: () => void;
  onDeactivate: () => void;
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
          <div className="flex items-center gap-1 shrink-0">
            <Button variant="secondary" size="xs" onClick={onEdit}>
              Edit
            </Button>
            {treatment.isActive && (
              <Button
                variant="ghost"
                size="icon-xs"
                className="text-destructive hover:bg-destructive/10"
                onClick={onDeactivate}
                aria-label="Deactivate treatment"
              >
                <X className="size-3" />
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
  onClose,
  onSave,
}: {
  open: boolean;
  treatment?: Treatment;
  onClose: () => void;
  onSave: (data: TreatmentInput) => void;
}) {
  const [name, setName] = useState(treatment?.name || '');
  const [description, setDescription] = useState(treatment?.description || '');
  const [price, setPrice] = useState(treatment?.price?.toString() || '');
  const [duration, setDuration] = useState(treatment?.estimatedDuration?.toString() || '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const isEdit = !!treatment;

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Name is required';
    if (!description.trim()) e.description = 'Description is required';
    const p = parseFloat(price);
    if (isNaN(p) || p <= 0) e.price = 'Price must be a positive number';
    const d = parseInt(duration);
    if (isNaN(d) || d <= 0) e.duration = 'Duration must be a positive number';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    onSave({
      name: name.trim(),
      description: description.trim(),
      price: parseFloat(price),
      estimatedDuration: parseInt(duration),
    });
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Treatment' : 'New Treatment'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <FormField>
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Treatment name" />
            {errors.name && <FormMessage>{errors.name}</FormMessage>}
          </FormField>
          <FormField>
            <Label>Description</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the procedure..."
              className="h-20 resize-none"
            />
            {errors.description && <FormMessage>{errors.description}</FormMessage>}
          </FormField>
          <div className="grid gap-3 md:grid-cols-2">
            <FormField>
              <Label>Price ($)</Label>
              <Input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0.00" type="number" min="0" step="0.01" />
              {errors.price && <FormMessage>{errors.price}</FormMessage>}
            </FormField>
            <FormField>
              <Label>Duration (min)</Label>
              <Input value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="0" type="number" min="1" />
              {errors.duration && <FormMessage>{errors.duration}</FormMessage>}
            </FormField>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave}>
            {isEdit ? 'Save Changes' : 'Add Treatment'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function TreatmentCatalogPage() {
  const navigate = useNavigate();
  const { treatments, loading, error, search, create, update, deactivate } = useTreatments();
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<Tab>('catalog');
  const [showDialog, setShowDialog] = useState(false);
  const [editing, setEditing] = useState<Treatment | undefined>();

  const handleSearch = (value: string) => {
    setQuery(value);
    search(value);
  };

  const handleSave = (data: TreatmentInput) => {
    if (editing) {
      update(editing.id, data);
      setEditing(undefined);
    } else {
      create(data);
    }
  };

  return (
    <div className="min-h-svh bg-background">
      <div className="max-w-3xl mx-auto p-4 md:p-6">
        <Button variant="link" onClick={() => { if (window.history.length > 1) navigate(-1); else navigate('/treatments'); }} className="mb-3 inline-block px-0">← Back</Button>

        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-heading font-bold text-foreground">Treatment Management</h1>
            <p className="text-sm text-muted-foreground">Catalog and patient treatment plans</p>
          </div>
          <div className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground font-bold font-heading text-sm">
            AD
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as Tab)} className="mb-4">
          <TabsList>
            <TabsTrigger value="catalog">Catalog</TabsTrigger>
            <TabsTrigger value="patient">Patient View</TabsTrigger>
          </TabsList>

          <TabsContent value="catalog" className="mt-4">
            <div className="mb-4">
              <Input
                placeholder="Search treatments..."
                value={query}
                onChange={(e) => handleSearch(e.target.value)}
              />
            </div>

            {loading && (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
              </div>
            )}
            {error && (
              <p className="text-center py-8 text-destructive">Error: {error}</p>
            )}

            {!loading && !error && treatments.length === 0 && (
              <Card>
                <CardContent className="text-center py-12 text-muted-foreground">
                  <p className="mb-2">No treatments found</p>
                  <Button onClick={() => setShowDialog(true)}>
                    + New Treatment
                  </Button>
                </CardContent>
              </Card>
            )}

            <div className="space-y-2">
              {treatments.map((t) => (
                <TreatmentCard
                  key={t.id}
                  treatment={t}
                  onEdit={() => { setEditing(t); }}
                  onDeactivate={() => deactivate(t.id)}
                />
              ))}
            </div>

            <div className="mt-4">
              <Button className="w-full" onClick={() => setShowDialog(true)}>
                + New Treatment
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="patient" className="mt-4">
            <Card>
              <CardContent className="text-center py-16 text-muted-foreground">
                <p className="text-lg font-heading font-semibold text-foreground mb-2">
                  Patient Treatment Plans
                </p>
                <p className="text-sm">
                  This view will show patient-specific treatment progress, costs, and history. Coming after patient management is implemented.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <TreatmentDialog
          open={showDialog}
          onClose={() => setShowDialog(false)}
          onSave={handleSave}
        />
        <TreatmentDialog
          open={!!editing}
          treatment={editing}
          onClose={() => setEditing(undefined)}
          onSave={handleSave}
        />
      </div>
    </div>
  );
}
