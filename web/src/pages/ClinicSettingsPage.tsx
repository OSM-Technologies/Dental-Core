import { useState } from 'react';
import { useClinicSettings } from '@/hooks/useClinicSettings';
import type {
  BusinessHour,
  ClinicProfileUpdateInput,
} from '@/hooks/useClinicSettings';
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
import { hasPermission } from '@/lib/auth';

export default function ClinicSettingsPage() {
  const {
    settings,
    loading,
    error,
    savingClinic: saving,
    savingHours,
    savingPreferences,
    updateClinic,
    updateBusinessHours,
    updatePreferences,
    deactivate: deactivateClinic,
  } = useClinicSettings();
  const [editingHours, setEditingHours] = useState(false);
  const [profile, setProfile] = useState<ClinicProfileUpdateInput | null>(null);
  const [hours, setHours] = useState<BusinessHour[]>([]);
  const [showDeactivateDialog, setShowDeactivateDialog] = useState(false);
  const [actionError, setActionError] = useState('');

  const clinic = settings;
  const hasData = !!clinic;
  const editingProfile = profile !== null;
  const canUpdateProfile = hasPermission('clinic_settings.update');
  const canUpdateHours = hasPermission('clinic_settings.business_hours.update');
  const canUpdatePreferences = hasPermission('clinic_settings.preferences.update');
  const canDeactivate = hasPermission('clinic_settings.deactivate');

  const initProfile = () => {
    if (!clinic) return;
    setProfile({ name: clinic.name, address: clinic.address || '', city: clinic.city || '', state: clinic.state || '', zipCode: clinic.zipCode || '', phone: clinic.phone || '', email: clinic.email || '', website: clinic.website || '' });
  };

  const handleProfileChange = (field: string, value: string) => {
    setProfile((current) => current ? { ...current, [field]: value } : current);
  };
  const handleProfileSave = async () => {
    if (!profile) return;
    setActionError('');
    try {
      await updateClinic(profile);
      setProfile(null);
    } catch {
      setActionError('No se pudo guardar el perfil de la clínica.');
    }
  };
  const handleProfileCancel = () => {
    setProfile(null);
    setActionError('');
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
                {...(profile || {})}
                editing={editingProfile}
                onChange={handleProfileChange}
                onSave={handleProfileSave}
                onCancel={handleProfileCancel}
                loading={saving}
              />
              {canUpdateProfile && !editingProfile && (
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
              {canUpdateHours && !editingHours && (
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
                editable={canUpdatePreferences}
                loading={savingPreferences}
              />
              {canDeactivate && <DeactivateClinicCard onDeactivate={() => setShowDeactivateDialog(true)} />}
            </div>
          </div>
        ) : null}
      </div>

      {canDeactivate && (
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
      )}
    </div>
  );
}
