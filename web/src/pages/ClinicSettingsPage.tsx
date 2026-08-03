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
} from '@/components/clinic-settings/ClinicSettingsCards';
import { PageHeader } from '@/components/shared/PageHeader';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorAlert } from '@/components/shared/ErrorAlert';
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
  } = useClinicSettings();
  const [editingProfile, setEditingProfile] = useState(false);
  const [editingHours, setEditingHours] = useState(false);
  const [profile, setProfile] = useState<ClinicProfileUpdateInput | null>(null);
  const [hours, setHours] = useState<BusinessHour[]>([]);
  const [actionError, setActionError] = useState('');

  const clinic = settings;
  const hasData = !!clinic;
  const canUpdateProfile = hasPermission('clinic_settings.update');
  const canUpdateHours = hasPermission('clinic_settings.business_hours.update');
  const canUpdatePreferences = hasPermission('clinic_settings.preferences.update');

  const initProfile = () => {
    if (!clinic) return;
    setProfile({
      name: clinic.name,
      address: clinic.address || '',
      city: clinic.city || '',
      state: clinic.state || '',
      zipCode: clinic.zipCode || '',
      phone: clinic.phone || '',
      email: clinic.email || '',
      website: clinic.website || '',
      timezone: clinic.timezone,
      logoUrl: clinic.logoUrl || '',
    });
    setEditingProfile(true);
  };

  const handleProfileChange = (field: string, value: string) => {
    setProfile((current) => current ? { ...current, [field]: value } : current);
  };
  const handleProfileSave = async () => {
    if (!profile) return;
    setActionError('');
    try {
      await updateClinic(profile);
      setEditingProfile(false);
      setProfile(null);
    } catch {
      setActionError('No se pudo guardar el perfil de la clínica.');
    }
  };
  const handleProfileCancel = () => {
    setEditingProfile(false);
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
  const handleHoursCancel = () => {
    setEditingHours(false);
    setHours([]);
    setActionError('');
  };

  const handlePrefToggle = async (key: string, value: boolean | string) => {
    setActionError('');
    try {
      await updatePreferences({ [key]: value });
    } catch {
      setActionError('No se pudo actualizar la preferencia.');
    }
  };

  return (
    <div className="min-h-svh bg-background p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        <PageHeader
          title="Configuración de la clínica"
          description="Administra la información, el personal y las preferencias de la clínica."
        />
        {actionError && <ErrorAlert message={actionError} className="mb-4" />}

        {error && !hasData && <div className="flex items-center justify-center py-16 text-destructive">No se pudo cargar la configuración</div>}

        {loading && !hasData ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Skeleton className="h-64 rounded-2xl lg:col-span-2" />
            <Skeleton className="h-64 rounded-2xl" />
            <Skeleton className="h-64 rounded-2xl" />
            <Skeleton className="h-64 rounded-2xl" />
          </div>
        ) : !hasData && !loading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">No hay una clínica configurada</div>
        ) : clinic ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <AdminProfileCard
                {...clinic}
                {...(profile || {})}
                editing={editingProfile}
                onChange={handleProfileChange}
                onSave={handleProfileSave}
                onCancel={handleProfileCancel}
                onEdit={canUpdateProfile ? initProfile : undefined}
                loading={saving}
              />
            </div>
            <AppPreferencesCard
              smsEnabled={clinic.smsEnabled}
              autoSyncEnabled={clinic.autoSyncEnabled}
              onToggle={handlePrefToggle}
              editable={canUpdatePreferences}
              loading={savingPreferences}
            />
            <BusinessHoursCard
              hours={editingHours ? hours : clinic.businessHours}
              editing={editingHours}
              onChange={handleHoursChange}
              onSave={handleHoursSave}
              onCancel={handleHoursCancel}
              onEdit={canUpdateHours ? initHours : undefined}
              loading={savingHours}
            />
            <StaffManagementCard staff={clinic.staffMembers} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
