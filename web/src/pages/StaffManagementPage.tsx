import { useState } from 'react';
import { useStaff } from '@/hooks/useStaff';
import type { StaffMember } from '@/hooks/useStaff';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormField } from '@/components/ui/form-field';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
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

function StaffCard({ member, onEdit, onDeactivate }: { member: StaffMember; onEdit: () => void; onDeactivate: () => void }) {
  const statusVariant =
    member.status === 'ACTIVE' ? 'secondary' :
    member.status === 'ON_LEAVE' ? 'outline' :
    'outline';

  return (
    <Card className="hover:shadow-sm transition-shadow">
      <CardContent className="flex items-center gap-4 py-4">
        <div
          className="h-12 w-12 rounded-full flex items-center justify-center text-white font-bold font-heading text-lg shrink-0"
          style={{ backgroundColor: getAvatarColor(member.userName) }}
        >
          {getInitials(member.userName)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-sm">{member.userName}</div>
          <div className="text-xs text-muted-foreground">
            {member.role}{member.specialty ? ` / ${member.specialty}` : ''}
          </div>
        </div>
        <Badge variant={statusVariant} className="shrink-0">
          {member.status.replace('_', ' ')}
        </Badge>
        <div className="flex gap-1 shrink-0">
          <Button variant="secondary" size="xs" onClick={onEdit}>Edit</Button>
          <Button variant="outline" size="xs" className="border-destructive/30 text-destructive hover:bg-destructive/10" onClick={onDeactivate}>
            {member.status === 'ACTIVE' ? 'Deact' : 'Reactivate'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function AddEditDialog({ open, member, onClose, onSave }: {
  open: boolean;
  member?: StaffMember;
  onClose: () => void;
  onSave: (data: { userId?: string; role: string; specialty: string; status?: string }) => void;
}) {
  const isEdit = !!member;
  const [userId, setUserId] = useState('');
  const [role, setRole] = useState(member?.role || '');
  const [specialty, setSpecialty] = useState(member?.specialty || '');

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Staff' : 'Add Staff Member'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          {!isEdit && (
            <FormField>
              <Label>User ID</Label>
              <Input value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="UUID del usuario" />
            </FormField>
          )}
          <FormField>
            <Label>Role</Label>
            <Input value={role} onChange={(e) => setRole(e.target.value)} placeholder="SENIOR_DENTIST, HYGIENIST..." />
          </FormField>
          <FormField>
            <Label>Specialty</Label>
            <Input value={specialty} onChange={(e) => setSpecialty(e.target.value)} placeholder="ORTHODONTIST, ENDODONTIST..." />
          </FormField>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => { onSave({ userId, role, specialty }); onClose(); }}>
            {isEdit ? 'Save' : 'Add'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DeactivateDialog({ open, memberName, onClose, onConfirm }: {
  open: boolean; memberName: string; onClose: () => void; onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Deactivate Staff Member</DialogTitle>
          <DialogDescription>
            Are you sure you want to deactivate {memberName}? This member will lose access to the system.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button variant="destructive" onClick={() => { onConfirm(); onClose(); }}>Deactivate</Button>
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

  const { staff, loading, error, create, update } = useStaff({
    status: statusFilter,
    search: search || undefined,
  });

  const handleAdd = (data: { userId?: string; role: string; specialty: string }) => {
    create({ userId: data.userId || '', role: data.role, specialty: data.specialty || undefined });
  };

  const handleUpdate = (data: { role: string; specialty: string }) => {
    if (!editingMember) return;
    update(editingMember.id, { role: data.role, specialty: data.specialty || undefined });
  };

  const handleDeactivateClick = (member: StaffMember) => {
    if (member.status === 'ACTIVE') {
      setDeactivateTarget(member);
    } else {
      update(member.id, { status: 'ACTIVE' });
    }
  };

  const handleDeactivateConfirm = () => {
    if (deactivateTarget) {
      update(deactivateTarget.id, { status: 'INACTIVE' });
      setDeactivateTarget(null);
    }
  };

  const activeTab = !statusFilter ? 'ALL' : statusFilter;

  return (
    <div className="min-h-svh bg-background">
      <div className="max-w-3xl mx-auto p-4 md:p-6">
        <Button variant="link" onClick={() => { if (window.history.length > 1) navigate(-1); else navigate('/dashboard'); }} className="mb-4 inline-block px-0">← Back</Button>
        <PageHeader
          title="Staff Management"
          description="Manage your clinic team"
          action={<Button onClick={() => setShowAddDialog(true)}><UserCog className="size-4" /> Add Member</Button>}
        />

        <div className="flex gap-3 mb-4">
          <SearchInput containerClassName="flex-1" placeholder="Search staff..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <FilterTabs
            options={STAFF_FILTER_OPTIONS}
            value={activeTab}
            onChange={(v) => setStatusFilter(v === 'ALL' ? undefined : v)}
          />
        </div>

        {loading && staff.length === 0 && <CardListSkeleton count={3} />}
        {error && <ErrorAlert message="Error loading staff" />}

        <div className="space-y-2">
          {!error && (
            <>
              {staff.map((m) => (
                <StaffCard
                  key={m.id}
                  member={m}
                  onEdit={() => setEditingMember(m)}
                  onDeactivate={() => handleDeactivateClick(m)}
                />
              ))}
              {!loading && staff.length === 0 && <EmptyState message="No staff members found" />}
            </>
          )}
        </div>
      </div>

      <AddEditDialog open={showAddDialog} onClose={() => setShowAddDialog(false)} onSave={handleAdd} />
      <AddEditDialog open={!!editingMember} member={editingMember} onClose={() => setEditingMember(undefined)} onSave={handleUpdate} />
      <DeactivateDialog
        open={!!deactivateTarget}
        memberName={deactivateTarget?.userName || ''}
        onClose={() => setDeactivateTarget(null)}
        onConfirm={handleDeactivateConfirm}
      />
    </div>
  );
}
