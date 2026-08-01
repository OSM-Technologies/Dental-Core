import { setSession, type StoredUser } from '@/lib/auth';

export const TEST_USERS = {
  admin: {
    id: '00000000-0000-4000-8000-000000000010',
    email: 'admin@dentalcore.test',
    firstName: 'Admin',
    lastName: 'DentalCore',
    roles: ['ADMIN'],
  },
  assistant: {
    id: '00000000-0000-4000-8000-000000000016',
    email: 'assistant@dentalcore.test',
    firstName: 'Miguel',
    lastName: 'Torres',
    roles: ['ASSISTANT'],
  },
  noAccess: {
    id: '00000000-0000-4000-8000-000000000019',
    email: 'noaccess@dentalcore.test',
    firstName: 'Nora',
    lastName: 'SinPermisos',
    roles: [],
  },
} as const;

export function seedTestSession(
  overrides: Partial<StoredUser> & { permissions: string[] },
): StoredUser {
  const base = TEST_USERS.admin;
  const user: StoredUser = {
    id: overrides.id ?? base.id,
    email: overrides.email ?? base.email,
    firstName: overrides.firstName ?? base.firstName,
    lastName: overrides.lastName ?? base.lastName,
    roles: overrides.roles ?? [...base.roles],
    permissions: overrides.permissions,
  };

  setSession({
    accessToken: 'test-access-token',
    refreshToken: 'test-refresh-token',
    user,
  });

  return user;
}

export function clearTestSession(): void {
  localStorage.clear();
}
