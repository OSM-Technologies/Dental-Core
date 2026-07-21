<<<<<<< HEAD
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

function getUserFromStorage() {
  try {
    return JSON.parse(localStorage.getItem('user') || '{}');
  } catch {
    return {};
  }
}

export default function Dashboard() {
  const user = getUserFromStorage();

  return (
    <div className="flex min-h-svh items-center justify-center bg-[#F5F7F8] p-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <div className="mx-auto mb-2 flex items-center justify-center">
            <div className="h-14 w-14 rounded-full bg-[#4DB6AC] flex items-center justify-center text-[#1D2B2E] text-xl font-bold font-heading">
              DC
            </div>
          </div>
          <CardTitle>Bienvenido{user.firstName ? `, ${user.firstName}` : ''}</CardTitle>
          <CardDescription>
            Panel de control de DentalCore
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-[rgba(29,43,46,0.70)]">
            Has iniciado sesion correctamente.
          </p>
        </CardContent>
      </Card>
=======
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDashboard } from '@/hooks/useDashboard';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const STATUS_COLORS: Record<string, string> = {
  SCHEDULED: 'bg-blue-100 text-blue-700',
  CONFIRMED: 'bg-[#E6F5F3] text-[#4DB6AC]',
  COMPLETED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-red-100 text-red-500',
  NO_SHOW: 'bg-orange-100 text-orange-700',
};

function fmtStatus(s: string) { return s.charAt(0) + s.slice(1).toLowerCase(); }
function fmtTime(iso: string) { return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
function fmtCurrency(n: number) { return `$${n.toLocaleString('es-MX', { minimumFractionDigits: 2 })}`; }

function dateRange(days: number): [string, string] {
  const end = new Date(); const start = new Date();
  start.setDate(start.getDate() - days);
  return [start.toISOString(), end.toISOString()];
}

function todayRange(): [string, string] {
  const s = new Date(); s.setHours(0, 0, 0, 0);
  const e = new Date(); e.setHours(23, 59, 59, 999);
  return [s.toISOString(), e.toISOString()];
}

function monthRange(): [string, string] {
  const s = new Date(); s.setDate(1); s.setHours(0, 0, 0, 0);
  const e = new Date(); e.setHours(23, 59, 59, 999);
  return [s.toISOString(), e.toISOString()];
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [rangeLabel, setRangeLabel] = useState('today');
  const [startDate, setStartDate] = useState(() => todayRange()[0]);
  const [endDate, setEndDate] = useState(() => todayRange()[1]);

  const { dashboard, loading, error, refetch } = useDashboard(startDate, endDate);

  const applyRange = (label: string) => {
    let [s, e]: [string, string] = ['', ''];
    switch (label) {
      case 'today': [s, e] = todayRange(); break;
      case '7d': [s, e] = dateRange(7); break;
      case '30d': [s, e] = dateRange(30); break;
      case 'month': [s, e] = monthRange(); break;
      case 'custom': return;
    }
    setRangeLabel(label); setStartDate(s); setEndDate(e);
    setTimeout(() => refetch({ input: { startDate: s, endDate: e } }), 0);
  };

  if (loading) return <div className="min-h-svh flex items-center justify-center bg-[#F5F7F8] text-[rgba(29,43,46,0.70)]">Loading dashboard...</div>;
  if (error) return <div className="min-h-svh flex items-center justify-center bg-[#F5F7F8] text-red-500">{error}</div>;
  if (!dashboard) return <div className="min-h-svh flex items-center justify-center bg-[#F5F7F8] text-[rgba(29,43,46,0.70)]">No data available</div>;

  const kpis = [
    { label: 'Total Patients', value: dashboard.totalPatients, icon: '👥' },
    { label: 'New Patients', value: dashboard.newPatients, icon: '🆕' },
    { label: "Today's Appts", value: dashboard.todayAppointments, icon: '📅' },
    { label: 'Completed', value: dashboard.completedAppointments, icon: '✅' },
    { label: 'Cancelled', value: dashboard.cancelledAppointments, icon: '❌' },
    { label: 'Est. Revenue', value: fmtCurrency(dashboard.estimatedRevenue), icon: '💰' },
    { label: 'Conf. Revenue', value: fmtCurrency(dashboard.confirmedRevenue), icon: '💵' },
  ];

  return (
    <div className="min-h-svh bg-[#F5F7F8]">
      <div className="max-w-5xl mx-auto p-4 md:p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <div>
            <h1 className="text-2xl font-heading font-bold text-[#1D2B2E]">Dashboard</h1>
            <p className="text-sm text-[rgba(29,43,46,0.70)]">Operational overview</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button variant="secondary" onClick={() => navigate('/patients')}>+ New Patient</Button>
            <Button variant="primary" onClick={() => navigate('/schedule')}>+ New Appointment</Button>
          </div>
        </div>

        {/* Range Filter */}
        <div className="flex gap-1 mb-6 flex-wrap">
          {['today', '7d', '30d', 'month', 'custom'].map(l => (
            <button key={l} onClick={() => applyRange(l)}
              className={`text-xs px-3 py-1.5 rounded-full font-medium transition-colors ${
                rangeLabel === l ? 'bg-[#4DB6AC] text-[#1D2B2E]' : 'bg-white border border-[rgba(29,43,46,0.16)] text-[rgba(29,43,46,0.70)]'
              }`}
            >{l === 'today' ? 'Today' : l === '7d' ? '7 Days' : l === '30d' ? '30 Days' : l === 'month' ? 'This Month' : 'Custom'}</button>
          ))}
          {rangeLabel === 'custom' && (
            <div className="flex gap-2">
              <input type="date" className="text-xs border border-[rgba(29,43,46,0.16)] rounded-lg px-2 py-1" value={startDate.slice(0, 10)} onChange={e => { setStartDate(e.target.value + 'T00:00:00Z'); setRangeLabel('custom'); }} />
              <input type="date" className="text-xs border border-[rgba(29,43,46,0.16)] rounded-lg px-2 py-1" value={endDate.slice(0, 10)} onChange={e => { setEndDate(e.target.value + 'T23:59:59Z'); setRangeLabel('custom'); }} />
            </div>
          )}
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {kpis.map(k => (
            <Card key={k.label}>
              <CardContent className="p-4">
                <div className="text-2xl mb-1">{k.icon}</div>
                <div className="text-xs text-[rgba(29,43,46,0.70)]">{k.label}</div>
                <div className="text-xl font-heading font-bold text-[#1D2B2E]">{k.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Upcoming Appointments */}
        <h2 className="text-lg font-heading font-bold text-[#1D2B2E] mb-3">Upcoming Appointments</h2>
        <div className="space-y-2 mb-6">
          {dashboard.upcomingAppointments.map(a => (
            <Card key={a.id}>
              <CardContent className="flex items-center gap-3 py-3">
                <div className="text-center shrink-0 w-14">
                  <div className="text-sm font-bold">{fmtTime(a.startAt)}</div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm">{a.patientName}</div>
                  <div className="text-xs text-[rgba(29,43,46,0.70)]">{a.staffName}{a.treatmentName ? ` · ${a.treatmentName}` : ''}</div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[a.status] || 'bg-gray-100'}`}>{fmtStatus(a.status)}</span>
              </CardContent>
            </Card>
          ))}
          {dashboard.upcomingAppointments.length === 0 && <p className="text-sm text-[rgba(29,43,46,0.50)] text-center py-4">No upcoming appointments</p>}
        </div>

        {/* Two-column: Occupancy + Treatments */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <h3 className="font-heading font-bold text-[#1D2B2E] mb-3">Dentist Occupancy</h3>
              {dashboard.dentistOccupancy.map(d => (
                <div key={d.staffId} className="mb-3 last:mb-0">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium">{d.staffName}</span>
                    <span className="text-[rgba(29,43,46,0.70)]">{d.occupancyPercent}%</span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div className="h-full bg-[#4DB6AC] rounded-full transition-all" style={{ width: `${Math.min(d.occupancyPercent, 100)}%` }} />
                  </div>
                  <div className="text-xs text-[rgba(29,43,46,0.50)] mt-1">{d.occupiedMinutes}/{d.availableMinutes} min</div>
                </div>
              ))}
              {dashboard.dentistOccupancy.length === 0 && <p className="text-sm text-[rgba(29,43,46,0.50)]">No data</p>}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <h3 className="font-heading font-bold text-[#1D2B2E] mb-3">Most Used Treatments</h3>
              {dashboard.mostUsedTreatments.map((t, i) => (
                <div key={i} className="flex justify-between items-center py-2 border-b border-[rgba(29,43,46,0.06)] last:border-0">
                  <div>
                    <div className="text-sm font-medium">{t.treatmentName}</div>
                    <div className="text-xs text-[rgba(29,43,46,0.70)]">{t.count} appts</div>
                  </div>
                  <span className="text-sm font-semibold text-[#4DB6AC]">{fmtCurrency(t.revenue)}</span>
                </div>
              ))}
              {dashboard.mostUsedTreatments.length === 0 && <p className="text-sm text-[rgba(29,43,46,0.50)]">No treatment data in this period</p>}
            </CardContent>
          </Card>
        </div>

        {/* Quick links */}
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={() => navigate('/schedule')}>📅 View Schedule</Button>
          <Button variant="outline" onClick={() => navigate('/patients')}>👥 View Patients</Button>
          <Button variant="outline" onClick={() => navigate('/treatments')}>🦷 View Treatments</Button>
        </div>
      </div>
>>>>>>> feature/dashboard
    </div>
  );
}
