import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDashboard } from '@/hooks/useDashboard';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, UserPlus, CalendarCheck2, CheckCircle2, XCircle, ArrowUpRight, ArrowDownRight, Stethoscope, Clock, type LucideIcon } from 'lucide-react';
import { Can, hasPermission } from '@/lib/auth';
import { toLocalDateInputValue } from '@/lib/date';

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

const PERIODS = ['today', '7d', '30d', 'month', 'custom'] as const;

const STATUS_VARIANTS: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  SCHEDULED: "outline",
  CONFIRMED: "secondary",
  COMPLETED: "default",
  CANCELLED: "destructive",
  NO_SHOW: "destructive",
};

type KpiKey =
  | 'totalPatients'
  | 'newPatients'
  | 'todayAppointments'
  | 'completedAppointments'
  | 'cancelledAppointments'
  | 'estimatedRevenue'
  | 'confirmedRevenue';

interface KpiDefinition {
  key: KpiKey;
  label: string;
  icon: LucideIcon;
  permission?: string;
}

const KPIS: KpiDefinition[] = [
  { key: 'totalPatients', label: 'Total Patients', icon: Users },
  { key: 'newPatients', label: 'New Patients', icon: UserPlus },
  { key: 'todayAppointments', label: "Today's Appts", icon: CalendarCheck2 },
  { key: 'completedAppointments', label: 'Completed', icon: CheckCircle2 },
  { key: 'cancelledAppointments', label: 'Cancelled', icon: XCircle },
  { key: 'estimatedRevenue', label: 'Est. Revenue', icon: ArrowUpRight, permission: 'dashboard.revenue.read' },
  { key: 'confirmedRevenue', label: 'Conf. Revenue', icon: ArrowDownRight, permission: 'dashboard.revenue.read' },
];

