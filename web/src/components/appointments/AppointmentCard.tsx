import type { Appointment } from '@/hooks/useAppointments';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock } from 'lucide-react';
import { APPOINTMENT_STATUS_LABELS, enumLabel } from '@/lib/labels';

export interface AppointmentActionAccess {
  update: boolean;
  reschedule: boolean;
  confirm: boolean;
  complete: boolean;
  cancel: boolean;
  noShow: boolean;
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getStatusLabel(status: string): string {
  return enumLabel(APPOINTMENT_STATUS_LABELS, status);
}

const STATUS_VARIANTS: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  SCHEDULED: "outline",
  CONFIRMED: "secondary",
  COMPLETED: "default",
  CANCELLED: "destructive",
  NO_SHOW: "destructive",
};

export function AppointmentCard({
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
            <>{access.confirm && <Button size="xs" variant="secondary" onClick={() => onAction('confirm', a.id)} disabled={pending}>Confirmar</Button>}
            {access.cancel && <Button size="xs" variant="ghost" className="text-destructive hover:bg-destructive/10" onClick={() => onAction('cancel', a.id)} disabled={pending}>Cancelar</Button>}</>
          )}
          {a.status === 'CONFIRMED' && (
            <>{access.complete && <Button size="xs" variant="default" onClick={() => onAction('complete', a.id)} disabled={pending}>Completar</Button>}
            {access.noShow && <Button size="xs" variant="ghost" className="text-destructive hover:bg-destructive/10" onClick={() => onAction('noshow', a.id)} disabled={pending}>No asistió</Button>}</>
          )}
          {(access.update || access.reschedule) && (a.status === 'SCHEDULED' || a.status === 'CONFIRMED') && (
            <Button size="xs" variant="ghost" onClick={() => onAction('edit', a.id)} disabled={pending}>Editar</Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
