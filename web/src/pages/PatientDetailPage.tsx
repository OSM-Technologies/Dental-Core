import { Link, useParams } from 'react-router-dom';
import { usePatientDetail } from '@/hooks/usePatientDetail';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorAlert } from '@/components/shared/ErrorAlert';
import { getAvatarColor, getInitials } from '@/lib/avatar';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarCheck2,
  FileText,
  FlaskConical,
  ListTodo,
  Phone,
  Mail,
  MapPin,
  HeartPulse,
} from 'lucide-react';
import type { LaboratoryOrderStatus } from '@/hooks/useLaboratoryOrders';
import {
  APPOINTMENT_STATUS_LABELS,
  enumLabel,
  TREATMENT_PLAN_STATUS_LABELS,
} from '@/lib/labels';

const APPT_STATUS: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  SCHEDULED: 'outline',
  CONFIRMED: 'secondary',
  COMPLETED: 'default',
  CANCELLED: 'destructive',
  NO_SHOW: 'destructive',
};

const LAB_STATUS: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  DRAFT: 'outline',
  REQUESTED: 'outline',
  SENT: 'outline',
  IN_PROGRESS: 'secondary',
  READY: 'default',
  DELIVERED: 'secondary',
  CANCELLED: 'destructive',
};

const LAB_STATUS_LABELS: Record<LaboratoryOrderStatus, string> = {
  DRAFT: 'Borrador',
  REQUESTED: 'Solicitada',
  SENT: 'Enviada',
  IN_PROGRESS: 'En proceso',
  READY: 'Lista',
  DELIVERED: 'Entregada',
  CANCELLED: 'Cancelada',
};

const PLAN_STATUS: Record<string, string> = {
  PROPOSED: 'bg-gray-100 text-gray-600',
  APPROVED: 'bg-blue-100 text-blue-700',
  IN_PROGRESS: 'bg-amber-100 text-amber-700',
  COMPLETED: 'bg-muted text-secondary',
  CANCELLED: 'bg-red-100 text-red-600',
};

function fmtDate(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
}

function fmtTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function PatientDetailPage() {
  const { patientId = '' } = useParams<{ patientId: string }>();
  const { patient, loading, error, summary, appointments, plans, labOrders } =
    usePatientDetail(patientId);

  const allergies = summary?.allergies?.length ? summary.allergies : [];

  // eslint-disable-next-line react-hooks/purity -- la comparación con la hora actual es inherentemente dependiente del tiempo
  const now = Date.now();
  const upcoming = appointments
    .filter(
      (a) =>
        new Date(a.startAt).getTime() >= now &&
        !['CANCELLED', 'COMPLETED'].includes(a.status),
    )
    .sort((a, b) => a.startAt.localeCompare(b.startAt))
    .slice(0, 5);

  const activePlans = plans
    .filter((p) => !['COMPLETED', 'CANCELLED'].includes(p.status))
    .slice(0, 3);
  const recentLabs = labOrders.slice(0, 5);

  if (loading && !patient) {
    return (
      <div className="min-h-svh bg-background">
        <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-4">
          <Skeleton className="h-16 w-full" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Skeleton className="h-48 rounded-2xl" />
            <Skeleton className="h-48 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error && !patient) return <ErrorAlert error={error} />;
  if (!patient) return <ErrorAlert message="No se encontró el paciente." />;

  return (
    <div className="min-h-svh bg-background">
      <div className="max-w-5xl mx-auto p-4 md:p-6">
        <Link
          to="/patients"
          className={buttonVariants({ variant: 'ghost', className: 'mb-4 h-8 px-2 text-sm text-muted-foreground' })}
        >
          <ArrowLeft className="size-4" /> Volver a pacientes
        </Link>

        <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-card p-4 md:p-6 mb-4">
          <div
            className="h-16 w-16 rounded-full flex items-center justify-center text-white font-bold font-heading text-2xl shrink-0"
            style={{ backgroundColor: getAvatarColor(patient.firstName + patient.lastName) }}
          >
            {getInitials(`${patient.firstName} ${patient.lastName}`)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-heading font-bold text-foreground">
                {patient.firstName} {patient.lastName}
              </h1>
              <Badge variant={patient.isActive ? 'secondary' : 'outline'}>
                {patient.isActive ? 'Activo' : 'Inactivo'}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">ID: #{patient.id.slice(0, 8).toUpperCase()}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to={`/patients/${patient.id}/records`} className={buttonVariants({ variant: 'outline', className: 'h-8 text-xs' })}>
              <FileText className="size-4" /> Expediente
            </Link>
            <Link to={`/patients/${patient.id}/treatment-plans`} className={buttonVariants({ variant: 'outline', className: 'h-8 text-xs' })}>
              <ListTodo className="size-4" /> Planes
            </Link>
            <Link to={`/lab?patientId=${patient.id}`} className={buttonVariants({ variant: 'outline', className: 'h-8 text-xs' })}>
              <FlaskConical className="size-4" /> Laboratorio
            </Link>
          </div>
        </div>

        {allergies.length > 0 && (
          <div role="alert" className="mb-4 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">
            <AlertTriangle className="size-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Alergias registradas</p>
              <p className="text-sm">
                {allergies.map((a) => `• ${a}`).join(' ')}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardContent className="p-4">
              <h2 className="font-heading font-bold text-foreground mb-3">Información de contacto</h2>
              <dl className="space-y-2 text-sm">
                <div className="flex items-center gap-2"><Phone className="size-4 text-muted-foreground" /><span>{patient.phone}</span></div>
                {patient.email && <div className="flex items-center gap-2"><Mail className="size-4 text-muted-foreground" /><span className="break-all">{patient.email}</span></div>}
                {patient.address && <div className="flex items-center gap-2"><MapPin className="size-4 text-muted-foreground" /><span>{patient.address}</span></div>}
                <div><span className="text-muted-foreground">Fecha de nacimiento:</span> {fmtDate(patient.dateOfBirth)}</div>
                {patient.gender && <div><span className="text-muted-foreground">Género:</span> {patient.gender}</div>}
                <div className="pt-2 border-t border-border">
                  <p className="font-semibold text-foreground">Contacto de emergencia</p>
                  <p>{patient.emergencyContactName} — {patient.emergencyContactPhone}</p>
                  {patient.emergencyContactRelationship && <p className="text-muted-foreground">{patient.emergencyContactRelationship}</p>}
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <h2 className="font-heading font-bold text-foreground mb-3">Resumen clínico</h2>
              {!summary ? (
                <p className="text-sm text-muted-foreground">Sin expediente clínico registrado.</p>
              ) : (
                <div className="space-y-3 text-sm">
                  <div className="flex items-center gap-2"><HeartPulse className="size-4 text-muted-foreground" />
                    <span><span className="text-muted-foreground">Última visita:</span> {fmtDate(summary.lastVisit)}</span>
                  </div>
                  {summary.nextAppointment && <p><span className="text-muted-foreground">Próxima cita:</span> {fmtDate(summary.nextAppointment)}</p>}
                  {summary.conditions?.length ? (
                    <p><span className="text-muted-foreground">Condiciones:</span> {summary.conditions.join(', ')}</p>
                  ) : null}
                  {summary.medications?.length ? (
                    <p><span className="text-muted-foreground">Medicamentos:</span> {summary.medications.join(', ')}</p>
                  ) : null}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <h2 className="text-lg font-heading font-bold text-foreground mt-6 mb-3">Próximas citas</h2>
        <div className="space-y-2">
          {upcoming.map((a) => (
            <Card key={a.id}>
              <CardContent className="flex items-center gap-3 py-3">
                <CalendarCheck2 className="size-4 text-muted-foreground shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold">{fmtDate(a.startAt)} · {fmtTime(a.startAt)}</div>
                  <div className="text-xs text-muted-foreground">{a.staffName}{a.treatmentName ? ` · ${a.treatmentName}` : ''}</div>
                </div>
                <Badge variant={APPT_STATUS[a.status] || 'outline'}>{enumLabel(APPOINTMENT_STATUS_LABELS, a.status)}</Badge>
              </CardContent>
            </Card>
          ))}
          {upcoming.length === 0 && (
            <Card><CardContent className="py-6 text-center text-sm text-muted-foreground">Sin citas próximas</CardContent></Card>
          )}
        </div>

        <h2 className="text-lg font-heading font-bold text-foreground mt-6 mb-3">Planes de tratamiento</h2>
        <div className="space-y-2">
          {activePlans.map((p) => (
            <Card key={p.id}>
              <CardContent className="flex items-center gap-3 py-3">
                <div className="flex-1 min-w-0">
                  <Link to={`/patients/${patient.id}/treatment-plans/${p.id}`} className="text-sm font-semibold hover:underline">{p.title}</Link>
                  <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-secondary rounded-full" style={{ width: `${Math.min(p.progressPercentage, 100)}%` }} />
                  </div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${PLAN_STATUS[p.status]}`}>{enumLabel(TREATMENT_PLAN_STATUS_LABELS, p.status)}</span>
                <span className="text-xs text-muted-foreground">{p.progressPercentage}%</span>
              </CardContent>
            </Card>
          ))}
          {activePlans.length === 0 && (
            <Card><CardContent className="py-6 text-center text-sm text-muted-foreground">Sin planes de tratamiento activos</CardContent></Card>
          )}
        </div>

        <h2 className="text-lg font-heading font-bold text-foreground mt-6 mb-3">Órdenes de laboratorio</h2>
        <div className="space-y-2">
          {recentLabs.map((o) => (
            <Card key={o.id}>
              <CardContent className="flex items-center gap-3 py-3">
                <FlaskConical className="size-4 text-muted-foreground shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold">{o.orderNumber} · {o.workType}</div>
                  <div className="text-xs text-muted-foreground">{o.laboratoryName}{o.treatmentName ? ` · ${o.treatmentName}` : ''}</div>
                </div>
                {o.isOverdue && <Badge variant="outline">Atrasada</Badge>}
                <Badge variant={LAB_STATUS[o.status] || 'outline'}>{LAB_STATUS_LABELS[o.status] || o.status}</Badge>
              </CardContent>
            </Card>
          ))}
          {recentLabs.length === 0 && (
            <Card><CardContent className="py-6 text-center text-sm text-muted-foreground">Sin órdenes de laboratorio</CardContent></Card>
          )}
        </div>
      </div>
    </div>
  );
}
