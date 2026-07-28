import { useState } from 'react';
import { useClinicSettings } from '@/hooks/useClinicSettings';
import type { BusinessHour } from '@/hooks/useClinicSettings';
import {
  AdminProfileCard,
  BusinessHoursCard,
  StaffManagementCard,
  AppPreferencesCard,
  DeactivateClinicCard,
} from '@/components/clinic-settings/ClinicSettingsCards';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorAlert } from '@/components/shared/ErrorAlert';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';

export default function ClinicSettingsPage() {
  const {
    settings,
    loading,
    error,
    savingClinic: saving,
    savingHours,
    updateClinic,
    updateBusinessHours,
    updatePreferences,
    deactivate: deactivateClinic,
  } = useClinicSettings();
  const [editingHours, setEditingHours] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profile, setProfile] = useState<Record<string, string>>({});
  const [hours, setHours] = useState<BusinessHour[]>([]);
  const [showDeactivateDialog, setShowDeactivateDialog] = useState(false);
  const [actionError, setActionError] = useState('');

  const clinic = settings;
  const hasData = !!clinic;

  const initProfile = () => {
    if (!clinic) return;
    setProfile({ name: clinic.name, address: clinic.address || '', city: clinic.city || '', state: clinic.state || '', zipCode: clinic.zipCode || '', phone: clinic.phone || '', email: clinic.email || '', website: clinic.website || '' });
    setEditingProfile(true);
  };

  const handleProfileChange = (field: string, value: string) => setProfile((p) => ({ ...p, [field]: value }));
  const handleProfileSave = async () => {
    setActionError('');
    try {
      await updateClinic(profile);
      setEditingProfile(false);
    } catch {
      setActionError('No se pudo guardar el perfil de la clínica.');
    }
  };

  const initHours = () => { if (!clinic) return; setHours(clinic.businessHours.map((h) => ({ ...h }))); setEditingHours(true); };
  const handleHoursChange = (idx: number, field: string, value: string | boolean) => {
    setHours((h) => h.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  };
  const handleHoursSave = async () => {
    setActionError('');
    try {
      await updateBusinessHours(hours.map((h) => ({
        dayOfWeek: h.dayOfWeek,
        openTime: h.openTime,
        closeTime: h.closeTime,
        isClosed: h.isClosed,
      })));
      setEditingHours(false);
    } catch {
      setActionError('No se pudo guardar el horario de la clínica.');
    }
  };

  const handlePrefToggle = async (key: string, value: boolean | string) => {
    setActionError('');
    try {
      await updatePreferences({ [key]: value });
    } catch {
      setActionError('No se pudo actualizar la preferencia.');
    }
  };

  const handleDeactivate = () => deactivateClinic();

  return (
    <div className="min-h-svh bg-background p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-2xl font-heading font-bold text-foreground mb-1">Clinic Settings</h1>
        <p className="text-sm text-muted-foreground mb-6">Manage your practice information, staff members, and system preferences.</p>
        {actionError && <ErrorAlert error={actionError} className="mb-4" />}

        {error && !hasData && <div className="flex items-center justify-center py-16 text-destructive">Error loading settings</div>}

        {loading && !hasData ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-64 rounded-2xl" />)}
          </div>
        ) : !hasData && !loading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">No clinic configured</div>
        ) : clinic ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-4">
              <AdminProfileCard
                {...clinic}
                editing={editingProfile}
                onChange={handleProfileChange}
                onSave={handleProfileSave}
                loading={saving}
              />
              {!editingProfile && (
                <Button variant="link" onClick={initProfile} className="w-full">Edit Profile</Button>
              )}
            </div>
            <div className="space-y-4">
              <BusinessHoursCard
                hours={editingHours ? hours : clinic.businessHours}
                editing={editingHours}
                onChange={handleHoursChange}
                onSave={handleHoursSave}
                loading={savingHours}
              />
              {!editingHours && (
                <Button variant="link" onClick={initHours} className="w-full">Modify Schedule</Button>
              )}
              <StaffManagementCard staff={clinic.staffMembers} />
            </div>
            <div className="space-y-4">
              <AppPreferencesCard
                smsEnabled={clinic.smsEnabled}
                autoSyncEnabled={clinic.autoSyncEnabled}
                theme={clinic.theme}
                onToggle={handlePrefToggle}
              />
              <DeactivateClinicCard onDeactivate={() => setShowDeactivateDialog(true)} />
            </div>
          </div>
        ) : null}
      </div>

      <ConfirmDialog
        open={showDeactivateDialog}
        title="Deactivate Clinic"
        description="Are you sure you want to deactivate the clinic? This will disable all user access."
        confirmLabel="Deactivate Clinic"
        errorMessage="No se pudo desactivar la clínica."
        variant="destructive"
        onClose={() => setShowDeactivateDialog(false)}
        onConfirm={handleDeactivate}
      />
    </div>
  );
}
