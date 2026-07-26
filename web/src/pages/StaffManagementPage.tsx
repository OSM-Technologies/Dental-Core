import { useState } from 'react';
import { useQuery, useMutation } from '@apollo/client/react';
import { STAFF_QUERY, CREATE_STAFF_MUTATION, UPDATE_STAFF_MUTATION } from '@/hooks/useStaff';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormField } from '@/components/ui/form-field';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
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

interface StaffMember {
  id: string; userId: string; userName: string; userEmail: string;
  role: string; specialty?: string; status: string; isActive: boolean;
}

interface StaffQueryResult {
  staff: StaffMember[];
}

const AVATAR_COLORS = ['#4FC3F7', '#4DB6AC', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

function getAvatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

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
          {member?.userName?.split(' ').map((n) => n[0]).join('').slice(0, 2)}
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

const FILTERS = ['ALL', 'ACTIVE', 'INACTIVE', 'ON_LEAVE'] as const;

export default function StaffManagementPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | undefined>();
  const [editingMember, setEditingMember] = useState<StaffMember | undefined>();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [deactivateTarget, setDeactivateTarget] = useState<StaffMember | null>(null);

  const { data, loading, error, refetch } = useQuery<StaffQueryResult>(STAFF_QUERY, {
    variables: { status: statusFilter, role: undefined, search: search || undefined },
  });

  const [createStaff] = useMutation(CREATE_STAFF_MUTATION, { onCompleted: () => refetch() });
  const [updateStaff] = useMutation(UPDATE_STAFF_MUTATION, { onCompleted: () => refetch() });

  const handleAdd = (data: { userId?: string; role: string; specialty: string }) => {
    createStaff({ variables: { input: { userId: data.userId || '', role: data.role, specialty: data.specialty || undefined } } });
  };

  const handleUpdate = (data: { role: string; specialty: string }) => {
    if (!editingMember) return;
    updateStaff({ variables: { id: editingMember.id, input: { role: data.role, specialty: data.specialty || undefined } } });
  };

  const handleDeactivateClick = (member: StaffMember) => {
    if (member.status === 'ACTIVE') {
      setDeactivateTarget(member);
    } else {
      updateStaff({ variables: { id: member.id, input: { status: 'ACTIVE' } } });
    }
  };

  const handleDeactivateConfirm = () => {
    if (deactivateTarget) {
      updateStaff({ variables: { id: deactivateTarget.id, input: { status: 'INACTIVE' } } });
      setDeactivateTarget(null);
    }
  };

  const activeTab = !statusFilter ? 'ALL' : statusFilter;

  return (
    <div className="min-h-svh bg-background">
      <div className="max-w-3xl mx-auto p-4 md:p-6">
        <Button variant="link" onClick={() => { if (window.history.length > 1) navigate(-1); else navigate('/dashboard'); }} className="mb-4 inline-block px-0">← Back</Button>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-heading font-bold text-foreground">Staff Management</h1>
            <p className="text-sm text-muted-foreground">Manage your clinic team</p>
          </div>
          <Button onClick={() => setShowAddDialog(true)}><UserCog className="size-4" /> Add Member</Button>
        </div>

        <div className="flex gap-3 mb-4">
          <Input
            className="flex-1"
            placeholder="Search staff..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Tabs value={activeTab} onValueChange={(v) => setStatusFilter(v === 'ALL' ? undefined : v)}>
            <TabsList>
              {FILTERS.map(f => (
                <TabsTrigger key={f} value={f}>{f === 'ALL' ? 'All' : f.replace('_', ' ')}</TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {loading && (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
          </div>
        )}
        {error && <p className="text-center py-8 text-destructive">Error loading staff</p>}

        <div className="space-y-2">
          {!loading && !error && (
            <>
              {(data?.staff || []).map((m) => (
                <StaffCard
                  key={m.id}
                  member={m}
                  onEdit={() => setEditingMember(m)}
                  onDeactivate={() => handleDeactivateClick(m)}
                />
              ))}
              {(!data?.staff || data.staff.length === 0) && (
                <Card>
                  <CardContent className="text-center py-12 text-muted-foreground">
                    No staff members found
                  </CardContent>
                </Card>
              )}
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
