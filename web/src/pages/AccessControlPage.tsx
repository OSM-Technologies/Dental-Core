import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';
import { useMemo, useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/select';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { ErrorAlert } from '@/components/shared/ErrorAlert';
import { notifySuccess } from '@/lib/toast';
import { hasAllPermissions, hasPermission } from '@/lib/auth';

interface Permission {
  id: string;
  code: string;
  name: string;
  module: string;
  action: string;
  isActive: boolean;
}

interface Role {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  isSystem: boolean;
  isActive: boolean;
  permissions: Permission[];
}

interface AccessUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: string;
  roles: string[];
}

interface EffectivePermissions {
  userId: string;
  email: string;
  isActive: boolean;
  roles: string[];
  permissions: string[];
  directPermissions: { code: string; allowed: boolean }[];
}

interface AccessData {
  roles: Role[];
  permissions: Permission[];
  accessUsers: AccessUser[];
}

type AccessRemoval =
  | {
      type: 'role-permission';
      roleCode: string;
      permissionCode: string;
      permissionName: string;
    }
  | { type: 'user-role'; userId: string; roleCode: string }
  | { type: 'direct-permission'; userId: string; permissionCode: string };

const ACCESS_QUERY = gql`
  query AccessControl {
    roles {
      id
      code
      name
      description
      isSystem
      isActive
      permissions {
        id
        code
        name
        module
        action
        isActive
      }
    }
    permissions {
      id
      code
      name
      module
      action
      isActive
    }
    accessUsers {
      id
      email
      firstName
      lastName
      status
      roles
    }
  }
`;

const EFFECTIVE_QUERY = gql`
  query EffectivePermissions($userId: String!) {
    effectivePermissions(userId: $userId) {
      userId
      email
      isActive
      roles
      permissions
      directPermissions {
        code
        allowed
      }
    }
  }
`;

const CREATE_ROLE = gql`
  mutation CreateRole($input: CreateRoleInput!) {
    createRole(input: $input) {
      id
      code
      name
    }
  }
`;

const ASSIGN_PERMISSION_TO_ROLE = gql`
  mutation AssignPermissionToRole($input: RolePermissionInput!) {
    assignPermissionToRole(input: $input) {
      id
      code
    }
  }
`;

const REMOVE_PERMISSION_FROM_ROLE = gql`
  mutation RemovePermissionFromRole($input: RolePermissionInput!) {
    removePermissionFromRole(input: $input) {
      id
      code
    }
  }
`;

const ASSIGN_ROLE_TO_USER = gql`
  mutation AssignRoleToUser($input: UserRoleInput!) {
    assignRoleToUser(input: $input) {
      userId
      roles
      permissions
    }
  }
`;

const REMOVE_ROLE_FROM_USER = gql`
  mutation RemoveRoleFromUser($input: UserRoleInput!) {
    removeRoleFromUser(input: $input) {
      userId
      roles
      permissions
    }
  }
`;

const ASSIGN_USER_PERMISSION = gql`
  mutation AssignUserPermission($input: UserPermissionInput!) {
    assignUserPermission(input: $input) {
      userId
      permissions
      directPermissions {
        code
        allowed
      }
    }
  }
`;

const REMOVE_USER_PERMISSION = gql`
  mutation RemoveUserPermission($userId: String!, $permissionCode: String!) {
    removeUserPermission(userId: $userId, permissionCode: $permissionCode) {
      userId
      permissions
      directPermissions {
        code
        allowed
      }
    }
  }
`;

function groupPermissions(permissions: Permission[]) {
  return permissions.reduce<Record<string, Permission[]>>((groups, permission) => {
    groups[permission.module] = groups[permission.module] ?? [];
    groups[permission.module].push(permission);
    return groups;
  }, {});
}

