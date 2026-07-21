import { useState } from 'react';
import { useQuery, useMutation } from '@apollo/client/react';
import { STAFF_QUERY, CREATE_STAFF_MUTATION, UPDATE_STAFF_MUTATION } from '@/hooks/useStaff';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useNavigate } from 'react-router-dom';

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
          <div className="text-xs text-[rgba(29,43,46,0.70)]">
            {member.role}{member.specialty ? ` / ${member.specialty}` : ''}
          </div>
        </div>
        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold shrink-0 ${
          member.status === 'ACTIVE' ? 'bg-[#E6F5F3] text-[#4DB6AC]' :
          member.status === 'ON_LEAVE' ? 'bg-yellow-100 text-yellow-700' :
          'bg-gray-100 text-gray-400'
        }`}>
          {member.status.replace('_', ' ')}
        </span>
        <div className="flex gap-1 shrink-0">
          <Button variant="secondary" className="text-xs h-7 px-2" onClick={onEdit}>Edit</Button>
          <Button variant="outline" className="text-xs h-7 px-2 border-red-200 text-red-500 hover:bg-red-50" onClick={onDeactivate}>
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
  if (!open) return null;
  const isEdit = !!member;
  const [userId, setUserId] = useState('');
  const [role, setRole] = useState(member?.role || '');
  const [specialty, setSpecialty] = useState(member?.specialty || '');

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-lg" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-heading font-bold text-lg mb-4">{isEdit ? 'Edit Staff' : 'Add Staff Member'}</h3>
        <div className="space-y-3">
          {!isEdit && (
            <div>
              <Label>User ID</Label>
              <Input value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="UUID del usuario" />
            </div>
          )}
          <div>
            <Label>Role</Label>
            <Input value={role} onChange={(e) => setRole(e.target.value)} placeholder="SENIOR_DENTIST, HYGIENIST..." />
          </div>
          <div>
            <Label>Specialty</Label>
            <Input value={specialty} onChange={(e) => setSpecialty(e.target.value)} placeholder="ORTHODONTIST, ENDODONTIST..." />
          </div>
        </div>
        <div className="flex gap-2 mt-6">
          <Button variant="primary" className="flex-1" onClick={() => onSave({ userId, role, specialty })}>
            {isEdit ? 'Save' : 'Add'}
          </Button>
          <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
        </div>
      </div>
    </div>
  );
}

export default function StaffManagementPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | undefined>();
  const [editingMember, setEditingMember] = useState<StaffMember | undefined>();
  const [showAddDialog, setShowAddDialog] = useState(false);

  const { data, loading, error, refetch } = useQuery<StaffQueryResult>(STAFF_QUERY, {
    variables: { status: statusFilter, role: undefined, search: search || undefined },
  });

  const [createStaff] = useMutation(CREATE_STAFF_MUTATION, { onCompleted: () => refetch() });
  const [updateStaff] = useMutation(UPDATE_STAFF_MUTATION, { onCompleted: () => refetch() });

  const handleAdd = (data: { userId?: string; role: string; specialty: string }) => {
    createStaff({ variables: { input: { userId: data.userId || '', role: data.role, specialty: data.specialty || undefined } } });
    setShowAddDialog(false);
  };

  const handleUpdate = (data: { role: string; specialty: string }) => {
    if (!editingMember) return;
    updateStaff({ variables: { id: editingMember.id, input: { role: data.role, specialty: data.specialty || undefined } } });
    setEditingMember(undefined);
  };

  const handleDeactivate = (member: StaffMember) => {
    if (member.status === 'ACTIVE') {
      if (confirm(`Deactivate ${member.userName}?`)) {
        updateStaff({ variables: { id: member.id, input: { status: 'INACTIVE' } } });
      }
    } else {
      updateStaff({ variables: { id: member.id, input: { status: 'ACTIVE' } } });
    }
  };

  const filters = ['ALL', 'ACTIVE', 'INACTIVE', 'ON_LEAVE'];

  return (
    <div className="min-h-svh bg-[#F5F7F8]">
      <div className="max-w-3xl mx-auto p-4 md:p-6">
        <button onClick={() => navigate(-1)} className="text-sm text-[#4FC3F7] hover:underline mb-4 inline-block">← Back</button>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-heading font-bold text-[#1D2B2E]">Staff Management</h1>
            <p className="text-sm text-[rgba(29,43,46,0.70)]">Manage your clinic team</p>
          </div>
          <Button onClick={() => setShowAddDialog(true)}>＋ Add Member</Button>
        </div>

        <div className="flex gap-3 mb-4">
          <Input
            className="flex-1"
            placeholder="Search staff..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="flex gap-1">
            {filters.map((f) => (
              <button
                key={f}
                onClick={() => setStatusFilter(f === 'ALL' ? undefined : f)}
                className={`text-xs px-3 py-1.5 rounded-full font-medium transition-colors ${
                  statusFilter === f || (f === 'ALL' && !statusFilter)
                    ? 'bg-[#E6F5F3] text-[#4DB6AC]'
                    : 'bg-white border border-[rgba(29,43,46,0.16)] text-[rgba(29,43,46,0.70)]'
                }`}
              >
                {f === 'ALL' ? 'All' : f.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        {loading && <p className="text-center py-8 text-[rgba(29,43,46,0.70)]">Loading...</p>}
        {error && <p className="text-center py-8 text-red-500">Error loading staff</p>}

        <div className="space-y-2">
          {!loading && !error && (
            <>
              {(data?.staff || []).map((m) => (
                <StaffCard
                  key={m.id}
                  member={m}
                  onEdit={() => setEditingMember(m)}
                  onDeactivate={() => handleDeactivate(m)}
                />
              ))}
              {(!data?.staff || data.staff.length === 0) && (
                <Card>
                  <CardContent className="text-center py-12 text-[rgba(29,43,46,0.70)]">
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
    </div>
  );
}
