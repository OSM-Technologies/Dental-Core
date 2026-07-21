import { useState, useMemo } from 'react';
import { useAppointments } from '@/hooks/useAppointments';
import type { Appointment, AppointmentInput } from '@/hooks/useAppointments';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type ViewMode = 'day' | 'week';

const STATUS_COLORS: Record<string, string> = {
  SCHEDULED: 'bg-blue-100 text-blue-700',
  CONFIRMED: 'bg-[#E6F5F3] text-[#4DB6AC]',
  COMPLETED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-red-100 text-red-500',
  NO_SHOW: 'bg-orange-100 text-orange-700',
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
    <div className="bg-white rounded-lg border border-[rgba(29,43,46,0.08)] p-3 mb-2 hover:shadow-sm transition-shadow">
      <div className="flex items-center justify-between mb-1">
        <span className="text-sm font-semibold">{formatTime(a.startAt)}</span>
        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${STATUS_COLORS[a.status] || 'bg-gray-100'}`}>{getStatusLabel(a.status)}</span>
      </div>
      <div className="text-sm font-medium">{a.patientName}</div>
      <div className="text-xs text-[rgba(29,43,46,0.70)]">{a.staffName}{a.treatmentName ? ` · ${a.treatmentName}` : ''}</div>
      {a.reason && <div className="text-xs text-[rgba(29,43,46,0.50)] mt-1">{a.reason}</div>}
      <div className="flex gap-1 mt-2 flex-wrap">
        {a.status === 'SCHEDULED' && (
          <><button onClick={() => onAction('confirm', a.id)} className="text-xs px-2 py-1 rounded bg-[#E6F5F3] text-[#4DB6AC] hover:bg-[#d0ede8]">Confirm</button>
          <button onClick={() => onAction('cancel', a.id)} className="text-xs px-2 py-1 rounded bg-red-50 text-red-500 hover:bg-red-100">Cancel</button></>
        )}
        {a.status === 'CONFIRMED' && (
          <><button onClick={() => onAction('complete', a.id)} className="text-xs px-2 py-1 rounded bg-green-50 text-green-600 hover:bg-green-100">Complete</button>
          <button onClick={() => onAction('noshow', a.id)} className="text-xs px-2 py-1 rounded bg-orange-50 text-orange-600 hover:bg-orange-100">No Show</button></>
        )}
        {(a.status === 'SCHEDULED' || a.status === 'CONFIRMED') && (
          <button onClick={() => onAction('edit', a.id)} className="text-xs px-2 py-1 rounded bg-gray-50 text-gray-600 hover:bg-gray-100">Edit</button>
        )}
      </div>
    </div>
  );
}

function AppointmentForm({ open, onClose, onSave, staffId }: { open: boolean; onClose: () => void; onSave: (d: AppointmentInput) => void; staffId?: string }) {
  const [form, setForm] = useState<AppointmentInput>({ patientId: '', staffId: staffId || '', treatmentId: '', startAt: '', endAt: '', durationMinutes: 30, reason: '', notes: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  if (!open) return null;

  const set = (f: string, v: any) => setForm(p => ({ ...p, [f]: v }));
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
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <h3 className="font-heading font-bold text-lg mb-4">New Appointment</h3>
        <div className="space-y-3">
          <div><Label>Patient ID</Label><Input value={form.patientId} onChange={e => set('patientId', e.target.value)} placeholder="UUID" />{errors.patientId && <p className="text-red-500 text-xs">{errors.patientId}</p>}</div>
          <div><Label>Staff ID</Label><Input value={form.staffId} onChange={e => set('staffId', e.target.value)} placeholder="UUID" />{errors.staffId && <p className="text-red-500 text-xs">{errors.staffId}</p>}</div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Start</Label><Input type="datetime-local" value={form.startAt} onChange={e => set('startAt', e.target.value + ':00Z')} />{errors.startAt && <p className="text-red-500 text-xs">{errors.startAt}</p>}</div>
            <div><Label>Duration (min)</Label>
              <div className="flex gap-1">
                {[15, 30, 45, 60, 90, 120].map(d => (
                  <button key={d} onClick={() => handleDuration(d)} className={`text-xs px-2 py-1 rounded ${form.durationMinutes === d ? 'bg-[#4DB6AC] text-[#1D2B2E]' : 'bg-gray-100 text-gray-600'}`}>{d}</button>
                ))}
              </div>
              {errors.durationMinutes && <p className="text-red-500 text-xs">{errors.durationMinutes}</p>}
            </div>
          </div>
          <div><Label>End</Label><Input type="datetime-local" value={form.endAt} onChange={e => set('endAt', e.target.value + ':00Z')} />{errors.endAt && <p className="text-red-500 text-xs">{errors.endAt}</p>}</div>
          <div><Label>Reason</Label><Input value={form.reason} onChange={e => set('reason', e.target.value)} /></div>
          <div><Label>Notes</Label><Input value={form.notes} onChange={e => set('notes', e.target.value)} /></div>
        </div>
        <div className="flex gap-2 mt-6">
          <Button variant="primary" className="flex-1" onClick={() => { if (validate()) onSave(form); }}>Create Appointment</Button>
          <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
        </div>
      </div>
    </div>
  );
}

export default function AppointmentCalendarPage() {
  const [view, setView] = useState<ViewMode>('day');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [staffFilter, setStaffFilter] = useState('');
  const [showForm, setShowForm] = useState(false);

  const fromDate = view === 'day' ? selectedDate : new Date(addDays(new Date(selectedDate + 'T00:00:00'), -new Date(selectedDate + 'T00:00:00').getDay())).toISOString().slice(0, 10);
  const toDateObj = view === 'day' ? new Date(selectedDate + 'T23:59:59') : addDays(new Date(fromDate + 'T00:00:00'), 6);
  const toDate = toDateObj.toISOString().slice(0, 10);

  const filter: any = { fromDate, toDate: toDate + 'T23:59:59Z' };
  if (staffFilter) filter.staffId = staffFilter;

  const { appointments, loading, error, create, confirm, complete, cancel, noShow } = useAppointments(filter);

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
      case 'cancel': { const r = prompt('Cancellation reason (optional):'); cancel(id, r || undefined); break; }
      case 'noshow': noShow(id); break;
      case 'edit': setShowForm(true); break;
    }
  };

  return (
    <div className="min-h-svh bg-[#F5F7F8]">
      <div className="max-w-4xl mx-auto p-4 md:p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-heading font-bold text-[#1D2B2E]">Schedule</h1>
            <p className="text-sm text-[rgba(29,43,46,0.70)]">{appointments.length} appointments</p>
          </div>
          <Button onClick={() => setShowForm(true)}>+ New Appointment</Button>
        </div>

        <div className="flex items-center gap-4 mb-4 flex-wrap">
          <div className="flex bg-gray-100 rounded-lg p-1">
            {(['day', 'week'] as ViewMode[]).map(v => (
              <button key={v} onClick={() => setView(v)} className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${view === v ? 'bg-white shadow-sm text-[#1D2B2E]' : 'text-[rgba(29,43,46,0.70)]'}`}>{v === 'day' ? 'Day' : 'Week'}</button>
            ))}
          </div>
          <Input type="date" className="w-40" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} />
          <Input className="w-48" placeholder="Staff ID (optional)" value={staffFilter} onChange={e => setStaffFilter(e.target.value)} />
        </div>

        {loading && <p className="text-center py-8 text-[rgba(29,43,46,0.70)]">Loading...</p>}
        {error && <p className="text-center py-8 text-red-500">{error}</p>}

        <div className={view === 'week' ? 'grid grid-cols-7 gap-2' : 'space-y-2'}>
          {days.map(day => (
            <div key={day} className={view === 'week' ? '' : 'mb-4'}>
              <div className="text-sm font-semibold text-[#1D2B2E] mb-2">
                {view === 'week' ? <><span className="block text-xs text-[rgba(29,43,46,0.70)]">{new Date(day + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' })}</span><span>{new Date(day + 'T00:00:00').getDate()}</span></> : formatDate(day + 'T00:00:00')}
              </div>
              {(grouped[day] || []).map(a => <AppointmentCard key={a.id} a={a} onAction={handleAction} />)}
              {(!grouped[day] || grouped[day].length === 0) && (
                <div className="text-xs text-[rgba(29,43,46,0.30)] py-2 text-center">No appointments</div>
              )}
            </div>
          ))}
        </div>
      </div>
      <AppointmentForm open={showForm} onClose={() => setShowForm(false)} onSave={create} staffId={staffFilter} />
    </div>
  );
}
