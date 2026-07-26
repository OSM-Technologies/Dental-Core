import { useState, useMemo } from 'react';
import { useAppointments } from '@/hooks/useAppointments';
import type { Appointment, AppointmentInput } from '@/hooks/useAppointments';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { CalendarCheck2, Clock } from 'lucide-react';

type ViewMode = 'day' | 'week';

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
        <div>
          <Label>Cancellation reason (optional)</Label>
          <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Enter reason..." />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Back</Button>
          <Button variant="destructive" onClick={() => { onConfirm(reason); onClose(); }}>Cancel Appointment</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AppointmentForm({ open, onClose, onSave, staffId, appointment }: {
  open: boolean; onClose: () => void; onSave: (d: AppointmentInput, id?: string) => void;
  staffId?: string; appointment?: Appointment;
}) {
  const [form, setForm] = useState<AppointmentInput>({
    patientId: appointment?.patientId || '',
    staffId: appointment?.staffId || staffId || '',
    treatmentId: appointment?.treatmentId || '',
    startAt: appointment?.startAt?.slice(0, 16) || '',
    endAt: appointment?.endAt?.slice(0, 16) || '',
    durationMinutes: appointment?.durationMinutes || 30,
    reason: appointment?.reason || '',
    notes: appointment?.notes || '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const isEdit = !!appointment;

  const set = (f: string, v: string | number) => setForm(p => ({ ...p, [f]: v }));
  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!form.patientId) e.patientId = 'Required';
    if (!form.staffId) e.staffId = 'Required';
    if (!form.startAt) e.startAt = 'Required';
    if (!form.endAt) e.endAt = 'Required';
    if (form.endAt && form.startAt && new Date(form.endAt) <= new Date(form.startAt)) e.endAt = 'Must be after start';
    if (form.durationMinutes <= 0) e.durationMinutes = 'Must be positive';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleDuration = (d: number) => {
    set('durationMinutes', d);
    if (form.startAt) {
      const end = new Date(new Date(form.startAt).getTime() + d * 60000);
      set('endAt', end.toISOString().slice(0, 16));
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Appointment' : 'New Appointment'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div><Label>Patient ID</Label><Input value={form.patientId} onChange={e => set('patientId', e.target.value)} placeholder="UUID" />{errors.patientId && <p className="text-destructive text-xs">{errors.patientId}</p>}</div>
          <div><Label>Staff ID</Label><Input value={form.staffId} onChange={e => set('staffId', e.target.value)} placeholder="UUID" />{errors.staffId && <p className="text-destructive text-xs">{errors.staffId}</p>}</div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Start</Label><Input type="datetime-local" value={form.startAt} onChange={e => set('startAt', e.target.value + ':00Z')} />{errors.startAt && <p className="text-destructive text-xs">{errors.startAt}</p>}</div>
            <div><Label>Duration (min)</Label>
              <div className="flex gap-1 flex-wrap">
                {[15, 30, 45, 60, 90, 120].map(d => (
                  <Button
                    key={d}
                    type="button"
                    size="xs"
                    variant={form.durationMinutes === d ? 'secondary' : 'ghost'}
                    onClick={() => handleDuration(d)}
                  >
                    {d}
                  </Button>
                ))}
              </div>
              {errors.durationMinutes && <p className="text-destructive text-xs">{errors.durationMinutes}</p>}
            </div>
          </div>
          <div><Label>End</Label><Input type="datetime-local" value={form.endAt} onChange={e => set('endAt', e.target.value + ':00Z')} />{errors.endAt && <p className="text-destructive text-xs">{errors.endAt}</p>}</div>
          <div><Label>Reason</Label><Input value={form.reason} onChange={e => set('reason', e.target.value)} /></div>
          <div><Label>Notes</Label><Input value={form.notes} onChange={e => set('notes', e.target.value)} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => { if (validate()) { onSave(form, appointment?.id); onClose(); } }}>{isEdit ? 'Save Changes' : 'Create Appointment'}</Button>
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

  const fromDate = view === 'day' ? selectedDate : new Date(addDays(new Date(selectedDate + 'T00:00:00'), -new Date(selectedDate + 'T00:00:00').getDay())).toISOString().slice(0, 10);
  const toDateObj = view === 'day' ? new Date(selectedDate + 'T23:59:59') : addDays(new Date(fromDate + 'T00:00:00'), 6);
  const toDate = toDateObj.toISOString().slice(0, 10);

  const filter = { fromDate, toDate: toDate + 'T23:59:59Z', ...(staffFilter ? { staffId: staffFilter } : {}) };
  const { appointments, loading, error, create, update, confirm, complete, cancel, noShow } = useAppointments(filter);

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
          <Input type="date" className="w-40" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} />
          <Input className="w-48" placeholder="Staff ID (optional)" value={staffFilter} onChange={e => setStaffFilter(e.target.value)} />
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
        open={showForm}
        onClose={() => { setShowForm(false); setEditAppointment(undefined); }}
        onSave={(data, id) => { if (id) { update(id, data); } else { create(data); } }}
        staffId={staffFilter}
        appointment={editAppointment}
      />
      <CancelDialog open={!!cancelTarget} onClose={() => setCancelTarget(null)} onConfirm={handleCancelConfirm} />
    </div>
  );
}
