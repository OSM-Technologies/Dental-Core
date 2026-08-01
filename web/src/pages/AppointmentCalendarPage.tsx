import { useMemo, useState } from 'react';
import { useAppointmentProfessionals, useAppointments } from '@/hooks/useAppointments';
import type {
  Appointment,
  AppointmentInput,
  AppointmentProfessional,
  AppointmentUpdateInput,
} from '@/hooks/useAppointments';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormDescription, FormField, FormMessage } from '@/components/ui/form-field';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { NativeSelect } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { CalendarCheck2, Clock } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { DatePicker } from '@/components/shared/DatePicker';
import { ActionDialog } from '@/components/shared/ActionDialog';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PatientCombobox } from '@/components/shared/PatientCombobox';
import { ErrorAlert } from '@/components/shared/ErrorAlert';
import { hasPermission } from '@/lib/auth';

type ViewMode = 'day' | 'week';

const DURATION_OPTIONS = [15, 30, 45, 60, 90, 120];
const SEARCH_THRESHOLD = 8;
const DEFAULT_HOUR = '09';
const DEFAULT_MINUTE = '00';

const STATUS_VARIANTS: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  SCHEDULED: "outline",
  CONFIRMED: "secondary",
  COMPLETED: "default",
  CANCELLED: "destructive",
  NO_SHOW: "destructive",
};

