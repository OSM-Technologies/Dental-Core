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

const PHONE_FORMAT_MESSAGE = 'Ingresa entre 7 y 15 dígitos. El código de país es opcional.';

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
                {patient.isActive ? 'Activo' : 'Inactivo'}
              </Badge>
              <span className="break-all text-xs text-muted-foreground">{patient.phone}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-1 sm:ml-auto sm:shrink-0 sm:justify-end">
          <Link to={`/patients/${patient.id}`} className={buttonVariants({ variant: 'secondary', size: 'xs' })}>Perfil</Link>
          {canReadRecord && <Link to={`/patients/${patient.id}/records`} className={buttonVariants({ variant: 'secondary', className: 'text-xs h-7 px-2' })}>Expediente</Link>}
          {canReadPlans && <Link to={`/patients/${patient.id}/treatment-plans`} className={buttonVariants({ variant: 'secondary', className: 'text-xs h-7 px-2' })}>Planes</Link>}
          {canReadLab && <Link to={`/lab?patientId=${patient.id}`} className={buttonVariants({ variant: 'secondary', size: 'xs' })}>Lab</Link>}
          {canUpdate && <Button variant="secondary" size="xs" onClick={onEdit} disabled={pending}>Editar</Button>}
          {canToggle && (
            <Button variant="outline" size="xs" className="border-red-200 text-red-500 hover:bg-red-50" onClick={onToggle} disabled={pending}>
              {pending ? 'Procesando...' : patient.isActive ? 'Desactivar' : 'Reactivar'}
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
    if (!form.firstName.trim()) e.firstName = 'Campo obligatorio';
    if (!form.lastName.trim()) e.lastName = 'Campo obligatorio';
    if (!form.phone.trim()) e.phone = 'Campo obligatorio';
    else if (!isValidPhone(form.phone)) e.phone = PHONE_FORMAT_MESSAGE;
    if (!form.dateOfBirth) e.dateOfBirth = 'Campo obligatorio';
    if (form.dateOfBirth && isCalendarDateAfter(form.dateOfBirth, toLocalDateInputValue())) e.dateOfBirth = 'La fecha no puede estar en el futuro';
    if (form.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = 'Correo electrónico inválido';
    if (!form.emergencyContactName.trim()) e.emergencyContactName = 'Campo obligatorio';
    if (!form.emergencyContactPhone.trim()) e.emergencyContactPhone = 'Campo obligatorio';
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
    <Dialog
      open={open}
      disablePointerDismissal
      onOpenChange={(nextOpen) => { if (!nextOpen) handleClose(); }}
    >
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" aria-busy={saving}>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Editar paciente' : 'Nuevo paciente'}</DialogTitle>
        </DialogHeader>
        <fieldset disabled={saving} className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            <FormField data-invalid={!!errors.firstName}>
              <Label htmlFor="patient-first-name">Nombre *</Label>
              <Input id="patient-first-name" value={form.firstName} onChange={(e) => set('firstName', e.target.value)} aria-invalid={!!errors.firstName} aria-describedby={errors.firstName ? 'patient-first-name-error' : undefined} />
              {errors.firstName && <FormMessage id="patient-first-name-error">{errors.firstName}</FormMessage>}
            </FormField>
            <FormField data-invalid={!!errors.lastName}>
              <Label htmlFor="patient-last-name">Apellidos *</Label>
              <Input id="patient-last-name" value={form.lastName} onChange={(e) => set('lastName', e.target.value)} aria-invalid={!!errors.lastName} aria-describedby={errors.lastName ? 'patient-last-name-error' : undefined} />
              {errors.lastName && <FormMessage id="patient-last-name-error">{errors.lastName}</FormMessage>}
            </FormField>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <FormField data-invalid={!!errors.email}>
              <Label htmlFor="patient-email">Correo electrónico</Label>
              <Input id="patient-email" value={form.email} onChange={(e) => set('email', e.target.value)} type="email" placeholder="paciente@ejemplo.com" aria-invalid={!!errors.email} aria-describedby={errors.email ? 'patient-email-error' : undefined} />
              {errors.email && <FormMessage id="patient-email-error">{errors.email}</FormMessage>}
            </FormField>
            <FormField data-invalid={!!errors.phone}>
              <Label htmlFor="patient-phone">Teléfono *</Label>
              <Input id="patient-phone" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="5551234567" aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'patient-phone-error' : undefined} />
              {errors.phone && <FormMessage id="patient-phone-error">{errors.phone}</FormMessage>}
            </FormField>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <FormField data-invalid={!!errors.dateOfBirth}>
              <Label htmlFor="patient-date-of-birth">Fecha de nacimiento *</Label>
              <DatePicker id="patient-date-of-birth" value={form.dateOfBirth ? new Date(form.dateOfBirth + 'T00:00:00') : null} onChange={(date) => set('dateOfBirth', `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`)} placeholder="Seleccionar fecha de nacimiento" locale="es-MX" disableFuture ariaInvalid={!!errors.dateOfBirth} ariaDescribedby={errors.dateOfBirth ? 'patient-date-of-birth-error' : undefined} />
              {errors.dateOfBirth && <FormMessage id="patient-date-of-birth-error">{errors.dateOfBirth}</FormMessage>}
            </FormField>
            <FormField>
              <Label htmlFor="patient-gender">Género</Label>
              <Select value={form.gender ?? ''} onValueChange={(v) => set('gender', v ?? '')}>
                <SelectTrigger id="patient-gender"><SelectValue placeholder="Seleccionar género" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Male">Masculino</SelectItem>
                  <SelectItem value="Female">Femenino</SelectItem>
                  <SelectItem value="Other">Otro</SelectItem>
                  <SelectItem value="Prefer not to say">Prefiero no decir</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
          </div>
          <FormField><Label htmlFor="patient-address">Dirección</Label><Input id="patient-address" value={form.address} onChange={(e) => set('address', e.target.value)} /></FormField>
          <hr className="border-border" />
          <p className="text-sm font-semibold text-foreground">Contacto de emergencia</p>
          <FormField data-invalid={!!errors.emergencyContactName}>
            <Label htmlFor="patient-emergency-name">Nombre *</Label>
            <Input id="patient-emergency-name" value={form.emergencyContactName} onChange={(e) => set('emergencyContactName', e.target.value)} aria-invalid={!!errors.emergencyContactName} aria-describedby={errors.emergencyContactName ? 'patient-emergency-name-error' : undefined} />
            {errors.emergencyContactName && <FormMessage id="patient-emergency-name-error">{errors.emergencyContactName}</FormMessage>}
          </FormField>
          <div className="grid gap-3 md:grid-cols-2">
            <FormField data-invalid={!!errors.emergencyContactPhone}>
              <Label htmlFor="patient-emergency-phone">Teléfono *</Label>
              <Input id="patient-emergency-phone" value={form.emergencyContactPhone} onChange={(e) => set('emergencyContactPhone', e.target.value)} placeholder="5598765432" aria-invalid={!!errors.emergencyContactPhone} aria-describedby={errors.emergencyContactPhone ? 'patient-emergency-phone-error' : undefined} />
              {errors.emergencyContactPhone && <FormMessage id="patient-emergency-phone-error">{errors.emergencyContactPhone}</FormMessage>}
            </FormField>
            <FormField><Label htmlFor="patient-emergency-relationship">Parentesco</Label><Input id="patient-emergency-relationship" value={form.emergencyContactRelationship} onChange={(e) => set('emergencyContactRelationship', e.target.value)} /></FormField>
          </div>
          {submitError && <FormMessage role="alert">{submitError}</FormMessage>}
        </fieldset>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={handleClose} disabled={saving}>Cancelar</Button>
          <Button type="button" onClick={handleSave} disabled={saving}>
            {saving ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Agregar paciente'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const PATIENT_FILTER_OPTIONS = [
  { value: 'all', label: 'Todos' },
  { value: 'active', label: 'Activos' },
  { value: 'inactive', label: 'Inactivos' },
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
          title="Directorio de pacientes"
          count={`${total} pacientes`}
          action={canCreate ? <Button onClick={() => setShowDialog(true)}><UserPlus data-icon="inline-start" /> Nuevo paciente</Button> : undefined}
        />

        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <SearchInput containerClassName="flex-1" placeholder="Buscar por nombre, ID o teléfono..." value={search} onChange={(e) => setSearch(e.target.value)} />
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
          {!loading && patients.length === 0 && <EmptyState message="No se encontraron pacientes" />}
        </div>

        {patients.length < total && (
          <div className="text-center mt-4">
            <Button variant="outline" onClick={loadMore}>Cargar más pacientes</Button>
          </div>
        )}
      </div>

      {canCreate && <PatientDialog open={showDialog} onClose={() => setShowDialog(false)} onSave={handleSave} />}
      {canUpdate && <PatientDialog key={editing?.id || 'create'} open={!!editing} patient={editing} onClose={() => setEditing(undefined)} onSave={handleSave} />}
      <ConfirmDialog
        open={!!deactivateTarget}
        title="Desactivar paciente"
        description={`¿Deseas desactivar a ${deactivateTarget?.firstName || ''} ${deactivateTarget?.lastName || ''}?`}
        confirmLabel="Desactivar"
        errorMessage="No se pudo desactivar el paciente."
        variant="destructive"
        onClose={() => setDeactivateTarget(null)}
        onConfirm={() => deactivateTarget ? deactivate(deactivateTarget.id) : undefined}
      />
    </div>
  );
}
