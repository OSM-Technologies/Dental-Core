import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTreatments } from '@/hooks/useTreatments';
import type { Treatment, TreatmentInput } from '@/hooks/useTreatments';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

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
            <h3 className="font-semibold text-[#1D2B2E] text-sm">{treatment.name}</h3>
            <p className="text-xs text-[rgba(29,43,46,0.70)] mt-1 line-clamp-2">{treatment.description}</p>
            <div className="flex items-center gap-3 mt-2">
              <span className="text-sm font-semibold text-[#4DB6AC]">${treatment.price}</span>
              <span className="text-xs text-[rgba(29,43,46,0.70)]">⏱ {treatment.estimatedDuration} min</span>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Button variant="secondary" className="text-xs h-7 px-2" onClick={onEdit}>
              Edit
            </Button>
            {treatment.isActive && (
              <button
                onClick={onDeactivate}
                className="text-xs h-7 px-2 rounded-[10px] border border-red-200 text-red-500 hover:bg-red-50 transition-colors"
              >
                ✕
              </button>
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

  if (!open) return null;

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
  };

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-lg" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-heading font-bold text-lg text-[#1D2B2E] mb-4">
          {isEdit ? 'Edit Treatment' : 'New Treatment'}
        </h3>
        <div className="space-y-3">
          <div>
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Treatment name" />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
          </div>
          <div>
            <Label>Description</Label>
            <textarea
              className="w-full rounded-[10px] border border-[rgba(29,43,46,0.16)] bg-white px-3 py-2 text-sm font-sans text-[#1D2B2E] placeholder:text-[rgba(29,43,46,0.70)] outline-none focus-visible:border-[#4FC3F7] focus-visible:ring-[3px] focus-visible:ring-[rgba(79,195,247,0.42)] resize-none h-20"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the procedure..."
            />
            {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Price ($)</Label>
              <Input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0.00" type="number" min="0" step="0.01" />
              {errors.price && <p className="text-red-500 text-xs mt-1">{errors.price}</p>}
            </div>
            <div>
              <Label>Duration (min)</Label>
              <Input value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="0" type="number" min="1" />
              {errors.duration && <p className="text-red-500 text-xs mt-1">{errors.duration}</p>}
            </div>
          </div>
        </div>
        <div className="flex gap-2 mt-6">
          <Button variant="primary" className="flex-1" onClick={handleSave}>
            {isEdit ? 'Save Changes' : 'Add Treatment'}
          </Button>
          <Button variant="outline" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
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
      setShowDialog(false);
    }
  };

  return (
    <div className="min-h-svh bg-[#F5F7F8]">
      <div className="max-w-3xl mx-auto p-4 md:p-6">
        {/* Header */}
        <button onClick={() => navigate(-1)} className="text-sm text-[#4FC3F7] hover:underline mb-3 inline-block">
          ← Back
        </button>

        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-heading font-bold text-[#1D2B2E]">Treatment Management</h1>
            <p className="text-sm text-[rgba(29,43,46,0.70)]">Catalog and patient treatment plans</p>
          </div>
          {/* Avatar placeholder */}
          <div className="h-10 w-10 rounded-full bg-[#4DB6AC] flex items-center justify-center text-[#1D2B2E] font-bold font-heading text-sm">
            AD
          </div>
        </div>

        {/* Segmented control / Tabs */}
        <div className="flex bg-[#F5F7F8] rounded-xl p-1 mb-4 border border-[rgba(29,43,46,0.08)]">
          {(['catalog', 'patient'] as Tab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2 text-sm font-medium rounded-[10px] transition-colors ${
                activeTab === tab
                  ? 'bg-[#4DB6AC] text-[#1D2B2E]'
                  : 'text-[rgba(29,43,46,0.70)] hover:text-[#1D2B2E]'
              }`}
            >
              {tab === 'catalog' ? 'Catalog' : 'Patient View'}
            </button>
          ))}
        </div>

        {/* Catalog View */}
        {activeTab === 'catalog' && (
          <>
            <div className="mb-4">
              <Input
                placeholder="Search treatments..."
                value={query}
                onChange={(e) => handleSearch(e.target.value)}
              />
            </div>

            {loading && (
              <p className="text-center py-8 text-[rgba(29,43,46,0.70)]">Searching...</p>
            )}
            {error && (
              <p className="text-center py-8 text-red-500">Error: {error}</p>
            )}

            {!loading && !error && treatments.length === 0 && (
              <Card>
                <CardContent className="text-center py-12 text-[rgba(29,43,46,0.70)]">
                  <p className="mb-2">No treatments found</p>
                  <Button variant="primary" onClick={() => setShowDialog(true)}>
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
              <Button variant="primary" className="w-full" onClick={() => setShowDialog(true)}>
                + New Treatment
              </Button>
            </div>
          </>
        )}

        {/* Patient View — placeholder */}
        {activeTab === 'patient' && (
          <Card>
            <CardContent className="text-center py-16 text-[rgba(29,43,46,0.70)]">
              <p className="text-lg font-heading font-semibold text-[#1D2B2E] mb-2">
                Patient Treatment Plans
              </p>
              <p className="text-sm">
                This view will show patient-specific treatment progress, costs, and history. Coming after patient management is implemented.
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Dialogs */}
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
  );
}