function getStatusLabel(status: string): string {
  return status === 'NO_SHOW' ? 'No Show' : status.charAt(0) + status.slice(1).toLowerCase();
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function addDays(d: Date, n: number): Date { const r = new Date(d); r.setDate(r.getDate() + n); return r; }

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function isValidDate(date: Date | null): date is Date {
  return !!date && !Number.isNaN(date.getTime());
}

function startOfDay(date: Date): Date {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function parseDateTime(value?: string | null): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return isValidDate(parsed) ? parsed : null;
}

function createLocalDateTime(date: Date, hour: string, minute: string): Date {
  const next = new Date(date);
  next.setHours(Number(hour), Number(minute), 0, 0);
  return next;
}

function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

function toDateValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseDateValue(value: string): Date {
  return new Date(`${value}T00:00:00`);
}

function formatProfessional(professional: AppointmentProfessional): string {
  return [professional.name, professional.specialty].filter(Boolean).join(' · ');
}

function matchesSearch(value: string, search: string): boolean {
  return value.toLowerCase().includes(search.trim().toLowerCase());
}

interface AppointmentActionAccess {
  update: boolean;
  reschedule: boolean;
  confirm: boolean;
  complete: boolean;
  cancel: boolean;
  noShow: boolean;
}

function AppointmentCard({
  a,
  onAction,
  access,
  pending,
}: {
  a: Appointment;
  onAction: (action: string, id: string) => void;
  access: AppointmentActionAccess;
  pending: boolean;
}) {
  return (
    <Card size="sm">
      <CardContent className="p-3">
        <div className="flex items-center justify-between mb-1">
          <span className="text-sm font-semibold flex items-center gap-1">
            <Clock className="size-3 text-muted-foreground" />
            {formatTime(a.startAt)}
          </span>
          <Badge variant={STATUS_VARIANTS[a.status] || 'outline'}>{getStatusLabel(a.status)}</Badge>
        </div>
        <div className="text-sm font-medium">{a.patientName}</div>
        <div className="text-xs text-muted-foreground">{a.staffName}{a.treatmentName ? ` \u00b7 ${a.treatmentName}` : ''}</div>
        {a.reason && <div className="text-xs text-muted-foreground mt-1">{a.reason}</div>}
        <div className="flex gap-1 mt-2 flex-wrap">
          {a.status === 'SCHEDULED' && (
            <>{access.confirm && <Button size="xs" variant="secondary" onClick={() => onAction('confirm', a.id)} disabled={pending}>Confirm</Button>}
            {access.cancel && <Button size="xs" variant="ghost" className="text-destructive hover:bg-destructive/10" onClick={() => onAction('cancel', a.id)} disabled={pending}>Cancel</Button>}</>
          )}
          {a.status === 'CONFIRMED' && (
            <>{access.complete && <Button size="xs" variant="default" onClick={() => onAction('complete', a.id)} disabled={pending}>Complete</Button>}
            {access.noShow && <Button size="xs" variant="ghost" className="text-destructive hover:bg-destructive/10" onClick={() => onAction('noshow', a.id)} disabled={pending}>No Show</Button>}</>
          )}
          {(access.update || access.reschedule) && (a.status === 'SCHEDULED' || a.status === 'CONFIRMED') && (
            <Button size="xs" variant="ghost" onClick={() => onAction('edit', a.id)} disabled={pending}>Edit</Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function AppointmentForm({ open, onClose, onSave, staffId, appointment, staff, canUpdateDetails, canReschedule }: {
  open: boolean; onClose: () => void; onSave: (d: AppointmentInput, id?: string) => Promise<unknown> | unknown;
  staffId?: string; appointment?: Appointment; staff: AppointmentProfessional[];
  canUpdateDetails: boolean;
  canReschedule: boolean;
}) {
  const initialStart = parseDateTime(appointment?.startAt);
  const initialDuration = appointment?.durationMinutes || 30;
  const initialHour = initialStart ? pad(initialStart.getHours()) : DEFAULT_HOUR;
  const initialMinute = initialStart ? pad(initialStart.getMinutes()) : DEFAULT_MINUTE;
  const initialDateOnly = initialStart ? startOfDay(initialStart) : null;
  const initialEnd = initialStart
    ? addMinutes(createLocalDateTime(initialDateOnly || initialStart, initialHour, initialMinute), initialDuration)
    : null;

  const [form, setForm] = useState<AppointmentInput>(() => ({
    patientId: appointment?.patientId || '',
    staffId: appointment?.staffId || staffId || '',
    treatmentId: appointment?.treatmentId || '',
    startAt: initialStart ? initialStart.toISOString() : '',
    endAt: appointment?.endAt || initialEnd?.toISOString() || '',
    durationMinutes: initialDuration,
    reason: appointment?.reason || '',
    notes: appointment?.notes || '',
  }));
  const [selectedStartDate, setSelectedStartDate] = useState<Date | null>(initialDateOnly);
  const [startHour, setStartHour] = useState(initialHour);
  const [startMinute, setStartMinute] = useState(initialMinute);
  const [staffSearch, setStaffSearch] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);
  const isEdit = !!appointment;
  const scheduleDisabled = saving || (isEdit && !canReschedule);
  const detailsDisabled = saving || (isEdit && !canUpdateDetails);

  const visibleStaff = useMemo(() => {
    if (!staffSearch.trim()) return staff;
    return staff.filter((member) =>
      matchesSearch(
        `${member.name} ${member.specialty || ''}`,
        staffSearch,
      ),
    );
  }, [staff, staffSearch]);

  const updateStart = (date: Date | null, hour = startHour, minute = startMinute, duration = form.durationMinutes) => {
    setSelectedStartDate(date);
    setStartHour(hour);
    setStartMinute(minute);

    if (!date) {
      setForm((previous) => ({ ...previous, startAt: '', endAt: '', durationMinutes: duration }));
      return;
    }

    const start = createLocalDateTime(date, hour, minute);
    const end = addMinutes(start, duration);
    setForm((previous) => ({
      ...previous,
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      durationMinutes: duration,
    }));
  };

  const set = (field: keyof AppointmentInput, value: string | number) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    const start = parseDateTime(form.startAt);
    const end = parseDateTime(form.endAt);

    if (!form.patientId) e.patientId = 'Patient is required';
    if (!form.staffId) e.staffId = 'Professional is required';
    if (!start) e.startAt = 'Start date and time is required';
    if (!end) e.endAt = 'End time could not be calculated';
    if (start && end && end <= start) e.endAt = 'End time must be after start';
    const scheduleChanged = !isEdit
      || !initialStart
      || !start
      || start.getTime() !== initialStart.getTime()
      || form.durationMinutes !== initialDuration;
    if (scheduleChanged && start && start.getTime() < Date.now() - 60_000) e.startAt = 'Start date cannot be in the past';
    if (form.durationMinutes <= 0) e.durationMinutes = 'Must be positive';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleDuration = (d: number) => {
    updateStart(selectedStartDate, startHour, startMinute, d);
  };

  const handleClose = () => {
    if (!saving) onClose();
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    const payload: AppointmentInput = {
      patientId: form.patientId,
      staffId: form.staffId,
      startAt: form.startAt,
      endAt: form.endAt,
      durationMinutes: form.durationMinutes,
      ...(form.treatmentId ? { treatmentId: form.treatmentId } : {}),
      ...(form.reason?.trim() ? { reason: form.reason.trim() } : {}),
      ...(form.notes?.trim() ? { notes: form.notes.trim() } : {}),
    };
    setSaving(true);
    setSubmitError('');
    try {
      await onSave(payload, appointment?.id);
      onClose();
    } catch {
      setSubmitError('No se pudo guardar la cita.');
    } finally {
      setSaving(false);
    }
  };

  const endDate = parseDateTime(form.endAt);
  const endLabel = endDate ? formatTime(endDate.toISOString()) : 'Select start and duration';
  const startErrorId = errors.startAt ? 'appointment-start-error' : undefined;
  const patientErrorId = errors.patientId ? 'appointment-patient-error' : undefined;
  const staffErrorId = errors.staffId ? 'appointment-staff-error' : undefined;

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) handleClose(); }}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto" aria-busy={saving}>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Appointment' : 'New Appointment'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <FormField data-invalid={!!errors.patientId}>
            <Label htmlFor="appointment-patient">Patient *</Label>
            <PatientCombobox
              id="appointment-patient"
              value={form.patientId}
              selectedLabel={appointment?.patientName}
              onValueChange={(patientId) => set('patientId', patientId)}
              disabled={saving || isEdit}
              ariaInvalid={!!errors.patientId}
              ariaDescribedby={patientErrorId}
            />
            {errors.patientId && <FormMessage id={patientErrorId}>{errors.patientId}</FormMessage>}
          </FormField>

          <FormField data-invalid={!!errors.staffId}>
            <Label htmlFor="appointment-staff">Professional *</Label>
            {!isEdit && staff.length > SEARCH_THRESHOLD && (
              <Input
                id="appointment-staff-search"
                value={staffSearch}
                onChange={(event) => setStaffSearch(event.target.value)}
                placeholder="Search by name, email, role or specialty"
                aria-label="Search professionals"
              />
            )}
            <NativeSelect
              id="appointment-staff"
              value={form.staffId}
              onChange={(event) => set('staffId', event.target.value)}
              disabled={saving || isEdit}
              aria-invalid={!!errors.staffId}
              aria-describedby={staffErrorId}
            >
              <option value="">Select a professional</option>
              {visibleStaff.map((member) => (
                <option key={member.id} value={member.id}>{formatProfessional(member)}</option>
              ))}
            </NativeSelect>
            {errors.staffId && <FormMessage id={staffErrorId}>{errors.staffId}</FormMessage>}
          </FormField>

          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(10rem,0.8fr)]">
            <FormField data-invalid={!!errors.startAt}>
              <Label htmlFor="appointment-start-date">Start date *</Label>
              <DatePicker
                value={selectedStartDate}
                onChange={(date) => updateStart(date)}
                placeholder="Choose start date"
                disablePast
                id="appointment-start-date"
                ariaLabel="Choose start date"
                ariaInvalid={!!errors.startAt}
                ariaDescribedby={startErrorId}
                disabled={scheduleDisabled}
              />
              {errors.startAt && <FormMessage id={startErrorId}>{errors.startAt}</FormMessage>}
            </FormField>

            <FormField>
              <p id="appointment-start-time-label" className="text-sm font-medium">Start time *</p>
              <div className="grid grid-cols-2 gap-2" role="group" aria-labelledby="appointment-start-time-label">
                <div className="space-y-1">
                  <Label htmlFor="appointment-hour" className="text-xs text-muted-foreground">Hour</Label>
                  <NativeSelect
                    id="appointment-hour"
                    value={startHour}
                    onChange={(event) => updateStart(selectedStartDate, event.target.value, startMinute)}
                    disabled={scheduleDisabled}
                  >
                    {Array.from({ length: 24 }, (_, hour) => pad(hour)).map((hour) => (
                      <option key={hour} value={hour}>{hour}</option>
                    ))}
                  </NativeSelect>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="appointment-minute" className="text-xs text-muted-foreground">Minutes</Label>
                  <NativeSelect
                    id="appointment-minute"
                    value={startMinute}
                    onChange={(event) => updateStart(selectedStartDate, startHour, event.target.value)}
                    disabled={scheduleDisabled}
                  >
                    {['00', '15', '30', '45'].map((minute) => (
                      <option key={minute} value={minute}>{minute}</option>
                    ))}
                  </NativeSelect>
                </div>
              </div>
            </FormField>
          </div>

          <FormField data-invalid={!!errors.durationMinutes}>
            <p id="appointment-duration-label" className="text-sm font-medium">Duration</p>
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-labelledby="appointment-duration-label"
              aria-invalid={!!errors.durationMinutes}
              aria-describedby={`appointment-duration-description${errors.durationMinutes ? ' appointment-duration-error' : ''}`}
            >
              {DURATION_OPTIONS.map(d => (
                  <Button
                    key={d}
                    type="button"
                    size="xs"
                    variant={form.durationMinutes === d ? 'secondary' : 'ghost'}
                    aria-pressed={form.durationMinutes === d}
                    className={form.durationMinutes === d ? 'ring-1 ring-secondary/30' : undefined}
                    onClick={() => handleDuration(d)}
                    disabled={scheduleDisabled}
                  >
                    {d}
                  </Button>
              ))}
            </div>
            <FormDescription id="appointment-duration-description">Quick options in minutes.</FormDescription>
            {errors.durationMinutes && <FormMessage id="appointment-duration-error">{errors.durationMinutes}</FormMessage>}
          </FormField>

          <FormField data-invalid={!!errors.endAt}>
            <p id="appointment-end-label" className="text-sm font-medium">End</p>
            <div
              className="rounded-3xl border border-border/70 bg-muted/40 px-3 py-2 text-sm"
              role="status"
              aria-labelledby="appointment-end-label"
              aria-invalid={!!errors.endAt}
              aria-describedby={errors.endAt ? 'appointment-end-error' : undefined}
              aria-live="polite"
            >
              <span className="text-muted-foreground">
                Ends at <strong className="font-medium text-foreground">{endLabel}</strong>
              </span>
            </div>
            {errors.endAt && <FormMessage id="appointment-end-error">{errors.endAt}</FormMessage>}
          </FormField>

          <FormField>
            <Label htmlFor="appointment-reason">Reason</Label>
            <Input id="appointment-reason" value={form.reason} onChange={e => set('reason', e.target.value)} placeholder="Reason for the visit" disabled={detailsDisabled} />
          </FormField>

          <FormField>
            <Label htmlFor="appointment-notes">Notes</Label>
            <Input id="appointment-notes" value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Internal notes" disabled={detailsDisabled} />
          </FormField>
        </div>
        {submitError && <FormMessage role="alert">{submitError}</FormMessage>}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={handleClose} disabled={saving}>Cancel</Button>
          <Button type="button" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Appointment'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function AppointmentCalendarPage() {
  const [view, setView] = useState<ViewMode>('day');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [staffFilter, setStaffFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editAppointment, setEditAppointment] = useState<Appointment | undefined>(undefined);
  const [cancelTarget, setCancelTarget] = useState<string | null>(null);
  const [noShowTarget, setNoShowTarget] = useState<string | null>(null);
  const [runningActionId, setRunningActionId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  const fromDate = view === 'day' ? selectedDate : new Date(addDays(new Date(selectedDate + 'T00:00:00'), -new Date(selectedDate + 'T00:00:00').getDay())).toISOString().slice(0, 10);
  const toDateObj = view === 'day' ? new Date(selectedDate + 'T23:59:59') : addDays(new Date(fromDate + 'T00:00:00'), 6);
  const toDate = toDateObj.toISOString().slice(0, 10);

  const filter = { fromDate, toDate: toDate + 'T23:59:59Z', ...(staffFilter ? { staffId: staffFilter } : {}) };
  const { appointments, loading, error, create, update, reschedule, confirm, complete, cancel, noShow } = useAppointments(filter);
  const { professionals: staff } = useAppointmentProfessionals();
  const canCreate = hasPermission('appointment.create');
  const actionAccess: AppointmentActionAccess = {
    update: hasPermission('appointment.update'),
    reschedule: hasPermission('appointment.reschedule'),
    confirm: hasPermission('appointment.confirm'),
    complete: hasPermission('appointment.complete'),
    cancel: hasPermission('appointment.cancel'),
    noShow: hasPermission('appointment.no_show'),
  };

  const grouped = useMemo(() => {
    const map: Record<string, Appointment[]> = {};
    for (const a of appointments) {
      const day = a.startAt.slice(0, 10);
      if (!map[day]) map[day] = [];
      map[day].push(a);
    }
    return map;
  }, [appointments]);

  const days = view === 'day' ? [selectedDate] : Array.from({ length: 7 }, (_, i) => addDays(new Date(fromDate + 'T00:00:00'), i).toISOString().slice(0, 10));

  const handleAction = async (action: string, id: string) => {
    switch (action) {
      case 'cancel': setCancelTarget(id); break;
      case 'noshow': setNoShowTarget(id); break;
      case 'edit': {
        const found = appointments.find(a => a.id === id);
        setEditAppointment(found);
        setShowForm(true);
        break;
      }
      case 'confirm':
      case 'complete': {
        if (runningActionId) return;
        setRunningActionId(id);
        setActionError('');
        try {
          if (action === 'confirm') await confirm(id);
          else await complete(id);
        } catch {
          setActionError(
            action === 'confirm'
              ? 'No se pudo confirmar la cita.'
              : 'No se pudo completar la cita.',
          );
        } finally {
          setRunningActionId(null);
        }
        break;
      }
    }
  };

  const handleCancelConfirm = (reason: string) => {
    if (!cancelTarget) return;
    return cancel(cancelTarget, reason || undefined);
  };

  const handleNoShowConfirm = () => {
    if (!noShowTarget) return;
    return noShow(noShowTarget);
  };

  const saveAppointment = async (data: AppointmentInput, id?: string) => {
    if (!id) {
      await create(data);
      return;
    }

    const original = editAppointment;
    if (!original || original.id !== id) {
      throw new Error('Appointment being edited is no longer available');
    }

    const scheduleChanged =
      new Date(data.startAt).getTime() !== new Date(original.startAt).getTime()
      || new Date(data.endAt).getTime() !== new Date(original.endAt).getTime()
      || data.durationMinutes !== original.durationMinutes;

    if (scheduleChanged && actionAccess.reschedule) {
      await reschedule(id, {
        startAt: data.startAt,
        endAt: data.endAt,
        durationMinutes: data.durationMinutes,
      });
    }

    const updateInput: AppointmentUpdateInput = {
      treatmentId: data.treatmentId || null,
      reason: data.reason?.trim() || null,
      notes: data.notes?.trim() || null,
    };
    const detailsChanged =
      updateInput.treatmentId !== (original.treatmentId || null)
      || updateInput.reason !== (original.reason?.trim() || null)
      || updateInput.notes !== (original.notes?.trim() || null);

    if (detailsChanged && actionAccess.update) {
      await update(id, updateInput);
    }
  };

  if (loading && appointments.length === 0) {
    return (
      <div className="min-h-svh bg-background">
        <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-4">
          <div className="flex justify-between"><Skeleton className="h-8 w-32" /><Skeleton className="h-9 w-40" /></div>
          <div className="flex gap-4"><Skeleton className="h-9 w-48" /><Skeleton className="h-9 w-40" /><Skeleton className="h-9 w-48" /></div>
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
          </div>
        </div>
      </div>
    );
  }

  if (error) return <div className="min-h-svh flex items-center justify-center bg-background text-destructive">{error}</div>;

  return (
    <div className="min-h-svh bg-background">
      <div className="max-w-4xl mx-auto p-4 md:p-6">
        <PageHeader
          title="Schedule"
          count={`${appointments.length} appointments`}
          action={canCreate ? <Button onClick={() => { setEditAppointment(undefined); setShowForm(true); }}><CalendarCheck2 data-icon="inline-start" /> New Appointment</Button> : undefined}
        />

        <div className="flex items-center gap-4 mb-4 flex-wrap">
          <Tabs value={view} onValueChange={(v) => setView(v as ViewMode)}>
            <TabsList>
              <TabsTrigger value="day">Day</TabsTrigger>
              <TabsTrigger value="week">Week</TabsTrigger>
            </TabsList>
          </Tabs>
          <DatePicker
            className="sm:w-44"
            value={parseDateValue(selectedDate)}
            onChange={(date) => setSelectedDate(toDateValue(date))}
            ariaLabel="Choose schedule date"
          />
          <NativeSelect
            className="w-full sm:w-56"
            value={staffFilter}
            onChange={(event) => setStaffFilter(event.target.value)}
            aria-label="Filter schedule by clinician"
          >
            <option value="">All professionals</option>
            {staff.map((member) => (
              <option key={member.id} value={member.id}>{formatProfessional(member)}</option>
            ))}
          </NativeSelect>
        </div>

        <div className={view === 'week' ? 'grid grid-cols-7 gap-2' : 'space-y-2'}>
          {actionError && <ErrorAlert message={actionError} className={view === 'week' ? 'col-span-full' : undefined} />}
          {days.map(day => (
            <div key={day} className={view === 'week' ? '' : 'mb-4'}>
              <div className="text-sm font-semibold text-foreground mb-2">
                {view === 'week' ? <><span className="block text-xs text-muted-foreground">{new Date(day + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' })}</span><span>{new Date(day + 'T00:00:00').getDate()}</span></> : formatDate(day + 'T00:00:00')}
              </div>
              {(grouped[day] || []).map(a => <AppointmentCard key={a.id} a={a} onAction={handleAction} access={actionAccess} pending={runningActionId === a.id} />)}
              {(!grouped[day] || grouped[day].length === 0) && (
                <div className="text-xs text-muted-foreground py-2 text-center">No appointments</div>
              )}
            </div>
          ))}
        </div>
      </div>
      <AppointmentForm
        key={editAppointment?.id || 'new'}
        open={showForm}
        onClose={() => { setShowForm(false); setEditAppointment(undefined); }}
        onSave={saveAppointment}
        staffId={staffFilter}
        appointment={editAppointment}
        staff={staff}
        canUpdateDetails={!editAppointment || actionAccess.update}
        canReschedule={!editAppointment || actionAccess.reschedule}
      />
      <ActionDialog
        open={!!cancelTarget}
        title="Cancel Appointment"
        label="Cancellation reason (optional)"
        placeholder="Enter reason..."
        required={false}
        confirmLabel="Cancel Appointment"
        errorMessage="No se pudo cancelar la cita."
        variant="destructive"
        onClose={() => setCancelTarget(null)}
        onSubmit={handleCancelConfirm}
      />
      <ConfirmDialog
        open={!!noShowTarget}
        title="Mark as No Show"
        description="This will mark the appointment as missed."
        confirmLabel="Mark No Show"
        errorMessage="No se pudo marcar la cita como no asistida."
        variant="destructive"
        onClose={() => setNoShowTarget(null)}
        onConfirm={handleNoShowConfirm}
      />
    </div>
  );
}
