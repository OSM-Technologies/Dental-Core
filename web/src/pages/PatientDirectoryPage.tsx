import { useState } from 'react';
import { Link } from 'react-router-dom';
import { usePatients } from '@/hooks/usePatients';
import type { Patient, PatientInput } from '@/hooks/usePatients';
import { Card, CardContent } from '@/components/ui/card';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormField, FormMessage } from '@/components/ui/form-field';
import { Badge } from '@/components/ui/badge';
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
import { getAvatarColor, getInitials } from '@/lib/avatar';
import { CardListSkeleton } from '@/components/shared/CardListSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { SearchInput } from '@/components/shared/SearchInput';
import { ErrorAlert } from '@/components/shared/ErrorAlert';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { FilterTabs } from '@/components/shared/FilterTabs';
import { DatePicker } from '@/components/shared/DatePicker';
import { isCalendarDateAfter, toLocalDateInputValue } from '@/lib/date';
import { hasPermission } from '@/lib/auth';

const PHONE_FORMAT_MESSAGE = 'Enter 7 to 15 digits. Country code is optional.';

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

function PatientCard({
  patient,
  onEdit,
  onToggle,
  canUpdate,
  canToggle,
  canReadRecord,
  canReadPlans,
  canReadLab,
  pending,
}: {
  patient: Patient;
  onEdit: () => void;
  onToggle: () => void;
  canUpdate: boolean;
  canToggle: boolean;
  canReadRecord: boolean;
  canReadPlans: boolean;
  canReadLab: boolean;
  pending: boolean;
}) {
  const initials = getInitials(`${patient.firstName} ${patient.lastName}`);
  return (
    <Card className="hover:shadow-sm transition-shadow">
      <CardContent className="flex flex-col items-stretch gap-3 py-4 sm:flex-row sm:items-center sm:gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="h-12 w-12 rounded-full flex items-center justify-center text-white font-bold font-heading text-lg shrink-0" style={{ backgroundColor: getAvatarColor(patient.firstName + patient.lastName) }}>
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-semibold text-sm">{patient.firstName} {patient.lastName}</div>
            <div className="truncate text-xs text-muted-foreground">ID: #{patient.id.slice(0, 8).toUpperCase()}</div>
            <div className="mt-1 flex min-w-0 flex-wrap items-center gap-2">
              <Badge variant={patient.isActive ? 'secondary' : 'outline'}>
                {patient.isActive ? 'Active' : 'Inactive'}
              </Badge>
              <span className="break-all text-xs text-muted-foreground">{patient.phone}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-1 sm:ml-auto sm:shrink-0 sm:justify-end">
          <Link to={`/patients/${patient.id}`} className={buttonVariants({ variant: 'outline', className: 'text-xs h-7 px-2' })}>Perfil</Link>
          {canReadRecord && <Link to={`/patients/${patient.id}/records`} className={buttonVariants({ variant: 'secondary', className: 'text-xs h-7 px-2' })}>Expediente</Link>}
          {canReadPlans && <Link to={`/patients/${patient.id}/treatment-plans`} className={buttonVariants({ variant: 'secondary', className: 'text-xs h-7 px-2' })}>Planes</Link>}
          {canReadLab && <Link to={`/lab?patientId=${patient.id}`} className={buttonVariants({ variant: 'secondary', size: 'xs' })}>Lab</Link>}
          {canUpdate && <Button variant="secondary" size="xs" onClick={onEdit} disabled={pending}>Edit</Button>}
          {canToggle && (
            <Button variant="outline" size="xs" className="border-red-200 text-red-500 hover:bg-red-50" onClick={onToggle} disabled={pending}>
              {pending ? 'Procesando...' : patient.isActive ? 'Deact' : 'Reactivate'}
            </Button>
          )}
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
  const [saving, setSaving] = useState(false);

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
    if (form.dateOfBirth && isCalendarDateAfter(form.dateOfBirth, toLocalDateInputValue())) e.dateOfBirth = 'Cannot be in the future';
    if (form.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = 'Invalid email';
    if (!form.emergencyContactName.trim()) e.emergencyContactName = 'Required';
    if (!form.emergencyContactPhone.trim()) e.emergencyContactPhone = 'Required';
    else if (!isValidPhone(form.emergencyContactPhone)) e.emergencyContactPhone = PHONE_FORMAT_MESSAGE;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (saving) return;
    setSubmitError('');
    if (!validate()) return;

    setSaving(true);
    try {
      await onSave(buildPatientPayload(form));
      onClose();
    } catch {
      setSubmitError('No se pudo guardar el paciente.');
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    if (!saving) onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) handleClose(); }}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" aria-busy={saving}>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Patient' : 'New Patient'}</DialogTitle>
        </DialogHeader>
        <fieldset disabled={saving} className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            <FormField data-invalid={!!errors.firstName}>
              <Label htmlFor="patient-first-name">First Name *</Label>
              <Input id="patient-first-name" value={form.firstName} onChange={(e) => set('firstName', e.target.value)} aria-invalid={!!errors.firstName} aria-describedby={errors.firstName ? 'patient-first-name-error' : undefined} />
              {errors.firstName && <FormMessage id="patient-first-name-error">{errors.firstName}</FormMessage>}
            </FormField>
            <FormField data-invalid={!!errors.lastName}>
              <Label htmlFor="patient-last-name">Last Name *</Label>
              <Input id="patient-last-name" value={form.lastName} onChange={(e) => set('lastName', e.target.value)} aria-invalid={!!errors.lastName} aria-describedby={errors.lastName ? 'patient-last-name-error' : undefined} />
              {errors.lastName && <FormMessage id="patient-last-name-error">{errors.lastName}</FormMessage>}
            </FormField>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <FormField data-invalid={!!errors.email}>
              <Label htmlFor="patient-email">Email</Label>
              <Input id="patient-email" value={form.email} onChange={(e) => set('email', e.target.value)} type="email" placeholder="patient@example.com" aria-invalid={!!errors.email} aria-describedby={errors.email ? 'patient-email-error' : undefined} />
              {errors.email && <FormMessage id="patient-email-error">{errors.email}</FormMessage>}
            </FormField>
            <FormField data-invalid={!!errors.phone}>
              <Label htmlFor="patient-phone">Phone *</Label>
              <Input id="patient-phone" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="5551234567" aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'patient-phone-error' : undefined} />
              {errors.phone && <FormMessage id="patient-phone-error">{errors.phone}</FormMessage>}
            </FormField>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <FormField data-invalid={!!errors.dateOfBirth}>
              <Label htmlFor="patient-date-of-birth">Date of Birth *</Label>
              <DatePicker id="patient-date-of-birth" value={form.dateOfBirth ? new Date(form.dateOfBirth + 'T00:00:00') : null} onChange={(date) => set('dateOfBirth', `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`)} placeholder="Select birth date" locale="en-US" disableFuture ariaInvalid={!!errors.dateOfBirth} ariaDescribedby={errors.dateOfBirth ? 'patient-date-of-birth-error' : undefined} />
              {errors.dateOfBirth && <FormMessage id="patient-date-of-birth-error">{errors.dateOfBirth}</FormMessage>}
            </FormField>
            <FormField>
              <Label htmlFor="patient-gender">Gender</Label>
              <Select value={form.gender ?? ''} onValueChange={(v) => set('gender', v ?? '')}>
                <SelectTrigger id="patient-gender"><SelectValue placeholder="Select gender" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Male">Male</SelectItem>
                  <SelectItem value="Female">Female</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                  <SelectItem value="Prefer not to say">Prefer not to say</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
          </div>
          <FormField><Label htmlFor="patient-address">Address</Label><Input id="patient-address" value={form.address} onChange={(e) => set('address', e.target.value)} /></FormField>
          <FormField><Label htmlFor="patient-allergies">Allergies</Label><Input id="patient-allergies" value={form.allergies} onChange={(e) => set('allergies', e.target.value)} /></FormField>
          <hr className="border-border" />
          <p className="text-sm font-semibold text-foreground">Emergency Contact</p>
          <FormField data-invalid={!!errors.emergencyContactName}>
            <Label htmlFor="patient-emergency-name">Name *</Label>
            <Input id="patient-emergency-name" value={form.emergencyContactName} onChange={(e) => set('emergencyContactName', e.target.value)} aria-invalid={!!errors.emergencyContactName} aria-describedby={errors.emergencyContactName ? 'patient-emergency-name-error' : undefined} />
            {errors.emergencyContactName && <FormMessage id="patient-emergency-name-error">{errors.emergencyContactName}</FormMessage>}
          </FormField>
          <div className="grid gap-3 md:grid-cols-2">
            <FormField data-invalid={!!errors.emergencyContactPhone}>
              <Label htmlFor="patient-emergency-phone">Phone *</Label>
              <Input id="patient-emergency-phone" value={form.emergencyContactPhone} onChange={(e) => set('emergencyContactPhone', e.target.value)} placeholder="5598765432" aria-invalid={!!errors.emergencyContactPhone} aria-describedby={errors.emergencyContactPhone ? 'patient-emergency-phone-error' : undefined} />
              {errors.emergencyContactPhone && <FormMessage id="patient-emergency-phone-error">{errors.emergencyContactPhone}</FormMessage>}
            </FormField>
            <FormField><Label htmlFor="patient-emergency-relationship">Relationship</Label><Input id="patient-emergency-relationship" value={form.emergencyContactRelationship} onChange={(e) => set('emergencyContactRelationship', e.target.value)} /></FormField>
          </div>
          {submitError && <FormMessage role="alert">{submitError}</FormMessage>}
        </fieldset>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={handleClose} disabled={saving}>Cancel</Button>
          <Button type="button" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Patient'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const PATIENT_FILTER_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

