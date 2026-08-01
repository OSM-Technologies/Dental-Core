import { useState } from 'react';
import { useStaff } from '@/hooks/useStaff';
import type { StaffMember } from '@/hooks/useStaff';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormField, FormMessage } from '@/components/ui/form-field';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { useNavigate } from 'react-router-dom';
import { UserCog } from 'lucide-react';
import { getAvatarColor, getInitials } from '@/lib/avatar';
import { CardListSkeleton } from '@/components/shared/CardListSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { SearchInput } from '@/components/shared/SearchInput';
import { ErrorAlert } from '@/components/shared/ErrorAlert';
import { FilterTabs } from '@/components/shared/FilterTabs';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { hasPermission } from '@/lib/auth';

function StaffCard({
  member,
  onEdit,
  onDeactivate,
  canUpdate,
  canDeactivate,
  pending,
}: {
  member: StaffMember;
  onEdit: () => void;
  onDeactivate: () => void;
  canUpdate: boolean;
  canDeactivate: boolean;
  pending: boolean;
}) {
  const statusVariant =
    member.status === 'ACTIVE' ? 'secondary' :
    member.status === 'ON_LEAVE' ? 'outline' :
    'outline';

  return (
    <Card className="hover:shadow-sm transition-shadow">
      <CardContent className="flex flex-col items-stretch gap-3 py-4 sm:flex-row sm:items-center sm:gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="h-12 w-12 rounded-full flex items-center justify-center text-white font-bold font-heading text-lg shrink-0"
            style={{ backgroundColor: getAvatarColor(member.userName) }}
          >
            {getInitials(member.userName)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-semibold text-sm">{member.userName}</div>
            <div className="break-words text-xs text-muted-foreground">
              {member.role}{member.specialty ? ` / ${member.specialty}` : ''}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1 sm:ml-auto sm:shrink-0 sm:justify-end">
          <Badge variant={statusVariant}>
            {member.status.replace('_', ' ')}
          </Badge>
          {canUpdate && <Button variant="secondary" size="xs" onClick={onEdit} disabled={pending}>Edit</Button>}
          {canDeactivate && (
            <Button variant="outline" size="xs" className="border-destructive/30 text-destructive hover:bg-destructive/10" onClick={onDeactivate} disabled={pending}>
              {pending ? 'Procesando...' : member.status === 'ACTIVE' ? 'Deact' : 'Reactivate'}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

interface AddEditDialogProps {
  open: boolean;
  member?: StaffMember;
  onClose: () => void;
  onSave: (data: { userId?: string; role: string; specialty: string; status?: string }) => Promise<unknown> | unknown;
}

function AddEditDialog(props: AddEditDialogProps) {
  if (!props.open) return null;
  return <AddEditDialogContent {...props} />;
}

function AddEditDialogContent({ member, onClose, onSave }: AddEditDialogProps) {
  const isEdit = !!member;
  const [userId, setUserId] = useState('');
  const [role, setRole] = useState(member?.role || '');
  const [specialty, setSpecialty] = useState(member?.specialty || '');
  const [errors, setErrors] = useState<{ userId?: string; role?: string }>({});
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleClose = () => {
    if (!saving) onClose();
  };

  const handleSave = async () => {
    const nextErrors: { userId?: string; role?: string } = {};
    if (!isEdit && !userId.trim()) nextErrors.userId = 'El ID de usuario es obligatorio.';
    if (!role.trim()) nextErrors.role = 'El rol es obligatorio.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || saving) return;

    setSaving(true);
    setSaveError('');
    try {
      await onSave({
        userId: isEdit ? member?.userId : userId.trim(),
        role: role.trim(),
        specialty: specialty.trim(),
      });
      onClose();
    } catch {
      setSaveError('No se pudo guardar el miembro del personal.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen) handleClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Staff' : 'Add Staff Member'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          {!isEdit && (
            <FormField data-invalid={!!errors.userId}>
              <Label htmlFor="staff-user-id">User ID</Label>
              <Input
                id="staff-user-id"
                value={userId}
                onChange={(event) => setUserId(event.target.value)}
                placeholder="UUID del usuario"
                aria-invalid={!!errors.userId}
                aria-describedby={errors.userId ? 'staff-user-id-error' : undefined}
                disabled={saving}
              />
              {errors.userId && <FormMessage id="staff-user-id-error">{errors.userId}</FormMessage>}
            </FormField>
          )}
          <FormField data-invalid={!!errors.role}>
            <Label htmlFor="staff-role">Role</Label>
            <Input
              id="staff-role"
              value={role}
              onChange={(event) => setRole(event.target.value)}
              placeholder="SENIOR_DENTIST, HYGIENIST..."
              aria-invalid={!!errors.role}
              aria-describedby={errors.role ? 'staff-role-error' : undefined}
              disabled={saving}
            />
            {errors.role && <FormMessage id="staff-role-error">{errors.role}</FormMessage>}
          </FormField>
          <FormField>
            <Label htmlFor="staff-specialty">Specialty</Label>
            <Input
              id="staff-specialty"
              value={specialty}
              onChange={(event) => setSpecialty(event.target.value)}
              placeholder="ORTHODONTIST, ENDODONTIST..."
              disabled={saving}
            />
          </FormField>
          {saveError && <FormMessage role="alert">{saveError}</FormMessage>}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={handleClose} disabled={saving}>Cancel</Button>
          <Button type="button" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Save' : 'Add'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const STAFF_FILTER_OPTIONS = [
  { value: 'ALL', label: 'All' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'ON_LEAVE', label: 'On Leave' },
];

export default function StaffManagementPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | undefined>();
  const [editingMember, setEditingMember] = useState<StaffMember | undefined>();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [deactivateTarget, setDeactivateTarget] = useState<StaffMember | null>(null);
  const [reactivatingId, setReactivatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  const { staff, loading, error, create, update, deactivate } = useStaff({
    status: statusFilter,
    search: search || undefined,
  });
  const canCreate = hasPermission('staff.create');
  const canUpdate = hasPermission('staff.update');
  const canDeactivate = hasPermission('staff.deactivate');

  const handleAdd = (data: { userId?: string; role: string; specialty: string }) =>
    create({ userId: data.userId || '', role: data.role, specialty: data.specialty || undefined });

  const handleUpdate = (data: { role: string; specialty: string }) => {
    if (!editingMember) return;
    return update(editingMember.id, { role: data.role, specialty: data.specialty || undefined });
  };

  const handleDeactivateClick = async (member: StaffMember) => {
    if (member.status === 'ACTIVE') {
      setDeactivateTarget(member);
      return;
    }
    if (!canUpdate || reactivatingId) return;

    setReactivatingId(member.id);
    setActionError('');
    try {
      await update(member.id, { status: 'ACTIVE' });
    } catch {
      setActionError('No se pudo reactivar el miembro del personal.');
    } finally {
      setReactivatingId(null);
    }
  };

  const handleDeactivateConfirm = () => {
    if (!deactivateTarget) return;
    return deactivate(deactivateTarget.id);
  };

  const activeTab = !statusFilter ? 'ALL' : statusFilter;

  return (
    <div className="min-h-svh bg-background">
      <div className="max-w-3xl mx-auto p-4 md:p-6">
        <Button variant="link" onClick={() => { if (window.history.length > 1) navigate(-1); else navigate('/dashboard'); }} className="mb-4 inline-block px-0">← Back</Button>
        <PageHeader
          title="Staff Management"
          description="Manage your clinic team"
          action={canCreate ? <Button onClick={() => setShowAddDialog(true)}><UserCog data-icon="inline-start" /> Add Member</Button> : undefined}
        />

        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <SearchInput containerClassName="flex-1" placeholder="Search staff..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <FilterTabs
            options={STAFF_FILTER_OPTIONS}
            value={activeTab}
            onChange={(v) => setStatusFilter(v === 'ALL' ? undefined : v)}
          />
        </div>

        {loading && staff.length === 0 && <CardListSkeleton count={3} />}
        {error && <ErrorAlert message="Error loading staff" />}
        {actionError && <ErrorAlert message={actionError} />}

        <div className="space-y-2">
          {!error && (
            <>
              {staff.map((m) => (
                <StaffCard
                  key={m.id}
                  member={m}
                  onEdit={() => setEditingMember(m)}
                  onDeactivate={() => handleDeactivateClick(m)}
                  canUpdate={canUpdate}
                  canDeactivate={m.status === 'ACTIVE' ? canDeactivate : canUpdate}
                  pending={reactivatingId === m.id}
                />
              ))}
              {!loading && staff.length === 0 && <EmptyState message="No staff members found" />}
            </>
          )}
        </div>
      </div>

      {canCreate && <AddEditDialog open={showAddDialog} onClose={() => setShowAddDialog(false)} onSave={handleAdd} />}
      {canUpdate && <AddEditDialog open={!!editingMember} member={editingMember} onClose={() => setEditingMember(undefined)} onSave={handleUpdate} />}
      <ConfirmDialog
        open={!!deactivateTarget}
        title="Deactivate Staff Member"
        description={`Are you sure you want to deactivate ${deactivateTarget?.userName || ''}? This member will lose access to the system.`}
        confirmLabel="Deactivate"
        errorMessage="No se pudo desactivar el miembro del personal."
        variant="destructive"
        onClose={() => setDeactivateTarget(null)}
        onConfirm={handleDeactivateConfirm}
      />
    </div>
  );
}
