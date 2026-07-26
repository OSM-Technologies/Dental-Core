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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';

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

  if (loading) {
    return (
      <div className="min-h-svh bg-background p-4 md:p-6">
        <div className="max-w-6xl mx-auto space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-96" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-64 rounded-2xl" />)}
          </div>
        </div>
      </div>
    );
  }

  if (error) return <div className="flex items-center justify-center min-h-svh text-destructive">Error loading settings</div>;
  if (!settings) return <div className="flex items-center justify-center min-h-svh text-muted-foreground">No clinic configured</div>;

  const clinic = settings;

  const initProfile = () => {
    setProfile({ name: clinic.name, address: clinic.address || '', city: clinic.city || '', state: clinic.state || '', zipCode: clinic.zipCode || '', phone: clinic.phone || '', email: clinic.email || '', website: clinic.website || '' });
    setEditingProfile(true);
  };

  const handleProfileChange = (field: string, value: string) => setProfile((p) => ({ ...p, [field]: value }));
  const handleProfileSave = () => { updateClinic(profile); setEditingProfile(false); };

  const initHours = () => { setHours(clinic.businessHours.map((h) => ({ ...h }))); setEditingHours(true); };
  const handleHoursChange = (idx: number, field: string, value: string | boolean) => {
    setHours((h) => h.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  };
  const handleHoursSave = () => { updateBusinessHours(hours.map((h) => ({ dayOfWeek: h.dayOfWeek, openTime: h.openTime, closeTime: h.closeTime, isClosed: h.isClosed }))); setEditingHours(false); };

  const handlePrefToggle = (key: string, value: boolean | string) => updatePreferences({ [key]: value });

  const handleDeactivate = () => {
    deactivateClinic();
    setShowDeactivateDialog(false);
  };

  return (
    <div className="min-h-svh bg-background p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-2xl font-heading font-bold text-foreground mb-1">Clinic Settings</h1>
        <p className="text-sm text-muted-foreground mb-6">Manage your practice information, staff members, and system preferences.</p>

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
      </div>

      <Dialog open={showDeactivateDialog} onOpenChange={(o) => { if (!o) setShowDeactivateDialog(false); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deactivate Clinic</DialogTitle>
            <DialogDescription>
              Are you sure you want to deactivate the clinic? This will disable all user access.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeactivateDialog(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDeactivate}>Deactivate Clinic</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