export default function PatientDirectoryPage() {
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<boolean | undefined>();
  const [showDialog, setShowDialog] = useState(false);
  const [editing, setEditing] = useState<Patient | undefined>();
  const [deactivateTarget, setDeactivateTarget] = useState<Patient | null>(null);
  const [reactivatingId, setReactivatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  const { patients, total, loading, error, loadMore, create, update, deactivate, reactivate } = usePatients(search || undefined, activeFilter);
  const canCreate = hasPermission('patient.create');
  const canUpdate = hasPermission('patient.update');
  const canDeactivate = hasPermission('patient.deactivate');
  const canReactivate = hasPermission('patient.reactivate');
  const canReadRecord = hasPermission('clinical_record.read');
  const canReadPlans = hasPermission('treatment_plan.read');
  const canReadLab = hasPermission('laboratory_order.read');

  const handleSave = async (data: PatientInput) => {
    if (editing) {
      await update(editing.id, data);
      setEditing(undefined);
      return;
    }

    await create(data);
  };

  const activeTab = activeFilter === undefined ? 'all' : activeFilter ? 'active' : 'inactive';

  const handleReactivate = async (patientId: string) => {
    if (reactivatingId) return;
    setReactivatingId(patientId);
    setActionError('');
    try {
      await reactivate(patientId);
    } catch {
      setActionError('No se pudo reactivar el paciente.');
    } finally {
      setReactivatingId(null);
    }
  };

  return (
    <div className="min-h-svh bg-background">
      <div className="max-w-3xl mx-auto p-4 md:p-6">
        <PageHeader
          title="Patient Directory"
          count={`${total} patients`}
          action={canCreate ? <Button onClick={() => setShowDialog(true)}><UserPlus data-icon="inline-start" /> New Patient</Button> : undefined}
        />

        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <SearchInput containerClassName="flex-1" placeholder="Search by name, ID, or phone..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <FilterTabs
            options={PATIENT_FILTER_OPTIONS}
            value={activeTab}
            onChange={(v) => setActiveFilter(v === 'all' ? undefined : v === 'active')}
          />
        </div>

        {loading && patients.length === 0 && <CardListSkeleton count={3} />}
        {error && <ErrorAlert error={error} />}
        {actionError && <ErrorAlert message={actionError} />}

        <div className="space-y-2">
          {patients.map((p) => (
            <PatientCard
              key={p.id}
              patient={p}
              onEdit={() => setEditing(p)}
              onToggle={() => p.isActive ? setDeactivateTarget(p) : handleReactivate(p.id)}
              canUpdate={canUpdate}
              canToggle={p.isActive ? canDeactivate : canReactivate}
              canReadRecord={canReadRecord}
              canReadPlans={canReadPlans}
              canReadLab={canReadLab}
              pending={reactivatingId === p.id}
            />
          ))}
          {!loading && patients.length === 0 && <EmptyState message="No patients found" />}
        </div>

        {patients.length < total && (
          <div className="text-center mt-4">
            <Button variant="outline" onClick={loadMore}>Load More Patients</Button>
          </div>
        )}
      </div>

      {canCreate && <PatientDialog open={showDialog} onClose={() => setShowDialog(false)} onSave={handleSave} />}
      {canUpdate && <PatientDialog key={editing?.id || 'create'} open={!!editing} patient={editing} onClose={() => setEditing(undefined)} onSave={handleSave} />}
      <ConfirmDialog
        open={!!deactivateTarget}
        title="Deactivate Patient"
        description={`Are you sure you want to deactivate ${deactivateTarget?.firstName || ''} ${deactivateTarget?.lastName || ''}?`}
        confirmLabel="Deactivate"
        errorMessage="No se pudo desactivar el paciente."
        variant="destructive"
        onClose={() => setDeactivateTarget(null)}
        onConfirm={() => deactivateTarget ? deactivate(deactivateTarget.id) : undefined}
      />
    </div>
  );
}