export default function DashboardPage() {
  const navigate = useNavigate();
  const [rangeLabel, setRangeLabel] = useState<string>('today');
  const [startDate, setStartDate] = useState(() => todayRange()[0]);
  const [endDate, setEndDate] = useState(() => todayRange()[1]);
  const [rangeError, setRangeError] = useState('');

  const { dashboard, loading, error, refetch } = useDashboard(startDate, endDate);
  const canViewRevenue = hasPermission('dashboard.revenue.read');

  const applyRange = (label: string) => {
    let [s, e]: [string, string] = ['', ''];
    switch (label) {
      case 'today': [s, e] = todayRange(); break;
      case '7d': [s, e] = dateRange(7); break;
      case '30d': [s, e] = dateRange(30); break;
      case 'month': [s, e] = monthRange(); break;
      case 'custom':
        setRangeLabel('custom');
        setRangeError('');
        return;
    }
    setRangeLabel(label); setStartDate(s); setEndDate(e); setRangeError('');
    setTimeout(() => refetch({ input: { startDate: s, endDate: e } }), 0);
  };

  const applyCustomRange = () => {
    if (startDate > endDate) {
      setRangeError('Start date must be before or equal to end date.');
      return;
    }
    setRangeError('');
    refetch({ input: { startDate, endDate } });
  };

  if (loading) {
    return (
      <div className="min-h-svh bg-background">
        <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-4">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-48" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Array.from({ length: 7 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
          </div>
        </div>
      </div>
    );
  }

  if (error) return <div className="min-h-svh flex items-center justify-center bg-background text-destructive">{error}</div>;
  if (!dashboard) return <div className="min-h-svh flex items-center justify-center bg-background text-muted-foreground">No data available</div>;

  const kpiValues: Record<string, string | number> = {
    totalPatients: dashboard.totalPatients,
    newPatients: dashboard.newPatients,
    todayAppointments: dashboard.todayAppointments,
    completedAppointments: dashboard.completedAppointments,
    cancelledAppointments: dashboard.cancelledAppointments,
    estimatedRevenue: fmtCurrency(dashboard.estimatedRevenue),
    confirmedRevenue: fmtCurrency(dashboard.confirmedRevenue),
  };

  return (
    <div className="min-h-svh bg-background">
      <div className="max-w-5xl mx-auto p-4 md:p-6">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <div>
            <h1 className="text-2xl font-heading font-bold text-foreground">Dashboard</h1>
            <p className="text-sm text-muted-foreground">Operational overview</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Can permission="patient.create">
              <Button variant="secondary" onClick={() => navigate('/patients')}><UserPlus className="size-4" /> New Patient</Button>
            </Can>
            <Can permission="appointment.create">
              <Button variant="default" onClick={() => navigate('/schedule')}><CalendarCheck2 className="size-4" /> New Appointment</Button>
            </Can>
          </div>
        </div>

        <div className="mb-6">
          <div className="-mx-1 overflow-x-auto px-1 pb-1">
            <Tabs value={rangeLabel} onValueChange={applyRange}>
              <TabsList className="min-w-max">
                {PERIODS.map(p => (
                  <TabsTrigger key={p} value={p}>
                    {p === 'today' ? 'Today' : p === '7d' ? '7 Days' : p === '30d' ? '30 Days' : p === 'month' ? 'This Month' : 'Custom'}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
          {rangeLabel === 'custom' && (
            <div className="mt-3 flex flex-col items-stretch gap-2 sm:flex-row sm:items-end">
              <Input aria-label="Start date" type="date" className="w-full sm:w-40" value={toLocalDateInputValue(new Date(startDate))} onChange={e => { setStartDate(new Date(`${e.target.value}T00:00:00`).toISOString()); setRangeLabel('custom'); setRangeError(''); }} aria-invalid={!!rangeError} aria-describedby={rangeError ? 'dashboard-date-range-error' : undefined} />
              <Input aria-label="End date" type="date" className="w-full sm:w-40" value={toLocalDateInputValue(new Date(endDate))} onChange={e => { setEndDate(new Date(`${e.target.value}T23:59:59.999`).toISOString()); setRangeLabel('custom'); setRangeError(''); }} aria-invalid={!!rangeError} aria-describedby={rangeError ? 'dashboard-date-range-error' : undefined} />
              <Button variant="secondary" size="sm" onClick={applyCustomRange}>Apply</Button>
              {rangeError && <p id="dashboard-date-range-error" role="alert" className="text-sm text-destructive sm:col-span-full">{rangeError}</p>}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {KPIS.filter((kpi) => !kpi.permission || hasPermission(kpi.permission)).map(({ key, label, icon: Icon }) => (
            <Card key={key}>
              <CardContent className="p-4">
                <Icon className="size-5 mb-2 text-muted-foreground" />
                <div className="text-xs text-muted-foreground">{label}</div>
                <div className="text-xl font-heading font-bold text-foreground">{kpiValues[key]}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <h2 className="text-lg font-heading font-bold text-foreground mb-3">Upcoming Appointments</h2>
        <div className="space-y-2 mb-6">
          {dashboard.upcomingAppointments.map(a => (
            <Card key={a.id}>
              <CardContent className="flex items-center gap-3 py-3">
                <div className="text-center shrink-0 w-14">
                  <Clock className="size-4 mx-auto mb-1 text-muted-foreground" />
                  <div className="text-sm font-bold">{fmtTime(a.startAt)}</div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm">{a.patientName}</div>
                  <div className="text-xs text-muted-foreground">{a.staffName}{a.treatmentName ? ` \u00b7 ${a.treatmentName}` : ''}</div>
                </div>
                <Badge variant={STATUS_VARIANTS[a.status] || 'outline'}>{fmtStatus(a.status)}</Badge>
              </CardContent>
            </Card>
          ))}
          {dashboard.upcomingAppointments.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No upcoming appointments</p>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <h3 className="font-heading font-bold text-foreground mb-3">Dentist Occupancy</h3>
              {dashboard.dentistOccupancy.map(d => (
                <div key={d.staffId} className="mb-3 last:mb-0">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium">{d.staffName}</span>
                    <span className="text-muted-foreground">{d.occupancyPercent}%</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-secondary rounded-full transition-all" style={{ width: `${Math.min(d.occupancyPercent, 100)}%` }} />
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">{d.occupiedMinutes}/{d.availableMinutes} min</div>
                </div>
              ))}
              {dashboard.dentistOccupancy.length === 0 && <p className="text-sm text-muted-foreground">No data</p>}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <h3 className="font-heading font-bold text-foreground mb-3">Most Used Treatments</h3>
              {dashboard.mostUsedTreatments.map((t) => (
                <div key={t.treatmentName} className="flex justify-between items-center py-2 border-b border-border last:border-0">
                  <div>
                    <div className="text-sm font-medium">{t.treatmentName}</div>
                    <div className="text-xs text-muted-foreground">{t.count} appts</div>
                  </div>
                  {canViewRevenue && <span className="text-sm font-semibold text-secondary">{fmtCurrency(t.revenue)}</span>}
                </div>
              ))}
              {dashboard.mostUsedTreatments.length === 0 && <p className="text-sm text-muted-foreground">No treatment data in this period</p>}
            </CardContent>
          </Card>
        </div>

        <div className="flex gap-2 flex-wrap">
          <Can permission="appointment.read">
            <Button variant="outline" onClick={() => navigate('/schedule')}><CalendarCheck2 className="size-4" /> View Schedule</Button>
          </Can>
          <Can permission="patient.read">
            <Button variant="outline" onClick={() => navigate('/patients')}><Users className="size-4" /> View Patients</Button>
          </Can>
          <Can permission="treatment.read">
            <Button variant="outline" onClick={() => navigate('/treatments')}><Stethoscope className="size-4" /> View Treatments</Button>
          </Can>
        </div>
      </div>
    </div>
  );
}