export default function AccessControlPage() {
  const { data, loading, error, refetch } = useQuery<AccessData>(ACCESS_QUERY);
  const roles = useMemo(() => data?.roles ?? [], [data?.roles]);
  const permissions = useMemo(
    () => data?.permissions ?? [],
    [data?.permissions],
  );
  const users = useMemo(() => data?.accessUsers ?? [], [data?.accessUsers]);
  const [selectedRoleCode, setSelectedRoleCode] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [newRoleCode, setNewRoleCode] = useState('');
  const [newRoleName, setNewRoleName] = useState('');
  const [roleToAssign, setRoleToAssign] = useState('');
  const [permissionToAssign, setPermissionToAssign] = useState('');
  const [directAllowed, setDirectAllowed] = useState(true);
  const [removal, setRemoval] = useState<AccessRemoval | null>(null);
  const [pendingAction, setPendingAction] = useState('');
  const [actionError, setActionError] = useState('');
  const selectedRoleCodeValue = selectedRoleCode || roles[0]?.code || '';
  const selectedUserIdValue = selectedUserId || users[0]?.id || '';
  const roleToAssignValue = roleToAssign || roles[0]?.code || '';
  const permissionToAssignValue =
    permissionToAssign || permissions[0]?.code || '';
  const canCreateRole = hasPermission('role.create');
  const canManageRolePermissions = hasAllPermissions([
    'role.update',
    'permission.assign',
  ]);
  const canManageUserRoles = hasAllPermissions([
    'role.assign',
    'user.update',
  ]);
  const canManageUserPermissions = hasAllPermissions([
    'permission.assign',
    'user.update',
  ]);

  const effectiveQuery = useQuery<{ effectivePermissions: EffectivePermissions }>(
    EFFECTIVE_QUERY,
    { variables: { userId: selectedUserIdValue }, skip: !selectedUserIdValue },
  );

  const [createRole] = useMutation(CREATE_ROLE);
  const [assignPermissionToRole] = useMutation(ASSIGN_PERMISSION_TO_ROLE);
  const [removePermissionFromRole] = useMutation(REMOVE_PERMISSION_FROM_ROLE);
  const [assignRoleToUser] = useMutation(ASSIGN_ROLE_TO_USER);
  const [removeRoleFromUser] = useMutation(REMOVE_ROLE_FROM_USER);
  const [assignUserPermission] = useMutation(ASSIGN_USER_PERMISSION);
  const [removeUserPermission] = useMutation(REMOVE_USER_PERMISSION);

  const selectedRole = roles.find((role) => role.code === selectedRoleCodeValue);
  const selectedUser = users.find((user) => user.id === selectedUserIdValue);
  const effective = effectiveQuery.data?.effectivePermissions;
  const permissionGroups = useMemo(
    () => groupPermissions(permissions),
    [permissions],
  );
  const selectedRolePermissions = new Set(
    selectedRole?.permissions.map((permission) => permission.code) ?? [],
  );

  async function refetchAccess() {
    await Promise.all([refetch(), effectiveQuery.refetch()]);
  }

  async function runAccessAction(
    action: string,
    operation: () => Promise<unknown>,
    failureMessage: string,
    successMessage?: string,
  ) {
    if (pendingAction) return;
    setPendingAction(action);
    setActionError('');
    try {
      await operation();
      if (successMessage) notifySuccess(successMessage);
    } catch {
      setActionError(failureMessage);
    } finally {
      setPendingAction('');
    }
  }

  async function handleCreateRole() {
    if (
      !canCreateRole ||
      !newRoleCode.trim() ||
      !newRoleName.trim()
    ) return;
    await runAccessAction(
      'create-role',
      async () => {
        await createRole({
          variables: { input: { code: newRoleCode, name: newRoleName } },
        });
        setSelectedRoleCode(newRoleCode.trim().toUpperCase().replace(/\s+/g, '_'));
        setNewRoleCode('');
        setNewRoleName('');
        await refetch();
      },
      'No se pudo crear el rol. Intenta nuevamente.',
      'Rol creado',
    );
  }

  async function toggleRolePermission(permissionCode: string, checked: boolean) {
    if (!canManageRolePermissions || !selectedRole) return;
    if (!checked) {
      const permission = permissions.find((item) => item.code === permissionCode);
      setRemoval({
        type: 'role-permission',
        roleCode: selectedRole.code,
        permissionCode,
        permissionName: permission?.name ?? permissionCode,
      });
      return;
    }

    await runAccessAction(
      `role-permission:${permissionCode}`,
      async () => {
        await assignPermissionToRole({
          variables: {
            input: { roleCode: selectedRole.code, permissionCode },
          },
        });
        await refetchAccess();
      },
      'No se pudo asignar el permiso al rol. Intenta nuevamente.',
      'Permiso asignado al rol',
    );
  }

  async function handleAssignRoleToUser() {
    if (
      !canManageUserRoles ||
      !selectedUserIdValue ||
      !roleToAssignValue
    ) return;
    await runAccessAction(
      'assign-user-role',
      async () => {
        await assignRoleToUser({
          variables: {
            input: { userId: selectedUserIdValue, roleCode: roleToAssignValue },
          },
        });
        await refetchAccess();
      },
      'No se pudo asignar el rol. Intenta nuevamente.',
      'Rol asignado al usuario',
    );
  }

  function handleRemoveRoleFromUser(roleCode: string) {
    if (!canManageUserRoles || !selectedUserIdValue) return;
    setRemoval({
      type: 'user-role',
      userId: selectedUserIdValue,
      roleCode,
    });
  }

  async function handleAssignUserPermission() {
    if (
      !canManageUserPermissions ||
      !selectedUserIdValue ||
      !permissionToAssignValue
    ) return;
    await runAccessAction(
      'assign-user-permission',
      async () => {
        await assignUserPermission({
          variables: {
            input: {
              userId: selectedUserIdValue,
              permissionCode: permissionToAssignValue,
              allowed: directAllowed,
            },
          },
        });
        await refetchAccess();
      },
      'No se pudo guardar el permiso directo. Intenta nuevamente.',
      'Permiso directo guardado',
    );
  }

  function handleRemoveDirectPermission(permissionCode: string) {
    if (!canManageUserPermissions || !selectedUserIdValue) return;
    setRemoval({
      type: 'direct-permission',
      userId: selectedUserIdValue,
      permissionCode,
    });
  }

  async function confirmRemoval() {
    if (!removal) return;

    if (
      removal.type === 'role-permission' &&
      canManageRolePermissions
    ) {
      await removePermissionFromRole({
        variables: {
          input: {
            roleCode: removal.roleCode,
            permissionCode: removal.permissionCode,
          },
        },
      });
    }
    if (removal.type === 'user-role' && canManageUserRoles) {
      await removeRoleFromUser({
        variables: {
          input: { userId: removal.userId, roleCode: removal.roleCode },
        },
      });
    }
    if (
      removal.type === 'direct-permission' &&
      canManageUserPermissions
    ) {
      await removeUserPermission({
        variables: {
          userId: removal.userId,
          permissionCode: removal.permissionCode,
        },
      });
    }
    await refetchAccess();
    notifySuccess('Acceso actualizado');
  }

  if (loading) return <div className="p-6 text-sm text-muted-foreground">Cargando accesos...</div>;
  if (error) return <div className="p-6 text-sm text-destructive">{error.message}</div>;

  return (
    <div className="space-y-6 p-4 lg:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-foreground">
            Control de accesos
          </h1>
          <p className="text-sm text-muted-foreground">
            Roles, permisos y permisos efectivos por usuario.
          </p>
        </div>
        <ShieldCheck className="size-6 text-secondary" />
      </div>

      {actionError && <ErrorAlert message={actionError} />}

      <section className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="min-w-0 rounded-lg border border-border bg-card p-4">
          <div className="mb-4 flex flex-wrap items-end gap-3">
            <label className="w-full min-w-0 flex-1 basis-full text-sm font-medium text-foreground sm:min-w-64 sm:basis-auto">
              Rol
              <NativeSelect
                className="mt-1"
                value={selectedRoleCodeValue}
                onChange={(event) => setSelectedRoleCode(event.target.value)}
              >
                {roles.map((role) => (
                  <option key={role.code} value={role.code}>
                    {role.name} ({role.code})
                  </option>
                ))}
              </NativeSelect>
            </label>
            {canCreateRole && (
              <div className="grid w-full min-w-0 flex-1 basis-full grid-cols-1 gap-2 sm:min-w-72 sm:basis-auto sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                <Input
                  aria-label="Código del nuevo rol"
                  placeholder="Codigo"
                  value={newRoleCode}
                  onChange={(event) => setNewRoleCode(event.target.value)}
                  disabled={Boolean(pendingAction)}
                />
                <Input
                  aria-label="Nombre del nuevo rol"
                  placeholder="Nombre"
                  value={newRoleName}
                  onChange={(event) => setNewRoleName(event.target.value)}
                  disabled={Boolean(pendingAction)}
                />
                <Button
                  type="button"
                  onClick={handleCreateRole}
                  disabled={Boolean(pendingAction)}
                >
                  {pendingAction === 'create-role' ? 'Creando...' : 'Crear'}
                </Button>
              </div>
            )}
          </div>

          {selectedRole && (
            <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
              <Badge variant={selectedRole.isActive ? 'secondary' : 'outline'}>
                {selectedRole.isActive ? 'Activo' : 'Inactivo'}
              </Badge>
              {selectedRole.isSystem && <Badge variant="outline">Sistema</Badge>}
              <span className="min-w-0 break-words text-muted-foreground">
                {selectedRole.description}
              </span>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {Object.entries(permissionGroups).map(([module, modulePermissions]) => (
              <div key={module} className="min-w-0 rounded-lg border border-border p-3">
                <h2 className="mb-2 break-all text-sm font-semibold uppercase text-muted-foreground">
                  {module}
                </h2>
                <div className="space-y-2">
                  {modulePermissions.map((permission) => (
                    <label
                      key={permission.code}
                      className="flex items-start gap-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={selectedRolePermissions.has(permission.code)}
                        disabled={
                          !canManageRolePermissions ||
                          Boolean(pendingAction)
                        }
                        onChange={(event) =>
                          toggleRolePermission(
                            permission.code,
                            event.target.checked,
                          )
                        }
                      />
                      <span className="min-w-0">
                        <span className="block font-medium text-foreground">
                          {permission.name}
                        </span>
                        <span className="block break-all text-xs text-muted-foreground">
                          {permission.code}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <section className="min-w-0 rounded-lg border border-border bg-card p-4">
            <label className="text-sm font-medium text-foreground">
              Usuario
              <NativeSelect
                className="mt-1"
                value={selectedUserIdValue}
                onChange={(event) => setSelectedUserId(event.target.value)}
              >
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.firstName} {user.lastName} ({user.email})
                  </option>
                ))}
              </NativeSelect>
            </label>
            {selectedUser && (
              <div className="mt-3 text-sm text-muted-foreground">
                Estado: {selectedUser.status}
              </div>
            )}
          </section>

          <section className="min-w-0 rounded-lg border border-border bg-card p-4">
            <h2 className="mb-3 text-sm font-semibold text-foreground">
              Roles del usuario
            </h2>
            {canManageUserRoles && (
              <div className="mb-3 flex min-w-0 flex-col gap-2 sm:flex-row">
                <NativeSelect
                  aria-label="Rol para asignar"
                  value={roleToAssignValue}
                  onChange={(event) => setRoleToAssign(event.target.value)}
                  disabled={Boolean(pendingAction)}
                >
                  {roles.map((role) => (
                    <option key={role.code} value={role.code}>
                      {role.name}
                    </option>
                  ))}
                </NativeSelect>
                <Button
                  type="button"
                  onClick={handleAssignRoleToUser}
                  disabled={Boolean(pendingAction)}
                >
                  {pendingAction === 'assign-user-role'
                    ? 'Asignando...'
                    : 'Asignar'}
                </Button>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {(effective?.roles ?? selectedUser?.roles ?? []).map((roleCode) => (
                <Badge key={roleCode} variant="outline">
                  {roleCode}
                  {canManageUserRoles && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      className="ml-1 text-muted-foreground hover:text-destructive"
                      aria-label={`Quitar rol ${roleCode}`}
                      onClick={() => handleRemoveRoleFromUser(roleCode)}
                    >
                      <X data-icon="inline-end" />
                    </Button>
                  )}
                </Badge>
              ))}
            </div>
          </section>

          <section className="min-w-0 rounded-lg border border-border bg-card p-4">
            <h2 className="mb-3 text-sm font-semibold text-foreground">
              Permisos directos
            </h2>
            {canManageUserPermissions && (
              <div className="mb-3 grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
                <NativeSelect
                  aria-label="Permiso directo"
                  value={permissionToAssignValue}
                  onChange={(event) => setPermissionToAssign(event.target.value)}
                  disabled={Boolean(pendingAction)}
                >
                  {permissions.map((permission) => (
                    <option key={permission.code} value={permission.code}>
                      {permission.code}
                    </option>
                  ))}
                </NativeSelect>
                <label className="flex items-center gap-2 text-sm text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={directAllowed}
                    onChange={(event) => setDirectAllowed(event.target.checked)}
                    disabled={Boolean(pendingAction)}
                  />
                  Permitir
                </label>
                <Button
                  type="button"
                  onClick={handleAssignUserPermission}
                  disabled={Boolean(pendingAction)}
                >
                  {pendingAction === 'assign-user-permission'
                    ? 'Guardando...'
                    : 'Guardar'}
                </Button>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {(effective?.directPermissions ?? []).map((permission) => (
                <Badge
                  key={permission.code}
                  variant={permission.allowed ? 'secondary' : 'destructive'}
                >
                  {permission.allowed ? '+' : '-'} {permission.code}
                  {canManageUserPermissions && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      className="ml-1 text-muted-foreground hover:text-foreground"
                      aria-label={`Quitar permiso ${permission.code}`}
                      onClick={() => handleRemoveDirectPermission(permission.code)}
                    >
                      <X data-icon="inline-end" />
                    </Button>
                  )}
                </Badge>
              ))}
            </div>
          </section>

          <section className="min-w-0 rounded-lg border border-border bg-card p-4">
            <h2 className="mb-3 text-sm font-semibold text-foreground">
              Permisos efectivos
            </h2>
            <div className="max-h-72 overflow-auto rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
              {(effective?.permissions ?? []).join('\n') || 'Sin permisos'}
            </div>
          </section>
        </div>
      </section>

      {removal && (
        <ConfirmDialog
          open
          onClose={() => setRemoval(null)}
          onConfirm={confirmRemoval}
          title={
            removal.type === 'user-role'
              ? 'Quitar rol'
              : 'Quitar permiso'
          }
          description={
            removal.type === 'role-permission'
              ? `Se quitará ${removal.permissionName} del rol ${removal.roleCode}.`
              : removal.type === 'user-role'
                ? `Se quitará el rol ${removal.roleCode} del usuario seleccionado.`
                : `Se quitará el permiso directo ${removal.permissionCode} del usuario seleccionado.`
          }
          confirmLabel={
            removal.type === 'user-role' ? 'Quitar rol' : 'Quitar permiso'
          }
          pendingLabel="Quitando..."
          errorMessage="No se pudo quitar el acceso. Intenta nuevamente."
        />
      )}
    </div>
  );
}
