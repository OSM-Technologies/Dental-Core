import { useState } from 'react';
import { useStaff } from '@/hooks/useStaff';
import type { StaffMember, StaffRole } from '@/hooks/useStaff';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormField, FormMessage } from '@/components/ui/form-field';
import { Badge } from '@/components/ui/badge';
import { NativeSelect } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { useNavigate } from 'react-router-dom';
import { UserCog, KeyRound, RefreshCw, Copy, Check } from 'lucide-react';
import { getAvatarColor, getInitials } from '@/lib/avatar';
import { CardListSkeleton } from '@/components/shared/CardListSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { SearchInput } from '@/components/shared/SearchInput';
import { ErrorAlert } from '@/components/shared/ErrorAlert';
import { FilterTabs } from '@/components/shared/FilterTabs';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { hasPermission } from '@/lib/auth';
import { ROLE_LABELS, STAFF_STATUS_LABELS, enumLabel, roleLabel } from '@/lib/labels';

const PASSWORD_HINT = 'Mínimo 8 caracteres, al menos una letra y un número.';
const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

function isValidPassword(value: string): boolean {
  return PASSWORD_PATTERN.test(value);
}

function generatePassword(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const symbols = '!@#$%^&*';
  let password = '';
  for (let i = 0; i < 12; i++) {
    password += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  password += symbols[Math.floor(Math.random() * symbols.length)];
  password += 'A1';
  return password;
}

function StaffCard({
  member,
  onEdit,
  onResetPassword,
  onDeactivate,
  canUpdate,
  canResetPassword,
  canDeactivate,
  pending,
}: {
  member: StaffMember;
  onEdit: () => void;
  onResetPassword: () => void;
  onDeactivate: () => void;
  canUpdate: boolean;
  canResetPassword: boolean;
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
              {roleLabel(member.role)}{member.specialty ? ` / ${member.specialty}` : ''}
            </div>
            {member.userEmail && (
              <div className="truncate text-xs text-muted-foreground">{member.userEmail}</div>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1 sm:ml-auto sm:shrink-0 sm:justify-end">
          <Badge variant={statusVariant}>
            {enumLabel(STAFF_STATUS_LABELS, member.status)}
          </Badge>
          {canUpdate && <Button variant="secondary" size="xs" onClick={onEdit} disabled={pending}>Editar</Button>}
          {canResetPassword && <Button variant="outline" size="xs" onClick={onResetPassword} disabled={pending}><KeyRound data-icon="inline-start" />Contraseña</Button>}
          {canDeactivate && (
            <Button variant="outline" size="xs" className="border-destructive/30 text-destructive hover:bg-destructive/10" onClick={onDeactivate} disabled={pending}>
              {pending ? 'Procesando...' : member.status === 'ACTIVE' ? 'Desactivar' : 'Reactivar'}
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
  roles: StaffRole[];
  onClose: () => void;
  onSave: (data: { userId?: string; role: string; specialty: string; status?: string }) => Promise<unknown> | unknown;
  onCreateUser: (data: {
    firstName: string;
    lastName: string;
    email: string;
    roleCode: string;
    specialty?: string;
    password?: string;
  }) => Promise<{ data?: { createStaffUser?: { staff: StaffMember; temporaryPassword?: string } } }>;
}

function AddEditDialog(props: AddEditDialogProps) {
  if (!props.open) return null;
  return <AddEditDialogContent {...props} />;
}

function AddEditDialogContent({ member, roles, onClose, onSave, onCreateUser }: AddEditDialogProps) {
  const isEdit = !!member;
  const [firstName, setFirstName] = useState(member?.userName.split(' ')[0] || '');
  const [lastName, setLastName] = useState(member?.userName.split(' ').slice(1).join(' ') || '');
  const [email, setEmail] = useState(member?.userEmail || '');
  const [role, setRole] = useState(member?.role || '');
  const [specialty, setSpecialty] = useState(member?.specialty || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ firstName?: string; lastName?: string; email?: string; role?: string; password?: string }>({});
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [generatedCredentials, setGeneratedCredentials] = useState<{ email: string; password: string } | null>(null);

  const handleClose = () => {
    if (!saving) onClose();
  };

  const handleGenerate = () => {
    setPassword(generatePassword());
    setShowPassword(true);
    setErrors((current) => ({ ...current, password: undefined }));
  };

  const handleSave = async () => {
    const nextErrors: typeof errors = {};
    if (!isEdit) {
      if (!firstName.trim()) nextErrors.firstName = 'El nombre es obligatorio.';
      if (!lastName.trim()) nextErrors.lastName = 'Los apellidos son obligatorios.';
      if (!email.trim()) nextErrors.email = 'El correo es obligatorio.';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = 'Correo inválido.';
      if (password.trim() && !isValidPassword(password)) nextErrors.password = PASSWORD_HINT;
    }
    if (!role.trim()) nextErrors.role = 'El rol es obligatorio.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || saving) return;

    setSaving(true);
    setSaveError('');
    try {
      if (isEdit) {
        await onSave({
          userId: member?.userId,
          role: role.trim(),
          specialty: specialty.trim(),
        });
      } else {
        const result = await onCreateUser({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          roleCode: role.trim(),
          specialty: specialty.trim() || undefined,
          password: password.trim() || undefined,
        });
        const created = result.data?.createStaffUser;
        if (created && created.temporaryPassword) {
          setGeneratedCredentials({ email: created.staff.userEmail, password: created.temporaryPassword });
          return;
        }
      }
      onClose();
    } catch {
      setSaveError('No se pudo guardar el miembro del personal.');
    } finally {
      setSaving(false);
    }
  };

  if (generatedCredentials) {
    return (
      <CredentialsDialog
        credentials={generatedCredentials}
        onClose={() => { setGeneratedCredentials(null); onClose(); }}
      />
    );
  }

  return (
    <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen) handleClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Editar miembro' : 'Agregar miembro'}</DialogTitle>
          {!isEdit && (
            <DialogDescription>
              El sistema creará la cuenta de acceso del nuevo miembro.
            </DialogDescription>
          )}
        </DialogHeader>
        <div className="space-y-3">
          {!isEdit && (
            <div className="grid gap-3 md:grid-cols-2">
              <FormField data-invalid={!!errors.firstName}>
                <Label htmlFor="staff-first-name">Nombre *</Label>
                <Input
                  id="staff-first-name"
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  aria-invalid={!!errors.firstName}
                  aria-describedby={errors.firstName ? 'staff-first-name-error' : undefined}
                  disabled={saving}
                />
                {errors.firstName && <FormMessage id="staff-first-name-error">{errors.firstName}</FormMessage>}
              </FormField>
              <FormField data-invalid={!!errors.lastName}>
                <Label htmlFor="staff-last-name">Apellidos *</Label>
                <Input
                  id="staff-last-name"
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  aria-invalid={!!errors.lastName}
                  aria-describedby={errors.lastName ? 'staff-last-name-error' : undefined}
                  disabled={saving}
                />
                {errors.lastName && <FormMessage id="staff-last-name-error">{errors.lastName}</FormMessage>}
              </FormField>
            </div>
          )}
          {!isEdit && (
            <FormField data-invalid={!!errors.email}>
              <Label htmlFor="staff-email">Correo electrónico *</Label>
              <Input
                id="staff-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nombre@ejemplo.com"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'staff-email-error' : undefined}
                disabled={saving}
              />
              {errors.email && <FormMessage id="staff-email-error">{errors.email}</FormMessage>}
            </FormField>
          )}
          <FormField data-invalid={!!errors.role}>
            <Label htmlFor="staff-role">Rol *</Label>
            <NativeSelect
              id="staff-role"
              value={role}
              onChange={(event) => setRole(event.target.value)}
              aria-invalid={!!errors.role}
              aria-describedby={errors.role ? 'staff-role-error' : undefined}
              disabled={saving}
            >
              <option value="">Seleccionar rol</option>
              {roles.map((r) => (
                <option key={r.code} value={r.code}>{ROLE_LABELS[r.code] ?? r.name}</option>
              ))}
            </NativeSelect>
            {errors.role && <FormMessage id="staff-role-error">{errors.role}</FormMessage>}
          </FormField>
          <FormField>
            <Label htmlFor="staff-specialty">Especialidad</Label>
            <Input
              id="staff-specialty"
              value={specialty}
              onChange={(event) => setSpecialty(event.target.value)}
              disabled={saving}
            />
          </FormField>
          {!isEdit && (
            <FormField data-invalid={!!errors.password}>
              <Label htmlFor="staff-password">Contraseña (opcional)</Label>
              <div className="flex gap-2">
                <Input
                  id="staff-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => { setPassword(event.target.value); setErrors((current) => ({ ...current, password: undefined })); }}
                  placeholder="Déjala vacía para generarla"
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'staff-password-error' : undefined}
                  disabled={saving}
                  autoComplete="new-password"
                />
                <Button type="button" variant="outline" size="icon" onClick={handleGenerate} disabled={saving} aria-label="Generar contraseña">
                  <RefreshCw className="size-4" />
                </Button>
              </div>
              {errors.password ? (
                <FormMessage id="staff-password-error">{errors.password}</FormMessage>
              ) : (
                <p className="text-xs text-muted-foreground">{PASSWORD_HINT}. Si se deja vacía, se genera automáticamente.</p>
              )}
            </FormField>
          )}
          {saveError && <FormMessage role="alert">{saveError}</FormMessage>}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={handleClose} disabled={saving}>Cancelar</Button>
          <Button type="button" onClick={handleSave} disabled={saving}>
            {saving ? 'Guardando...' : isEdit ? 'Guardar' : 'Agregar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CredentialsDialog({ credentials, onClose }: {
  credentials: { email: string; password: string };
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`Correo: ${credentials.email}\nContraseña: ${credentials.password}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Miembro creado</DialogTitle>
          <DialogDescription>
            La contraseña fue generada automáticamente. Compártela con el nuevo miembro: deberá cambiarla en su primer inicio de sesión.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 rounded-2xl border border-border bg-muted/40 p-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Correo</p>
            <p className="text-sm font-semibold break-all">{credentials.email}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Contraseña temporal</p>
            <p className="text-sm font-semibold break-all font-mono">{credentials.password}</p>
          </div>
          <Button type="button" variant="outline" className="w-full" onClick={handleCopy}>
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied ? 'Copiado' : 'Copiar credenciales'}
          </Button>
        </div>
        <DialogFooter>
          <Button type="button" onClick={onClose}>Cerrar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface ResetPasswordDialogProps {
  member: StaffMember;
  onClose: () => void;
  onConfirm: (newPassword: string) => Promise<unknown> | unknown;
}

function ResetPasswordDialog(props: ResetPasswordDialogProps) {
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleConfirm = async () => {
    if (saving) return;
    setError('');
    setSaveError('');
    if (!newPassword) {
      setError('La contraseña es obligatoria.');
      return;
    }
    if (!isValidPassword(newPassword)) {
      setError(PASSWORD_HINT);
      return;
    }
    setSaving(true);
    try {
      await props.onConfirm(newPassword);
      props.onClose();
    } catch {
      setSaveError('No se pudo cambiar la contraseña.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen && !saving) props.onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cambiar contraseña</DialogTitle>
          <DialogDescription>
            Nueva contraseña para {props.member.userName}. El miembro deberá iniciar sesión con ella en su próximo acceso.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <FormField data-invalid={!!error}>
            <Label htmlFor="reset-password">Nueva contraseña</Label>
            <div className="flex gap-2">
              <Input
                id="reset-password"
                type={showPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(event) => { setNewPassword(event.target.value); setError(''); }}
                placeholder={PASSWORD_HINT}
                aria-invalid={!!error}
                aria-describedby={error ? 'reset-password-error' : undefined}
                disabled={saving}
                autoComplete="new-password"
              />
              <Button type="button" variant="outline" size="icon" onClick={() => setShowPassword((current) => !current)} disabled={saving} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                <KeyRound className="size-4" />
              </Button>
            </div>
            {error && <FormMessage id="reset-password-error">{error}</FormMessage>}
          </FormField>
          {saveError && <FormMessage role="alert">{saveError}</FormMessage>}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={props.onClose} disabled={saving}>Cancelar</Button>
          <Button type="button" onClick={handleConfirm} disabled={saving}>
            {saving ? 'Guardando...' : 'Cambiar contraseña'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const STAFF_FILTER_OPTIONS = [
  { value: 'ALL', label: 'Todos' },
  { value: 'ACTIVE', label: 'Activos' },
  { value: 'INACTIVE', label: 'Inactivos' },
  { value: 'ON_LEAVE', label: 'De licencia' },
];

export default function StaffManagementPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | undefined>();
  const [editingMember, setEditingMember] = useState<StaffMember | undefined>();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [resetTarget, setResetTarget] = useState<StaffMember | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<StaffMember | null>(null);
  const [reactivatingId, setReactivatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  const { staff, roles, loading, error, create, createUser, update, updatePassword, deactivate } = useStaff({
    status: statusFilter,
    search: search || undefined,
  });
  const canCreate = hasPermission('staff.create');
  const canUpdate = hasPermission('staff.update');
  const canDeactivate = hasPermission('staff.deactivate');
  const canResetPassword = hasPermission('staff.update');

  const handleAdd = (data: { userId?: string; role: string; specialty: string }) =>
    create({ userId: data.userId || '', role: data.role, specialty: data.specialty || undefined });

  const handleCreateUser = (data: {
    firstName: string;
    lastName: string;
    email: string;
    roleCode: string;
    specialty?: string;
    password?: string;
  }) => createUser(data);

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
        <Button variant="link" onClick={() => { if (window.history.length > 1) navigate(-1); else navigate('/dashboard'); }} className="mb-4 inline-block px-0">← Volver</Button>
        <PageHeader
          title="Personal"
          description="Administra el equipo de la clínica"
          action={canCreate ? <Button onClick={() => setShowAddDialog(true)}><UserCog data-icon="inline-start" /> Agregar miembro</Button> : undefined}
        />

        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <SearchInput containerClassName="flex-1" placeholder="Buscar personal..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <FilterTabs
            options={STAFF_FILTER_OPTIONS}
            value={activeTab}
            onChange={(v) => setStatusFilter(v === 'ALL' ? undefined : v)}
          />
        </div>

        {loading && staff.length === 0 && <CardListSkeleton count={3} />}
        {error && <ErrorAlert message="No se pudo cargar el personal." />}
        {actionError && <ErrorAlert message={actionError} />}

        <div className="space-y-2">
          {!error && (
            <>
              {staff.map((m) => (
                <StaffCard
                  key={m.id}
                  member={m}
                  onEdit={() => setEditingMember(m)}
                  onResetPassword={() => setResetTarget(m)}
                  onDeactivate={() => handleDeactivateClick(m)}
                  canUpdate={canUpdate}
                  canResetPassword={canResetPassword}
                  canDeactivate={m.status === 'ACTIVE' ? canDeactivate : canUpdate}
                  pending={reactivatingId === m.id}
                />
              ))}
              {!loading && staff.length === 0 && <EmptyState message="No se encontró personal." />}
            </>
          )}
        </div>
      </div>

      {canCreate && (
        <AddEditDialog
          key={showAddDialog ? 'add-open' : 'add-closed'}
          open={showAddDialog}
          roles={roles}
          onClose={() => setShowAddDialog(false)}
          onSave={handleAdd}
          onCreateUser={handleCreateUser}
        />
      )}
      {canUpdate && (
        <AddEditDialog
          key={editingMember?.id || 'edit-closed'}
          open={!!editingMember}
          member={editingMember}
          roles={roles}
          onClose={() => setEditingMember(undefined)}
          onSave={handleUpdate}
          onCreateUser={handleCreateUser}
        />
      )}
      {resetTarget && canResetPassword && (
        <ResetPasswordDialog
          key={resetTarget.userId}
          member={resetTarget}
          onClose={() => setResetTarget(null)}
          onConfirm={(newPassword) => updatePassword(resetTarget.userId, newPassword)}
        />
      )}
      <ConfirmDialog
        open={!!deactivateTarget}
        title="Desactivar miembro"
        description={`¿Seguro que deseas desactivar a ${deactivateTarget?.userName || ''}? Esta persona perderá acceso al sistema.`}
        confirmLabel="Desactivar"
        errorMessage="No se pudo desactivar el miembro del personal."
        variant="destructive"
        onClose={() => setDeactivateTarget(null)}
        onConfirm={handleDeactivateConfirm}
      />
    </div>
  );
}
