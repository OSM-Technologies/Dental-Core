import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormField } from '@/components/ui/form-field';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { NativeSelect } from '@/components/ui/select';
import { TimeSelect } from '@/components/shared/TimeSelect';
import { Clock, Globe, MapPin, Pencil, Phone, Mail, Image, Users, Building2, Check, X } from 'lucide-react';
import { getAvatarColor, getInitials } from '@/lib/avatar';
import { cn } from '@/lib/utils';
import { DEFAULT_TIMEZONE, TIMEZONE_OPTIONS } from './timezones';
import { ROLE_LABELS, enumLabel } from '@/lib/labels';

const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

interface ProfileProps {
  name: string;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  timezone?: string;
  logoUrl?: string | null;
  editing: boolean;
  onChange: (field: string, value: string) => void;
  onSave: () => void;
  onCancel: () => void;
  onEdit?: () => void;
  loading?: boolean;
}

export function AdminProfileCard({ name, address, city, state, zipCode, phone, email, website, timezone, logoUrl, editing, onChange, onSave, onCancel, onEdit, loading }: ProfileProps) {
  const addressLine = [address, city].filter(Boolean).join(', ');
  const stateLine = [state, zipCode].filter(Boolean).join(' ');

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building2 className="size-4 text-muted-foreground" />
          Perfil de la clínica
        </CardTitle>
        <CardDescription>Información general de la clínica</CardDescription>
        {!editing && onEdit && (
          <CardAction>
            <Button variant="outline" size="xs" onClick={onEdit} aria-label="Editar perfil">
              <Pencil data-icon="inline-start" />
              Editar
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-3">
          {logoUrl ? (
            <img src={logoUrl} alt="" className="h-12 w-12 rounded-full object-cover ring-1 ring-foreground/10" />
          ) : (
            <div
              className="h-12 w-12 rounded-full flex items-center justify-center text-white font-bold font-heading text-lg shrink-0"
              style={{ backgroundColor: getAvatarColor(name || 'DentalCore') }}
            >
              {getInitials(name || 'DentalCore')}
            </div>
          )}
          <div className="min-w-0">
            <div className="font-semibold text-sm">{name || 'DentalCore'}</div>
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              <Globe className="size-3" />
              {timezone || DEFAULT_TIMEZONE}
            </div>
          </div>
        </div>

        {editing ? (
          <>
            <FormField>
              <Label htmlFor="clinic-name">Nombre de la clínica</Label>
              <Input id="clinic-name" value={name} onChange={(e) => onChange('name', e.target.value)} disabled={loading} />
            </FormField>
            <div className="grid gap-3 md:grid-cols-2">
              <FormField>
                <Label htmlFor="clinic-address">Dirección</Label>
                <Input id="clinic-address" value={address || ''} onChange={(e) => onChange('address', e.target.value)} disabled={loading} />
              </FormField>
              <FormField>
                <Label htmlFor="clinic-city">Ciudad</Label>
                <Input id="clinic-city" value={city || ''} onChange={(e) => onChange('city', e.target.value)} disabled={loading} />
              </FormField>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <FormField>
                <Label htmlFor="clinic-state">Estado</Label>
                <Input id="clinic-state" value={state || ''} onChange={(e) => onChange('state', e.target.value)} disabled={loading} />
              </FormField>
              <FormField>
                <Label htmlFor="clinic-zip">Código postal</Label>
                <Input id="clinic-zip" value={zipCode || ''} onChange={(e) => onChange('zipCode', e.target.value)} disabled={loading} />
              </FormField>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <FormField>
                <Label htmlFor="clinic-phone">Teléfono</Label>
                <Input id="clinic-phone" value={phone || ''} onChange={(e) => onChange('phone', e.target.value)} disabled={loading} />
              </FormField>
              <FormField>
                <Label htmlFor="clinic-email">Correo electrónico</Label>
                <Input id="clinic-email" type="email" value={email || ''} onChange={(e) => onChange('email', e.target.value)} disabled={loading} />
              </FormField>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <FormField>
                <Label htmlFor="clinic-website">Sitio web</Label>
                <Input id="clinic-website" type="url" value={website || ''} onChange={(e) => onChange('website', e.target.value)} disabled={loading} />
              </FormField>
              <FormField>
                <Label htmlFor="clinic-timezone">Zona horaria</Label>
                <NativeSelect id="clinic-timezone" value={timezone || TIMEZONE_OPTIONS[0]} onChange={(e) => onChange('timezone', e.target.value)} disabled={loading}>
                  {TIMEZONE_OPTIONS.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
                </NativeSelect>
              </FormField>
            </div>
            <FormField>
              <Label htmlFor="clinic-logo">Logo URL</Label>
              <Input id="clinic-logo" type="url" value={logoUrl || ''} onChange={(e) => onChange('logoUrl', e.target.value)} disabled={loading} placeholder="https://ejemplo.com/logo.png" />
            </FormField>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="outline" onClick={onCancel} disabled={loading} aria-label="Cancelar edición del perfil">
                <X data-icon="inline-start" />
                Cancelar
              </Button>
              <Button type="button" onClick={onSave} loading={loading}>
                <Check data-icon="inline-start" />
                Guardar cambios
              </Button>
            </div>
          </>
        ) : (
          <div className="space-y-2 text-sm">
            {addressLine && (
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <span>{addressLine}{stateLine ? `, ${stateLine}` : ''}</span>
              </div>
            )}
            {phone && (
              <div className="flex items-center gap-2">
                <Phone className="size-4 shrink-0 text-muted-foreground" />
                <span>{phone}</span>
              </div>
            )}
            {email && (
              <div className="flex items-center gap-2">
                <Mail className="size-4 shrink-0 text-muted-foreground" />
                <span className="break-all">{email}</span>
              </div>
            )}
            {website && (
              <div className="flex items-center gap-2">
                <Globe className="size-4 shrink-0 text-muted-foreground" />
                <span className="break-all">{website}</span>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface HoursProps {
  hours: { dayOfWeek: number; openTime: string; closeTime: string; isClosed: boolean }[];
  editing: boolean;
  onChange: (idx: number, field: string, value: string | boolean) => void;
  onSave: () => void;
  onCancel: () => void;
  onEdit?: () => void;
  loading?: boolean;
}

export function BusinessHoursCard({ hours, editing, onChange, onSave, onCancel, onEdit, loading }: HoursProps) {
  const todayIdx = new Date().getDay();

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="size-4 text-muted-foreground" />
          Horario de atención
        </CardTitle>
        <CardDescription>Horario de atención por día</CardDescription>
        {!editing && onEdit && (
          <CardAction>
            <Button variant="outline" size="xs" onClick={onEdit} aria-label="Modificar horario">
              <Pencil data-icon="inline-start" />
              Editar
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="space-y-2">
        {hours.map((h, i) => (
          <div
            key={h.dayOfWeek}
            className={cn(
              'flex items-center justify-between gap-4 rounded-xl px-2.5 py-2 text-sm',
              h.dayOfWeek === todayIdx && 'bg-muted/60 ring-1 ring-foreground/5',
            )}
          >
            <span className={cn('w-14 shrink-0 font-medium', h.dayOfWeek === todayIdx && 'text-secondary')}>
              {DAYS[h.dayOfWeek]}
            </span>
            {editing ? (
              h.isClosed ? (
                <Button variant="link" size="xs" className="text-destructive" onClick={() => onChange(i, 'isClosed', false)}>
                  Cerrado — seleccionar horario
                </Button>
              ) : (
                <div className="flex items-center justify-end gap-2.5">
                  <TimeSelect
                    value={h.openTime}
                    onChange={(value) => onChange(i, 'openTime', value)}
                    ariaLabel={`${DAYS[h.dayOfWeek]} hora de apertura`}
                  />
                  <span className="text-xs text-muted-foreground">a</span>
                  <TimeSelect
                    value={h.closeTime}
                    onChange={(value) => onChange(i, 'closeTime', value)}
                    ariaLabel={`${DAYS[h.dayOfWeek]} hora de cierre`}
                  />
                  <Button variant="ghost" size="icon-xs" className="text-muted-foreground hover:text-destructive" onClick={() => onChange(i, 'isClosed', true)} aria-label="Cerrar día">&times;</Button>
                </div>
              )
            ) : (
              <span className={h.isClosed ? 'text-destructive' : 'text-muted-foreground'}>
                {h.isClosed ? 'Cerrado' : `${h.openTime} - ${h.closeTime}`}
              </span>
            )}
          </div>
        ))}
        {editing && (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <Button variant="outline" onClick={onCancel} loading={loading} aria-label="Cancelar edición del horario">
              <X data-icon="inline-start" />
              Cancelar
            </Button>
            <Button onClick={onSave} loading={loading} variant="secondary">
              <Check data-icon="inline-start" />
              Guardar horario
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface StaffProps {
  staff: { id: string; role: string; isActive: boolean; userName: string; userEmail: string }[];
}

export function StaffManagementCard({ staff }: StaffProps) {
  const activeCount = staff.filter((s) => s.isActive).length;

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="size-4 text-muted-foreground" />
          Personal
        </CardTitle>
        <CardDescription>
          {activeCount} de {staff.length} activos
        </CardDescription>
        <CardAction>
          <Badge variant="secondary">{staff.length}</Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-2">
        {staff.map((s) => (
          <div key={s.id} className="flex items-center justify-between gap-3 rounded-xl px-2 py-1.5 text-sm hover:bg-muted/40">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className="h-8 w-8 shrink-0 rounded-full flex items-center justify-center text-white font-bold text-xs"
                style={{ backgroundColor: getAvatarColor(s.userName) }}
              >
                {getInitials(s.userName)}
              </div>
              <div className="min-w-0">
                <div className="truncate font-medium">{s.userName}</div>
                <div className="truncate text-xs text-muted-foreground">{enumLabel(ROLE_LABELS, s.role)}</div>
              </div>
            </div>
            <Badge variant={s.isActive ? 'secondary' : 'outline'}>
              {s.isActive ? 'ACTIVO' : 'INACTIVO'}
            </Badge>
          </div>
        ))}
        {staff.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No hay personal</p>}
      </CardContent>
    </Card>
  );
}

interface PreferencesProps {
  smsEnabled: boolean;
  autoSyncEnabled: boolean;
  onToggle: (key: string, value: boolean | string) => void;
  editable: boolean;
  loading?: boolean;
}

export function AppPreferencesCard({ smsEnabled, autoSyncEnabled, onToggle, editable, loading }: PreferencesProps) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Image className="size-4 text-muted-foreground" />
          Preferencias de la aplicación
        </CardTitle>
        <CardDescription>Preferencias del sistema</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <Label htmlFor="clinic-sms-enabled">Notificaciones por SMS</Label>
            <div className="text-xs text-muted-foreground">Enviar recordatorios automáticos de citas a pacientes.</div>
          </div>
          <Switch id="clinic-sms-enabled" checked={smsEnabled} onCheckedChange={(v) => onToggle('smsEnabled', v)} disabled={!editable || loading} />
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <Label htmlFor="clinic-auto-sync">Sincronización automática</Label>
            <div className="text-xs text-muted-foreground">Mantener los expedientes locales sincronizados con la nube.</div>
          </div>
          <Switch id="clinic-auto-sync" checked={autoSyncEnabled} onCheckedChange={(v) => onToggle('autoSyncEnabled', v)} disabled={!editable || loading} />
        </div>
      </CardContent>
    </Card>
  );
}
