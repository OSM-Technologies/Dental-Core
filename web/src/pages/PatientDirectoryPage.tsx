import { useState } from 'react';
import { Link } from 'react-router-dom';
import { usePatients } from '@/hooks/usePatients';
import type { Patient, PatientInput } from '@/hooks/usePatients';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const AVATAR_COLORS = ['#4FC3F7', '#4DB6AC', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#10B981', '#6366F1'];

function getAvatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function PatientCard({ patient, onEdit, onToggle }: { patient: Patient; onEdit: () => void; onToggle: () => void }) {
  const initials = `${patient.firstName[0]}${patient.lastName[0]}`;
  return (
    <Card className="hover:shadow-sm transition-shadow">
      <CardContent className="flex items-center gap-4 py-4">
        <div className="h-12 w-12 rounded-full flex items-center justify-center text-white font-bold font-heading text-lg shrink-0" style={{ backgroundColor: getAvatarColor(patient.firstName + patient.lastName) }}>
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-sm">{patient.firstName} {patient.lastName}</div>
          <div className="text-xs text-[rgba(29,43,46,0.70)]">ID: #{patient.id.slice(0, 8).toUpperCase()}</div>
          <div className="flex items-center gap-2 mt-1">
            <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${patient.isActive ? 'bg-[#E6F5F3] text-[#4DB6AC]' : 'bg-gray-100 text-gray-400'}`}>
              {patient.isActive ? 'Active' : 'Inactive'}
            </span>
            <span className="text-xs text-[rgba(29,43,46,0.70)]">{patient.phone}</span>
          </div>
        </div>
        <div className="flex gap-1 shrink-0">
          <Link to={`/patients/${patient.id}/records`}>
            <Button variant="secondary" className="text-xs h-7 px-2">Record</Button>
          </Link>
          <Button variant="secondary" className="text-xs h-7 px-2" onClick={onEdit}>Edit</Button>
          <Button variant="outline" className="text-xs h-7 px-2 border-red-200 text-red-500 hover:bg-red-50" onClick={onToggle}>
            {patient.isActive ? 'Deact' : 'Reactivate'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function PatientDialog({ open, patient, onClose, onSave }: {
  open: boolean; patient?: Patient; onClose: () => void; onSave: (data: PatientInput) => void;
}) {
  const [form, setForm] = useState<PatientInput>({
    firstName: patient?.firstName || '', lastName: patient?.lastName || '',
    email: patient?.email || '', phone: patient?.phone || '',
    dateOfBirth: patient?.dateOfBirth?.split('T')[0] || '',
    gender: patient?.gender || '', address: patient?.address || '',
    allergies: patient?.allergies || '',
    emergencyContactName: patient?.emergencyContactName || '',
    emergencyContactPhone: patient?.emergencyContactPhone || '',
    emergencyContactRelationship: patient?.emergencyContactRelationship || '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!open) return null;
  const isEdit = !!patient;

  const set = (f: string, v: string) => setForm((p) => ({ ...p, [f]: v }));

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!form.firstName.trim()) e.firstName = 'Required';
    if (!form.lastName.trim()) e.lastName = 'Required';
    if (!form.phone.trim()) e.phone = 'Required';
    if (!form.dateOfBirth) e.dateOfBirth = 'Required';
    if (form.dateOfBirth && new Date(form.dateOfBirth) > new Date()) e.dateOfBirth = 'Cannot be in the future';
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Invalid email';
    if (!form.emergencyContactName.trim()) e.emergencyContactName = 'Required';
    if (!form.emergencyContactPhone.trim()) e.emergencyContactPhone = 'Required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = () => { if (validate()) onSave(form); };

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-lg" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-heading font-bold text-lg text-[#1D2B2E] mb-4">{isEdit ? 'Edit Patient' : 'New Patient'}</h3>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label>First Name *</Label><Input value={form.firstName} onChange={(e) => set('firstName', e.target.value)} />{errors.firstName && <p className="text-red-500 text-xs mt-1">{errors.firstName}</p>}</div>
            <div><Label>Last Name *</Label><Input value={form.lastName} onChange={(e) => set('lastName', e.target.value)} />{errors.lastName && <p className="text-red-500 text-xs mt-1">{errors.lastName}</p>}</div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Email</Label><Input value={form.email} onChange={(e) => set('email', e.target.value)} type="email" />{errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}</div>
            <div><Label>Phone *</Label><Input value={form.phone} onChange={(e) => set('phone', e.target.value)} />{errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone}</p>}</div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Date of Birth *</Label><Input value={form.dateOfBirth} onChange={(e) => set('dateOfBirth', e.target.value)} type="date" />{errors.dateOfBirth && <p className="text-red-500 text-xs mt-1">{errors.dateOfBirth}</p>}</div>
            <div><Label>Gender</Label><select className="w-full rounded-[10px] border border-[rgba(29,43,46,0.16)] bg-white px-3 py-2 text-sm font-sans text-[#1D2B2E] outline-none" value={form.gender} onChange={(e) => set('gender', e.target.value)}><option value="">—</option><option>Male</option><option>Female</option><option>Other</option><option>Prefer not to say</option></select></div>
          </div>
          <div><Label>Address</Label><Input value={form.address} onChange={(e) => set('address', e.target.value)} /></div>
          <div><Label>Allergies</Label><Input value={form.allergies} onChange={(e) => set('allergies', e.target.value)} /></div>
          <hr className="border-[rgba(29,43,46,0.08)]" />
          <p className="text-sm font-semibold text-[#1D2B2E]">Emergency Contact</p>
          <div><Label>Name *</Label><Input value={form.emergencyContactName} onChange={(e) => set('emergencyContactName', e.target.value)} />{errors.emergencyContactName && <p className="text-red-500 text-xs mt-1">{errors.emergencyContactName}</p>}</div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Phone *</Label><Input value={form.emergencyContactPhone} onChange={(e) => set('emergencyContactPhone', e.target.value)} />{errors.emergencyContactPhone && <p className="text-red-500 text-xs mt-1">{errors.emergencyContactPhone}</p>}</div>
            <div><Label>Relationship</Label><Input value={form.emergencyContactRelationship} onChange={(e) => set('emergencyContactRelationship', e.target.value)} /></div>
          </div>
        </div>
        <div className="flex gap-2 mt-6">
          <Button variant="primary" className="flex-1" onClick={handleSave}>{isEdit ? 'Save Changes' : 'Add Patient'}</Button>
          <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
        </div>
      </div>
    </div>
  );
}

export default function PatientDirectoryPage() {
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<boolean | undefined>();
  const [showDialog, setShowDialog] = useState(false);
  const [editing, setEditing] = useState<Patient | undefined>();

  const { patients, total, loading, error, loadMore, create, update, deactivate, reactivate } = usePatients(search || undefined, activeFilter);

  const handleSave = (data: PatientInput) => {
    if (editing) { update(editing.id, data); setEditing(undefined); }
    else { create(data); setShowDialog(false); }
  };

  return (
    <div className="min-h-svh bg-[#F5F7F8]">
      <div className="max-w-3xl mx-auto p-4 md:p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-heading font-bold text-[#1D2B2E]">Patient Directory</h1>
            <p className="text-sm text-[rgba(29,43,46,0.70)]">{total} patients</p>
          </div>
          <Button onClick={() => setShowDialog(true)}>+ New Patient</Button>
        </div>

        <div className="flex gap-3 mb-4">
          <Input className="flex-1" placeholder="Search by name, ID, or phone..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <div className="flex gap-1">
            {[{ label: 'All', value: undefined }, { label: 'Active', value: true }, { label: 'Inactive', value: false }].map((f) => (
              <button key={f.label} onClick={() => setActiveFilter(f.value)} className={`text-xs px-3 py-1.5 rounded-full font-medium transition-colors ${
                activeFilter === f.value ? 'bg-[#E6F5F3] text-[#4DB6AC]' : 'bg-white border border-[rgba(29,43,46,0.16)] text-[rgba(29,43,46,0.70)]'
              }`}>{f.label}</button>
            ))}
          </div>
        </div>

        {loading && <p className="text-center py-8 text-[rgba(29,43,46,0.70)]">Loading...</p>}
        {error && <p className="text-center py-8 text-red-500">{error}</p>}

        <div className="space-y-2">
          {patients.map((p) => (
            <PatientCard key={p.id} patient={p} onEdit={() => setEditing(p)} onToggle={() => p.isActive ? deactivate(p.id) : reactivate(p.id)} />
          ))}
          {!loading && patients.length === 0 && (
            <Card><CardContent className="text-center py-12 text-[rgba(29,43,46,0.70)]">No patients found</CardContent></Card>
          )}
        </div>

        {patients.length < total && (
          <div className="text-center mt-4">
            <Button variant="outline" onClick={loadMore}>Load More Patients</Button>
          </div>
        )}
      </div>

      <PatientDialog open={showDialog} onClose={() => setShowDialog(false)} onSave={handleSave} />
      <PatientDialog open={!!editing} patient={editing} onClose={() => setEditing(undefined)} onSave={handleSave} />
    </div>
  );
}
