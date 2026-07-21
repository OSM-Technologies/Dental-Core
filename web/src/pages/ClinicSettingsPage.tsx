import { useState } from 'react';
import { useQuery, useMutation } from '@apollo/client/react';
import {
  CLINIC_SETTINGS_QUERY,
  UPDATE_CLINIC_MUTATION,
  UPDATE_HOURS_MUTATION,
  UPDATE_PREFERENCES_MUTATION,
  DEACTIVATE_CLINIC_MUTATION,
} from '@/hooks/useClinicSettings';
import {
  AdminProfileCard,
  BusinessHoursCard,
  StaffManagementCard,
  AppPreferencesCard,
  DeactivateClinicCard,
} from '@/components/clinic-settings/ClinicSettingsCards';

interface BusinessHour {
  id: string;
  dayOfWeek: number;
  openTime: string;
  closeTime: string;
  isClosed: boolean;
}

interface StaffMember {
  id: string;
  role: string;
  isActive: boolean;
  userId: string;
  userName: string;
  userEmail: string;
}

interface ClinicSettings {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  logoUrl: string | null;
  timezone: string | null;
  smsEnabled: boolean;
  autoSyncEnabled: boolean;
  theme: string;
  isActive: boolean;
  businessHours: BusinessHour[];
  staffMembers: StaffMember[];
}

interface ClinicSettingsData {
  clinicSettings: ClinicSettings;
}

export default function ClinicSettingsPage() {
  const { data, loading, error, refetch } = useQuery<ClinicSettingsData>(CLINIC_SETTINGS_QUERY);
  const [editingHours, setEditingHours] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profile, setProfile] = useState<Record<string, string>>({});
  const [hours, setHours] = useState<BusinessHour[]>([]);

  const [updateClinic, { loading: saving }] = useMutation(UPDATE_CLINIC_MUTATION, { onCompleted: () => refetch() });
  const [updateHours, { loading: savingHours }] = useMutation(UPDATE_HOURS_MUTATION, { onCompleted: () => refetch() });
  const [updatePrefs] = useMutation(UPDATE_PREFERENCES_MUTATION, { onCompleted: () => refetch() });
  const [deactivate] = useMutation(DEACTIVATE_CLINIC_MUTATION, { onCompleted: () => refetch() });

  if (loading) return <div className="flex items-center justify-center min-h-svh text-[rgba(29,43,46,0.70)]">Loading...</div>;
  if (error) return <div className="flex items-center justify-center min-h-svh text-red-500">Error loading settings</div>;
  if (!data?.clinicSettings) return <div className="flex items-center justify-center min-h-svh text-[rgba(29,43,46,0.70)]">No clinic configured</div>;

  const clinic = data.clinicSettings;

  const initProfile = () => {
    setProfile({ name: clinic.name, address: clinic.address || '', city: clinic.city || '', state: clinic.state || '', zipCode: clinic.zipCode || '', phone: clinic.phone || '', email: clinic.email || '', website: clinic.website || '' });
    setEditingProfile(true);
  };

  const handleProfileChange = (field: string, value: string) => setProfile((p) => ({ ...p, [field]: value }));
  const handleProfileSave = () => { updateClinic({ variables: { input: profile } }); setEditingProfile(false); };

  const initHours = () => { setHours(clinic.businessHours.map((h: BusinessHour) => ({ ...h }))); setEditingHours(true); };
  const handleHoursChange = (idx: number, field: string, value: string | boolean) => {
    setHours((h) => h.map((item: BusinessHour, i: number) => i === idx ? { ...item, [field]: value } : item));
  };
  const handleHoursSave = () => { updateHours({ variables: { input: hours.map((h: BusinessHour) => ({ dayOfWeek: h.dayOfWeek, openTime: h.openTime, closeTime: h.closeTime, isClosed: h.isClosed })) } }); setEditingHours(false); };

  const handlePrefToggle = (key: string, value: boolean | string) => updatePrefs({ variables: { input: { [key]: value } } });

  const handleDeactivate = () => {
    if (confirm('Are you sure you want to deactivate the clinic? This will disable all user access.')) {
      deactivate();
    }
  };

  return (
    <div className="min-h-svh bg-[#F5F7F8] p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-2xl font-heading font-bold text-[#1D2B2E] mb-1">Clinic Settings</h1>
        <p className="text-sm text-[rgba(29,43,46,0.70)] mb-6">Manage your practice information, staff members, and system preferences.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Column 1: Profile */}
          <div className="space-y-4">
            <AdminProfileCard
              {...clinic}
              editing={editingProfile}
              onChange={handleProfileChange}
              onSave={handleProfileSave}
              loading={saving}
            />
            {!editingProfile && (
              <button onClick={initProfile} className="w-full text-center text-sm text-[#4FC3F7] hover:underline py-2">Edit Profile</button>
            )}
          </div>

          {/* Column 2: Hours + Staff */}
          <div className="space-y-4">
            <BusinessHoursCard
              hours={editingHours ? hours : clinic.businessHours}
              editing={editingHours}
              onChange={handleHoursChange}
              onSave={handleHoursSave}
              loading={savingHours}
            />
            {!editingHours && (
              <button onClick={initHours} className="w-full text-center text-sm text-[#4FC3F7] hover:underline py-2">Modify Schedule</button>
            )}
            <StaffManagementCard staff={clinic.staffMembers} />
          </div>

          {/* Column 3: Preferences + Deactivate */}
          <div className="space-y-4">
            <AppPreferencesCard
              smsEnabled={clinic.smsEnabled}
              autoSyncEnabled={clinic.autoSyncEnabled}
              theme={clinic.theme}
              onToggle={handlePrefToggle}
            />
            <DeactivateClinicCard onDeactivate={handleDeactivate} />
          </div>
        </div>
      </div>
    </div>
  );
}
