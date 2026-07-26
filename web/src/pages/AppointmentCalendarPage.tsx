import { useMemo, useState } from 'react';
import { useQuery } from '@apollo/client/react';
import { useAppointments } from '@/hooks/useAppointments';
import type { Appointment, AppointmentInput } from '@/hooks/useAppointments';
import { usePatients } from '@/hooks/usePatients';
import type { Patient } from '@/hooks/usePatients';
import { STAFF_QUERY } from '@/hooks/useStaff';
import { Button } from '@/components/ui/button';
import { buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormDescription, FormField, FormMessage } from '@/components/ui/form-field';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { NativeSelect } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { CalendarCheck2, CalendarIcon, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

type ViewMode = 'day' | 'week';

type StaffMember = {
  id: string;
  userName: string;
  userEmail?: string | null;
  role?: string | null;
  specialty?: string | null;
  status?: string | null;
  isActive?: boolean | null;
};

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

function formatSelectedDate(date?: Date | null): string {
  if (!date) return 'Choose date';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatProfessional(staff: StaffMember): string {
  return [staff.userName, staff.specialty].filter(Boolean).join(' · ');
}

function formatPatient(patient: Patient): string {
  const name = `${patient.firstName} ${patient.lastName}`.trim();
  const contact = [patient.email, patient.phone].filter(Boolean).join(' · ');
  return contact ? `${name} · ${contact}` : name;
}

function matchesSearch(value: string, search: string): boolean {
  return value.toLowerCase().includes(search.trim().toLowerCase());
}

function AppointmentCard({ a, onAction }: { a: Appointment; onAction: (action: string, id: string) => void }) {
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
            <><Button size="xs" variant="secondary" onClick={() => onAction('confirm', a.id)}>Confirm</Button>
            <Button size="xs" variant="ghost" className="text-destructive hover:bg-destructive/10" onClick={() => onAction('cancel', a.id)}>Cancel</Button></>
          )}
          {a.status === 'CONFIRMED' && (
            <><Button size="xs" variant="default" onClick={() => onAction('complete', a.id)}>Complete</Button>
            <Button size="xs" variant="ghost" className="text-destructive hover:bg-destructive/10" onClick={() => onAction('noshow', a.id)}>No Show</Button></>
          )}
          {(a.status === 'SCHEDULED' || a.status === 'CONFIRMED') && (
            <Button size="xs" variant="ghost" onClick={() => onAction('edit', a.id)}>Edit</Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function CancelDialog({ open, onClose, onConfirm }: { open: boolean; onClose: () => void; onConfirm: (reason: string) => void }) {
  const [reason, setReason] = useState('');

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel Appointment</DialogTitle>
        </DialogHeader>
        <FormField>
          <Label>Cancellation reason (optional)</Label>
          <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Enter reason..." />
        </FormField>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Back</Button>
          <Button variant="destructive" onClick={() => { onConfirm(reason); onClose(); }}>Cancel Appointment</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AppointmentForm({ open, onClose, onSave, staffId, appointment, patients, staff }: {
  open: boolean; onClose: () => void; onSave: (d: AppointmentInput, id?: string) => void;
  staffId?: string; appointment?: Appointment; patients: Patient[]; staff: StaffMember[];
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
  const [patientSearch, setPatientSearch] = useState('');
  const [staffSearch, setStaffSearch] = useState('');
  const [dateOpen, setDateOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const isEdit = !!appointment;

  const activePatients = useMemo(() => patients.filter((patient) => patient.isActive !== false), [patients]);
  const activeStaff = useMemo(
    () => staff.filter((member) => member.isActive !== false && member.status !== 'INACTIVE'),
    [staff],
  );

  const visiblePatients = useMemo(() => {
    if (!patientSearch.trim()) return activePatients;
    return activePatients.filter((patient) =>
      matchesSearch(
        `${patient.firstName} ${patient.lastName} ${patient.email || ''} ${patient.phone || ''}`,
        patientSearch,
      ),
    );
  }, [activePatients, patientSearch]);

  const visibleStaff = useMemo(() => {
    if (!staffSearch.trim()) return activeStaff;
    return activeStaff.filter((member) =>
      matchesSearch(
        `${member.userName} ${member.userEmail || ''} ${member.role || ''} ${member.specialty || ''}`,
        staffSearch,
      ),
    );
  }, [activeStaff, staffSearch]);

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
    if (!isEdit && start && start.getTime() < Date.now() - 60_000) e.startAt = 'Start date cannot be in the past';
    if (form.durationMinutes <= 0) e.durationMinutes = 'Must be positive';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleDuration = (d: number) => {
    updateStart(selectedStartDate, startHour, startMinute, d);
  };

  const handleSubmit = () => {
    if (!validate()) return;
    onSave(form, appointment?.id);
    onClose();
  };

  const endDate = parseDateTime(form.endAt);
  const endLabel = endDate ? formatTime(endDate.toISOString()) : 'Select start and duration';
  const startErrorId = errors.startAt ? 'appointment-start-error' : undefined;
  const patientErrorId = errors.patientId ? 'appointment-patient-error' : undefined;
  const staffErrorId = errors.staffId ? 'appointment-staff-error' : undefined;

  const dateTriggerClassName = cn(
    buttonVariants({ variant: 'outline' }),
    'w-full justify-start overflow-hidden text-left font-normal',
    !selectedStartDate && 'text-muted-foreground',
    errors.startAt && 'border-destructive ring-2 ring-destructive/20',
  );

  const handleDateSelect = (date: Date) => {
    updateStart(date);
    setDateOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Appointment' : 'New Appointment'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <FormField>
            <Label htmlFor="appointment-patient">Patient *</Label>
            {activePatients.length > SEARCH_THRESHOLD && (
              <Input
                id="appointment-patient-search"
                value={patientSearch}
                onChange={(event) => setPatientSearch(event.target.value)}
                placeholder="Search by name, email or phone"
                aria-label="Search patients"
              />
            )}
            <NativeSelect
              id="appointment-patient"
              value={form.patientId}
              onChange={(event) => set('patientId', event.target.value)}
              aria-invalid={!!errors.patientId}
              aria-describedby={patientErrorId}
            >
              <option value="">Select a patient</option>
              {visiblePatients.map((patient) => (
                <option key={patient.id} value={patient.id}>{formatPatient(patient)}</option>
              ))}
            </NativeSelect>
            {errors.patientId && <FormMessage id={patientErrorId}>{errors.patientId}</FormMessage>}
          </FormField>

          <FormField>
            <Label htmlFor="appointment-staff">Professional *</Label>
            {activeStaff.length > SEARCH_THRESHOLD && (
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
            <FormField>
              <Label htmlFor="appointment-start-date">Start date *</Label>
              <Popover open={dateOpen} onOpenChange={(next) => setDateOpen(next)}>
                <PopoverTrigger
                  id="appointment-start-date"
                  type="button"
                  className={dateTriggerClassName}
                  aria-label="Choose start date"
                  aria-invalid={!!errors.startAt}
                  aria-describedby={startErrorId}
                >
                  <CalendarIcon className="size-4 text-muted-foreground" />
                  <span className="truncate">{selectedStartDate ? formatSelectedDate(selectedStartDate) : 'Choose start date'}</span>
                </PopoverTrigger>
                <PopoverContent className="w-[min(20rem,calc(100vw-2rem))]" initialFocus>
                  <Calendar
                    selected={selectedStartDate}
                    onSelect={handleDateSelect}
                    disablePast={!isEdit}
                  />
                </PopoverContent>
              </Popover>
              {errors.startAt && <FormMessage id={startErrorId}>{errors.startAt}</FormMessage>}
            </FormField>

            <FormField>
              <Label>Start time *</Label>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="appointment-hour" className="text-xs text-muted-foreground">Hour</Label>
                  <NativeSelect
                    id="appointment-hour"
                    value={startHour}
                    onChange={(event) => updateStart(selectedStartDate, event.target.value, startMinute)}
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
                  >
                    {['00', '15', '30', '45'].map((minute) => (
                      <option key={minute} value={minute}>{minute}</option>
                    ))}
                  </NativeSelect>
                </div>
              </div>
            </FormField>
          </div>

          <FormField>
            <Label>Duration</Label>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Duration options">
              {DURATION_OPTIONS.map(d => (
                  <Button
                    key={d}
                    type="button"
                    size="xs"
                    variant={form.durationMinutes === d ? 'secondary' : 'ghost'}
                    aria-pressed={form.durationMinutes === d}
                    className={form.durationMinutes === d ? 'ring-1 ring-secondary/30' : undefined}
                    onClick={() => handleDuration(d)}
                  >
                    {d}
                  </Button>
              ))}
            </div>
            <FormDescription>Quick options in minutes.</FormDescription>
            {errors.durationMinutes && <FormMessage>{errors.durationMinutes}</FormMessage>}
          </FormField>

          <FormField>
            <Label>End</Label>
            <div
              className="rounded-3xl border border-border/70 bg-muted/40 px-3 py-2 text-sm"
              aria-live="polite"
            >
              <span className="text-muted-foreground">
                Ends at <strong className="font-medium text-foreground">{endLabel}</strong>
              </span>
            </div>
            {errors.endAt && <FormMessage>{errors.endAt}</FormMessage>}
          </FormField>

          <FormField>
            <Label htmlFor="appointment-reason">Reason</Label>
            <Input id="appointment-reason" value={form.reason} onChange={e => set('reason', e.target.value)} placeholder="Reason for the visit" />
          </FormField>

          <FormField>
            <Label htmlFor="appointment-notes">Notes</Label>
            <Input id="appointment-notes" value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Internal notes" />
          </FormField>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit}>{isEdit ? 'Save Changes' : 'Create Appointment'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ScheduleDatePicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const selected = parseDateValue(value);

  return (
    <Popover open={open} onOpenChange={(next) => setOpen(next)}>
      <PopoverTrigger
        type="button"
        className={cn(
          buttonVariants({ variant: 'outline' }),
          'w-full justify-start text-left font-normal sm:w-44',
        )}
        aria-label="Choose schedule date"
      >
        <CalendarIcon className="size-4 text-muted-foreground" />
        <span className="truncate">{formatSelectedDate(selected)}</span>
      </PopoverTrigger>
      <PopoverContent className="w-[min(20rem,calc(100vw-2rem))]" initialFocus>
        <Calendar
          selected={selected}
          onSelect={(date) => {
            onChange(toDateValue(date));
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

export default function AppointmentCalendarPage() {
  const [view, setView] = useState<ViewMode>('day');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [staffFilter, setStaffFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editAppointment, setEditAppointment] = useState<Appointment | undefined>(undefined);
  const [cancelTarget, setCancelTarget] = useState<string | null>(null);

  const fromDate = view === 'day' ? selectedDate : new Date(addDays(new Date(selectedDate + 'T00:00:00'), -new Date(selectedDate + 'T00:00:00').getDay())).toISOString().slice(0, 10);
  const toDateObj = view === 'day' ? new Date(selectedDate + 'T23:59:59') : addDays(new Date(fromDate + 'T00:00:00'), 6);
  const toDate = toDateObj.toISOString().slice(0, 10);

  const filter = { fromDate, toDate: toDate + 'T23:59:59Z', ...(staffFilter ? { staffId: staffFilter } : {}) };
  const { appointments, loading, error, create, update, confirm, complete, cancel, noShow } = useAppointments(filter);
  const { patients } = usePatients(undefined, true);
  const { data: staffData } = useQuery<{ staff: StaffMember[] }>(STAFF_QUERY, {
    variables: { status: 'ACTIVE', role: undefined, search: undefined },
  });
  const staff = useMemo(
    () => (staffData?.staff || []).filter((member) => member.isActive !== false && member.status !== 'INACTIVE'),
    [staffData],
  );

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

  const handleAction = (action: string, id: string) => {
    switch (action) {
      case 'confirm': confirm(id); break;
      case 'complete': complete(id); break;
      case 'cancel': setCancelTarget(id); break;
      case 'noshow': noShow(id); break;
      case 'edit': {
        const found = appointments.find(a => a.id === id);
        setEditAppointment(found);
        setShowForm(true);
        break;
      }
    }
  };

  const handleCancelConfirm = (reason: string) => {
    if (cancelTarget) cancel(cancelTarget, reason || undefined);
    setCancelTarget(null);
  };

  if (loading) {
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
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-heading font-bold text-foreground">Schedule</h1>
            <p className="text-sm text-muted-foreground">{appointments.length} appointments</p>
          </div>
          <Button onClick={() => { setEditAppointment(undefined); setShowForm(true); }}><CalendarCheck2 className="size-4" /> New Appointment</Button>
        </div>

        <div className="flex items-center gap-4 mb-4 flex-wrap">
          <Tabs value={view} onValueChange={(v) => setView(v as ViewMode)}>
            <TabsList>
              <TabsTrigger value="day">Day</TabsTrigger>
              <TabsTrigger value="week">Week</TabsTrigger>
            </TabsList>
          </Tabs>
          <ScheduleDatePicker value={selectedDate} onChange={setSelectedDate} />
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
          {days.map(day => (
            <div key={day} className={view === 'week' ? '' : 'mb-4'}>
              <div className="text-sm font-semibold text-foreground mb-2">
                {view === 'week' ? <><span className="block text-xs text-muted-foreground">{new Date(day + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' })}</span><span>{new Date(day + 'T00:00:00').getDate()}</span></> : formatDate(day + 'T00:00:00')}
              </div>
              {(grouped[day] || []).map(a => <AppointmentCard key={a.id} a={a} onAction={handleAction} />)}
              {(!grouped[day] || grouped[day].length === 0) && (
                <div className="text-xs text-muted-foreground py-2 text-center">No appointments</div>
              )}
            </div>
          ))}
        </div>
      </div>
      <AppointmentForm
        key={`${showForm ? 'open' : 'closed'}-${editAppointment?.id || 'new'}-${staffFilter || 'all'}`}
        open={showForm}
        onClose={() => { setShowForm(false); setEditAppointment(undefined); }}
        onSave={(data, id) => { if (id) { update(id, data); } else { create(data); } }}
        staffId={staffFilter}
        appointment={editAppointment}
        patients={patients}
        staff={staff}
      />
      <CancelDialog open={!!cancelTarget} onClose={() => setCancelTarget(null)} onConfirm={handleCancelConfirm} />
    </div>
  );
}
