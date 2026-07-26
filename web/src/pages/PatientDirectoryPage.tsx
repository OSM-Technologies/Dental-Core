import { useState } from 'react';
import { Link } from 'react-router-dom';
import { usePatients } from '@/hooks/usePatients';
import type { Patient, PatientInput } from '@/hooks/usePatients';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormField, FormMessage } from '@/components/ui/form-field';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { UserPlus } from 'lucide-react';

const AVATAR_COLORS = ['#4FC3F7', '#4DB6AC', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#10B981', '#6366F1'];
const PHONE_FORMAT_MESSAGE = 'Enter 7 to 15 digits. Country code is optional.';

function getAvatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function normalizePhone(value: string): string {
  return value.trim().replace(/[\s()-]/g, '');
}

function isValidPhone(value: string): boolean {
  return /^\+?\d{7,15}$/.test(normalizePhone(value));
}

function normalizeOptional(value?: string): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function buildPatientPayload(form: PatientInput): PatientInput {
  const payload: PatientInput = {
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    phone: normalizePhone(form.phone),
    dateOfBirth: form.dateOfBirth,
    emergencyContactName: form.emergencyContactName.trim(),
    emergencyContactPhone: normalizePhone(form.emergencyContactPhone),
  };

  const email = normalizeOptional(form.email);
  if (email) payload.email = email.toLowerCase();

  const gender = normalizeOptional(form.gender);
  if (gender) payload.gender = gender;

  const address = normalizeOptional(form.address);
  if (address) payload.address = address;

  const allergies = normalizeOptional(form.allergies);
  if (allergies) payload.allergies = allergies;

  const emergencyContactRelationship = normalizeOptional(form.emergencyContactRelationship);
  if (emergencyContactRelationship) payload.emergencyContactRelationship = emergencyContactRelationship;

  return payload;
}

function PatientCard({ patient, onEdit, onToggle }: { patient: Patient; onEdit: () => void; onToggle: () => void }) {
  const initials = `${patient.firstName[0]}${patient.lastName[0]}`;
  return (
    <Card className="hover:shadow-sm transition-shadow">
      <CardContent className="flex items-center gap-4 py-4">
        <div className="h-12 w-12 rounded-full flex items-center justify-center text-white font-bold font-heading text-lg shrink-0" style={{ backgroundColor: getAvatarColor(patient.firstName + patient.lastName) }}>
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-sm">{patient.firstName} {patient.lastName}</div>
          <div className="text-xs text-muted-foreground">ID: #{patient.id.slice(0, 8).toUpperCase()}</div>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant={patient.isActive ? 'secondary' : 'outline'}>
              {patient.isActive ? 'Active' : 'Inactive'}
            </Badge>
            <span className="text-xs text-muted-foreground">{patient.phone}</span>
          </div>
        </div>
        <div className="flex gap-1 shrink-0">
          <Link to={`/patients/${patient.id}/records`}>
            <Button variant="secondary" className="text-xs h-7 px-2">Record</Button>
          </Link>
          <Link to={`/patients/${patient.id}/treatment-plans`}>
            <Button variant="secondary" className="text-xs h-7 px-2">Plans</Button>
          </Link>
          <Link to={`/lab?patientId=${patient.id}`}>
            <Button variant="secondary" className="text-xs h-7 px-2">Lab</Button>
          </Link>
          <Button variant="secondary" className="text-xs h-7 px-2" onClick={onEdit}>Edit</Button>
          <Button variant="outline" className="text-xs h-7 px-2 border-red-200 text-red-500 hover:bg-red-50" onClick={onToggle}>
            {patient.isActive ? 'Deact' : 'Reactivate'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function PatientDialog({ open, patient, onClose, onSave }: {
  open: boolean; patient?: Patient; onClose: () => void; onSave: (data: PatientInput) => Promise<unknown> | unknown;
}) {
  const [form, setForm] = useState<PatientInput>({
    firstName: patient?.firstName || '', lastName: patient?.lastName || '',
    email: patient?.email || '', phone: patient?.phone || '',
    dateOfBirth: patient?.dateOfBirth?.split('T')[0] || '',
    gender: patient?.gender || '', address: patient?.address || '',
    allergies: patient?.allergies || '',
    emergencyContactName: patient?.emergencyContactName || '',
    emergencyContactPhone: patient?.emergencyContactPhone || '',
    emergencyContactRelationship: patient?.emergencyContactRelationship || '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');

  const isEdit = !!patient;

  const set = (f: string, v: string) => {
    setSubmitError('');
    setForm((p) => ({ ...p, [f]: v }));
  };

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!form.firstName.trim()) e.firstName = 'Required';
    if (!form.lastName.trim()) e.lastName = 'Required';
    if (!form.phone.trim()) e.phone = 'Required';
    else if (!isValidPhone(form.phone)) e.phone = PHONE_FORMAT_MESSAGE;
    if (!form.dateOfBirth) e.dateOfBirth = 'Required';
    if (form.dateOfBirth && new Date(form.dateOfBirth) > new Date()) e.dateOfBirth = 'Cannot be in the future';
    if (form.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = 'Invalid email';
    if (!form.emergencyContactName.trim()) e.emergencyContactName = 'Required';
    if (!form.emergencyContactPhone.trim()) e.emergencyContactPhone = 'Required';
    else if (!isValidPhone(form.emergencyContactPhone)) e.emergencyContactPhone = PHONE_FORMAT_MESSAGE;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    setSubmitError('');
    if (!validate()) return;

    try {
      await onSave(buildPatientPayload(form));
      onClose();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Could not save patient');
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Patient' : 'New Patient'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            <FormField><Label>First Name *</Label><Input value={form.firstName} onChange={(e) => set('firstName', e.target.value)} />{errors.firstName && <FormMessage>{errors.firstName}</FormMessage>}</FormField>
            <FormField><Label>Last Name *</Label><Input value={form.lastName} onChange={(e) => set('lastName', e.target.value)} />{errors.lastName && <FormMessage>{errors.lastName}</FormMessage>}</FormField>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <FormField><Label>Email</Label><Input value={form.email} onChange={(e) => set('email', e.target.value)} type="email" placeholder="patient@example.com" />{errors.email && <FormMessage>{errors.email}</FormMessage>}</FormField>
            <FormField><Label>Phone *</Label><Input value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="5551234567" />{errors.phone && <FormMessage>{errors.phone}</FormMessage>}</FormField>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <FormField><Label>Date of Birth *</Label><Input value={form.dateOfBirth} onChange={(e) => set('dateOfBirth', e.target.value)} type="date" />{errors.dateOfBirth && <FormMessage>{errors.dateOfBirth}</FormMessage>}</FormField>
            <FormField>
              <Label>Gender</Label>
              <Select value={form.gender ?? ''} onValueChange={(v) => set('gender', v ?? '')}>
                <SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Male">Male</SelectItem>
                  <SelectItem value="Female">Female</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                  <SelectItem value="Prefer not to say">Prefer not to say</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
          </div>
          <FormField><Label>Address</Label><Input value={form.address} onChange={(e) => set('address', e.target.value)} /></FormField>
          <FormField><Label>Allergies</Label><Input value={form.allergies} onChange={(e) => set('allergies', e.target.value)} /></FormField>
          <hr className="border-border" />
          <p className="text-sm font-semibold text-foreground">Emergency Contact</p>
          <FormField><Label>Name *</Label><Input value={form.emergencyContactName} onChange={(e) => set('emergencyContactName', e.target.value)} />{errors.emergencyContactName && <FormMessage>{errors.emergencyContactName}</FormMessage>}</FormField>
          <div className="grid gap-3 md:grid-cols-2">
            <FormField><Label>Phone *</Label><Input value={form.emergencyContactPhone} onChange={(e) => set('emergencyContactPhone', e.target.value)} placeholder="5598765432" />{errors.emergencyContactPhone && <FormMessage>{errors.emergencyContactPhone}</FormMessage>}</FormField>
            <FormField><Label>Relationship</Label><Input value={form.emergencyContactRelationship} onChange={(e) => set('emergencyContactRelationship', e.target.value)} /></FormField>
          </div>
          {submitError && <FormMessage>{submitError}</FormMessage>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave}>{isEdit ? 'Save Changes' : 'Add Patient'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const FILTERS = [
  { label: 'All', value: undefined as boolean | undefined },
  { label: 'Active', value: true },
  { label: 'Inactive', value: false },
];

export default function PatientDirectoryPage() {
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<boolean | undefined>();
  const [showDialog, setShowDialog] = useState(false);
  const [editing, setEditing] = useState<Patient | undefined>();

  const { patients, total, loading, error, loadMore, create, update, deactivate, reactivate } = usePatients(search || undefined, activeFilter);

  const handleSave = async (data: PatientInput) => {
    if (editing) {
      await update(editing.id, data);
      setEditing(undefined);
      return;
    }

    await create(data);
  };

  const activeTab = activeFilter === undefined ? 'all' : activeFilter ? 'active' : 'inactive';

  return (
    <div className="min-h-svh bg-background">
      <div className="max-w-3xl mx-auto p-4 md:p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-heading font-bold text-foreground">Patient Directory</h1>
            <p className="text-sm text-muted-foreground">{total} patients</p>
          </div>
          <Button onClick={() => setShowDialog(true)}><UserPlus className="size-4" /> New Patient</Button>
        </div>

        <div className="flex gap-3 mb-4">
          <Input className="flex-1" placeholder="Search by name, ID, or phone..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <Tabs value={activeTab} onValueChange={(v) => setActiveFilter(v === 'all' ? undefined : v === 'active')}>
            <TabsList>
              {FILTERS.map(f => (
                <TabsTrigger key={f.label} value={f.label.toLowerCase()}>{f.label}</TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {loading && (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
          </div>
        )}
        {error && <p className="text-center py-8 text-destructive">{error}</p>}

        <div className="space-y-2">
          {patients.map((p) => (
            <PatientCard key={p.id} patient={p} onEdit={() => setEditing(p)} onToggle={() => p.isActive ? deactivate(p.id) : reactivate(p.id)} />
          ))}
          {!loading && patients.length === 0 && (
            <Card><CardContent className="text-center py-12 text-muted-foreground">No patients found</CardContent></Card>
          )}
        </div>

        {patients.length < total && (
          <div className="text-center mt-4">
            <Button variant="outline" onClick={loadMore}>Load More Patients</Button>
          </div>
        )}
      </div>

      <PatientDialog open={showDialog} onClose={() => setShowDialog(false)} onSave={handleSave} />
      <PatientDialog open={!!editing} patient={editing} onClose={() => setEditing(undefined)} onSave={handleSave} />
    </div>
  );
}
