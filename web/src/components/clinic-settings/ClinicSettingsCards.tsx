import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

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
  loading?: boolean;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function AdminProfileCard({ name, address, city, state, zipCode, phone, email, website, editing, onChange, onSave, loading }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Clinic Profile</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-12 w-12 rounded-full bg-[#4DB6AC] flex items-center justify-center text-[#1D2B2E] font-bold font-heading text-lg">
            {name?.charAt(0) || 'D'}
          </div>
          <div>
            <div className="font-semibold text-sm">{name || 'DentalCore'}</div>
            <div className="text-xs text-[rgba(29,43,46,0.70)]">CHIEF ADMINISTRATOR</div>
          </div>
        </div>

        {editing ? (
          <>
            <div>
              <Label>Clinic Name</Label>
              <Input value={name} onChange={(e) => onChange('name', e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Address</Label>
                <Input value={address || ''} onChange={(e) => onChange('address', e.target.value)} />
              </div>
              <div>
                <Label>City</Label>
                <Input value={city || ''} onChange={(e) => onChange('city', e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>State</Label>
                <Input value={state || ''} onChange={(e) => onChange('state', e.target.value)} />
              </div>
              <div>
                <Label>ZIP</Label>
                <Input value={zipCode || ''} onChange={(e) => onChange('zipCode', e.target.value)} />
              </div>
            </div>
            <div>
              <Label>Phone</Label>
              <Input value={phone || ''} onChange={(e) => onChange('phone', e.target.value)} />
            </div>
            <div>
              <Label>Email</Label>
              <Input value={email || ''} onChange={(e) => onChange('email', e.target.value)} />
            </div>
            <Button onClick={onSave} loading={loading} className="w-full">Save Changes</Button>
          </>
        ) : (
          <div className="space-y-2 text-sm">
            {address && <div className="flex items-start gap-2"><span className="text-[rgba(29,43,46,0.70)] w-16 shrink-0">Address</span><span>{address}{city ? `, ${city}` : ''}</span></div>}
            {phone && <div className="flex gap-2"><span className="text-[rgba(29,43,46,0.70)] w-16 shrink-0">Phone</span><span>{phone}</span></div>}
            {email && <div className="flex gap-2"><span className="text-[rgba(29,43,46,0.70)] w-16 shrink-0">Email</span><span>{email}</span></div>}
            {website && <div className="flex gap-2"><span className="text-[rgba(29,43,46,0.70)] w-16 shrink-0">Web</span><span>{website}</span></div>}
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
                <button onClick={() => onChange(i, 'isClosed', false)} className="text-red-500 text-xs">Closed — tap to set hours</button>
              ) : (
                <div className="flex items-center gap-2">
                  <Input className="w-20 text-center text-xs h-7" value={h.openTime} onChange={(e) => onChange(i, 'openTime', e.target.value)} />
                  <span className="text-xs text-[rgba(29,43,46,0.70)]">to</span>
                  <Input className="w-20 text-center text-xs h-7" value={h.closeTime} onChange={(e) => onChange(i, 'closeTime', e.target.value)} />
                  <button onClick={() => onChange(i, 'isClosed', true)} className="text-xs text-[rgba(29,43,46,0.70)] hover:text-red-500">×</button>
                </div>
              )
            ) : (
              <span className={h.isClosed ? 'text-red-500' : 'text-[rgba(29,43,46,0.70)]'}>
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

export function StaffManagementCard({ staff, onAdd, onRemove }: {
  staff: { id: string; role: string; isActive: boolean; userName: string; userEmail: string }[];
  onAdd?: () => void;
  onRemove?: (id: string) => void;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Staff Management</CardTitle>
        <Button variant="outline" className="text-xs h-7 px-2" onClick={onAdd}>Add Member</Button>
      </CardHeader>
      <CardContent className="space-y-2">
        {staff.map((s) => (
          <div key={s.id} className="flex items-center justify-between text-sm py-1 border-b border-[rgba(29,43,46,0.08)] last:border-0">
            <div>
              <div className="font-medium">{s.userName}</div>
              <div className="text-xs text-[rgba(29,43,46,0.70)]">{s.role}</div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${s.isActive ? 'bg-[#E6F5F3] text-[#4DB6AC]' : 'bg-gray-100 text-gray-400'}`}>
                {s.isActive ? 'ACTIVE' : 'INACTIVE'}
              </span>
              {onRemove && (
                <button onClick={() => onRemove(s.id)} className="text-xs text-red-500 hover:text-red-700">Remove</button>
              )}
            </div>
          </div>
        ))}
        {staff.length === 0 && <p className="text-sm text-[rgba(29,43,46,0.70)] text-center py-4">No staff members</p>}
      </CardContent>
    </Card>
  );
}

export function AppPreferencesCard({ smsEnabled, autoSyncEnabled, theme, onToggle }: {
  smsEnabled: boolean;
  autoSyncEnabled: boolean;
  theme: string;
  onToggle: (key: string, value: boolean | string) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>App Preferences</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium">SMS Notifications</div>
            <div className="text-xs text-[rgba(29,43,46,0.70)]">Send automatic appointment reminders to patients.</div>
          </div>
          <button
            onClick={() => onToggle('smsEnabled', !smsEnabled)}
            className={`w-10 h-6 rounded-full transition-colors ${smsEnabled ? 'bg-[#4DB6AC]' : 'bg-gray-300'} relative`}
          >
            <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${smsEnabled ? 'left-5' : 'left-1'}`} />
          </button>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium">Automated Sync</div>
            <div className="text-xs text-[rgba(29,43,46,0.70)]">Keep local patient charts in sync with the cloud.</div>
          </div>
          <button
            onClick={() => onToggle('autoSyncEnabled', !autoSyncEnabled)}
            className={`w-10 h-6 rounded-full transition-colors ${autoSyncEnabled ? 'bg-[#4DB6AC]' : 'bg-gray-300'} relative`}
          >
            <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${autoSyncEnabled ? 'left-5' : 'left-1'}`} />
          </button>
        </div>

        <div>
          <div className="text-sm font-medium mb-2">Display Theme</div>
          <div className="flex gap-2">
            <button
              onClick={() => onToggle('theme', 'light')}
              className={`flex-1 py-2 rounded-[10px] text-sm font-medium border transition-colors ${
                theme === 'light' ? 'bg-[#EAF8FE] border-[#4FC3F7] text-[#1D2B2E]' : 'border-[rgba(29,43,46,0.16)] text-[rgba(29,43,46,0.70)]'
              }`}
            >
              ☀️ Light
            </button>
            <button
              onClick={() => onToggle('theme', 'dark')}
              className={`flex-1 py-2 rounded-[10px] text-sm font-medium border transition-colors ${
                theme === 'dark' ? 'bg-[#1D2B2E] border-[#1D2B2E] text-white' : 'border-[rgba(29,43,46,0.16)] text-[rgba(29,43,46,0.70)]'
              }`}
            >
              🌙 Dark
            </button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function DeactivateClinicCard({ onDeactivate, loading }: { onDeactivate: () => void; loading?: boolean }) {
  return (
    <Card className="border-red-200">
      <CardHeader>
        <CardTitle className="text-red-500">Account Deactivation</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-[rgba(29,43,46,0.70)] mb-3">
          Temporarily disable clinic operations and user access.
        </p>
        <Button variant="outline" className="w-full border-red-300 text-red-500 hover:bg-red-50" onClick={onDeactivate} loading={loading}>
          Deactivate Clinic
        </Button>
      </CardContent>
    </Card>
  );
}
