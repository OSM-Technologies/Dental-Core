import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormField } from '@/components/ui/form-field';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface Props {
  name: string;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  editing: boolean;
  onChange: (field: string, value: string) => void;
  onSave: () => void;
  onCancel: () => void;
  loading?: boolean;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function AdminProfileCard({ name, address, city, state, zipCode, phone, email, website, editing, onChange, onSave, onCancel, loading }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Clinic Profile</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-12 w-12 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground font-bold font-heading text-lg">
            {name?.charAt(0) || 'D'}
          </div>
          <div>
            <div className="font-semibold text-sm">{name || 'DentalCore'}</div>
            <div className="text-xs text-muted-foreground">CHIEF ADMINISTRATOR</div>
          </div>
        </div>

        {editing ? (
          <>
            <FormField>
              <Label htmlFor="clinic-name">Clinic Name</Label>
              <Input id="clinic-name" value={name} onChange={(e) => onChange('name', e.target.value)} disabled={loading} />
            </FormField>
            <div className="grid gap-3 md:grid-cols-2">
              <FormField>
                <Label htmlFor="clinic-address">Address</Label>
                <Input id="clinic-address" value={address || ''} onChange={(e) => onChange('address', e.target.value)} disabled={loading} />
              </FormField>
              <FormField>
                <Label htmlFor="clinic-city">City</Label>
                <Input id="clinic-city" value={city || ''} onChange={(e) => onChange('city', e.target.value)} disabled={loading} />
              </FormField>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <FormField>
                <Label htmlFor="clinic-state">State</Label>
                <Input id="clinic-state" value={state || ''} onChange={(e) => onChange('state', e.target.value)} disabled={loading} />
              </FormField>
              <FormField>
                <Label htmlFor="clinic-zip">ZIP</Label>
                <Input id="clinic-zip" value={zipCode || ''} onChange={(e) => onChange('zipCode', e.target.value)} disabled={loading} />
              </FormField>
            </div>
            <FormField>
              <Label htmlFor="clinic-phone">Phone</Label>
              <Input id="clinic-phone" value={phone || ''} onChange={(e) => onChange('phone', e.target.value)} disabled={loading} />
            </FormField>
            <FormField>
              <Label htmlFor="clinic-email">Email</Label>
              <Input id="clinic-email" type="email" value={email || ''} onChange={(e) => onChange('email', e.target.value)} disabled={loading} />
            </FormField>
            <FormField>
              <Label htmlFor="clinic-website">Website</Label>
              <Input id="clinic-website" type="url" value={website || ''} onChange={(e) => onChange('website', e.target.value)} disabled={loading} />
            </FormField>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="outline" onClick={onCancel} disabled={loading} aria-label="Cancel Profile Editing">Cancel</Button>
              <Button type="button" onClick={onSave} loading={loading}>Save Changes</Button>
            </div>
          </>
        ) : (
          <div className="space-y-2 text-sm">
            {address && <div className="flex items-start gap-2"><span className="text-muted-foreground w-16 shrink-0">Address</span><span>{address}{city ? `, ${city}` : ''}</span></div>}
            {phone && <div className="flex gap-2"><span className="text-muted-foreground w-16 shrink-0">Phone</span><span>{phone}</span></div>}
            {email && <div className="flex gap-2"><span className="text-muted-foreground w-16 shrink-0">Email</span><span>{email}</span></div>}
            {website && <div className="flex gap-2"><span className="text-muted-foreground w-16 shrink-0">Web</span><span>{website}</span></div>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function BusinessHoursCard({ hours, editing, onChange, onSave, loading }: {
  hours: { dayOfWeek: number; openTime: string; closeTime: string; isClosed: boolean }[];
  editing: boolean;
  onChange: (idx: number, field: string, value: string | boolean) => void;
  onSave: () => void;
  loading?: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Business Hours</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {hours.map((h, i) => (
          <div key={h.dayOfWeek} className="flex items-center justify-between text-sm">
            <span className="w-12 font-medium">{DAYS[h.dayOfWeek]}</span>
            {editing ? (
              h.isClosed ? (
                <Button variant="link" size="xs" className="text-destructive" onClick={() => onChange(i, 'isClosed', false)}>
                  Closed — tap to set hours
                </Button>
              ) : (
                <div className="flex items-center gap-2">
                  <Input aria-label={`${DAYS[h.dayOfWeek]} opening time`} className="w-24 text-center" value={h.openTime} onChange={(e) => onChange(i, 'openTime', e.target.value)} />
                  <span className="text-xs text-muted-foreground">to</span>
                  <Input aria-label={`${DAYS[h.dayOfWeek]} closing time`} className="w-24 text-center" value={h.closeTime} onChange={(e) => onChange(i, 'closeTime', e.target.value)} />
                  <Button variant="ghost" size="icon-xs" className="text-muted-foreground hover:text-destructive" onClick={() => onChange(i, 'isClosed', true)} aria-label="Close day">&times;</Button>
                </div>
              )
            ) : (
              <span className={h.isClosed ? 'text-destructive' : 'text-muted-foreground'}>
                {h.isClosed ? 'Closed' : `${h.openTime} - ${h.closeTime}`}
              </span>
            )}
          </div>
        ))}
        {editing && <Button onClick={onSave} loading={loading} variant="secondary" className="w-full mt-2">Modify Schedule</Button>}
      </CardContent>
    </Card>
  );
}

export function StaffManagementCard({ staff }: {
  staff: { id: string; role: string; isActive: boolean; userName: string; userEmail: string }[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Staff Management</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {staff.map((s) => (
          <div key={s.id} className="flex items-center justify-between text-sm py-1 border-b border-border last:border-0">
            <div>
              <div className="font-medium">{s.userName}</div>
              <div className="text-xs text-muted-foreground">{s.role}</div>
            </div>
            <Badge variant={s.isActive ? 'secondary' : 'outline'}>
              {s.isActive ? 'ACTIVE' : 'INACTIVE'}
            </Badge>
          </div>
        ))}
        {staff.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No staff members</p>}
      </CardContent>
    </Card>
  );
}

export function AppPreferencesCard({ smsEnabled, autoSyncEnabled, theme, onToggle, editable, loading }: {
  smsEnabled: boolean;
  autoSyncEnabled: boolean;
  theme: string;
  onToggle: (key: string, value: boolean | string) => void;
  editable: boolean;
  loading?: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>App Preferences</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="clinic-sms-enabled">SMS Notifications</Label>
            <div className="text-xs text-muted-foreground">Send automatic appointment reminders to patients.</div>
          </div>
          <Switch id="clinic-sms-enabled" checked={smsEnabled} onCheckedChange={(v) => onToggle('smsEnabled', v)} disabled={!editable || loading} />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="clinic-auto-sync">Automated Sync</Label>
            <div className="text-xs text-muted-foreground">Keep local patient charts in sync with the cloud.</div>
          </div>
          <Switch id="clinic-auto-sync" checked={autoSyncEnabled} onCheckedChange={(v) => onToggle('autoSyncEnabled', v)} disabled={!editable || loading} />
        </div>

        <FormField>
          <p id="clinic-theme-label" className="text-sm font-medium">Display Theme</p>
          <Tabs value={theme} onValueChange={(v) => onToggle('theme', v)}>
            <TabsList className="w-full" aria-labelledby="clinic-theme-label">
              <TabsTrigger value="light" className="flex-1" disabled={!editable || loading}>Light</TabsTrigger>
              <TabsTrigger value="dark" className="flex-1" disabled={!editable || loading}>Dark</TabsTrigger>
            </TabsList>
          </Tabs>
        </FormField>
      </CardContent>
    </Card>
  );
}

export function DeactivateClinicCard({ onDeactivate, loading }: { onDeactivate: () => void; loading?: boolean }) {
  return (
    <Card className="border-destructive/30">
      <CardHeader>
        <CardTitle className="text-destructive">Account Deactivation</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground mb-3">
          Temporarily disable clinic operations and user access.
        </p>
        <Button variant="outline" className="w-full border-destructive/30 text-destructive hover:bg-destructive/10" onClick={onDeactivate} loading={loading}>
          Deactivate Clinic
        </Button>
      </CardContent>
    </Card>
  );
}
