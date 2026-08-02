import { createHmac } from 'node:crypto';
import type { Page } from '@playwright/test';
import { BASE_ROLE_DEFINITIONS } from '../../api/src/auth/permission-catalog';
import { TEST_USERS } from '../../api/prisma/seeds/constants';

export type E2ERole =
  | 'admin'
  | 'dentist'
  | 'assistant'
  | 'reception'
  | 'inventoryLab'
  | 'auditor'
  | 'noAccess';

export const E2E_CREDENTIALS: Record<
  E2ERole,
  { email: string; password: string }
> = {
  admin: { email: 'admin@dentalcore.test', password: 'Admin123!' },
  dentist: { email: 'dentist@dentalcore.test', password: 'Dentist123!' },
  assistant: { email: 'assistant@dentalcore.test', password: 'Assistant123!' },
  reception: { email: 'reception@dentalcore.test', password: 'Reception123!' },
  inventoryLab: {
    email: 'inventory.lab@dentalcore.test',
    password: 'Inventory123!',
  },
  auditor: { email: 'auditor@dentalcore.test', password: 'Auditor123!' },
  noAccess: { email: 'noaccess@dentalcore.test', password: 'NoAccess123!' },
};

const ROLE_CODES: Record<E2ERole, string | null> = {
  admin: 'ADMIN',
  dentist: 'DENTIST',
  assistant: 'ASSISTANT',
  reception: 'RECEPTIONIST',
  inventoryLab: 'INVENTORY_LAB_MANAGER',
  auditor: 'AUDITOR',
  noAccess: null,
};

function createTestAccessToken(payload: Record<string, unknown>): string {
  const encode = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  const header = encode({ alg: 'HS256', typ: 'JWT' });
  const body = encode(payload);
  const signature = createHmac(
    'sha256',
    process.env.JWT_ACCESS_SECRET || 'test-access-secret-change-me',
  )
    .update(`${header}.${body}`)
    .digest('base64url');

  return `${header}.${body}.${signature}`;
}

export async function loginByRole(page: Page, role: E2ERole): Promise<void> {
  const credentials = E2E_CREDENTIALS[role];
  await page.goto('/login');
  await page.getByLabel('Correo electrónico').fill(credentials.email);
  await page.getByLabel('Contraseña', { exact: true }).fill(credentials.password);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await page.waitForURL('**/dashboard', { timeout: 15000 });
}

export async function seedRoleSession(
  page: Page,
  role: E2ERole,
): Promise<void> {
  const credentials = E2E_CREDENTIALS[role];
  const seededUser = TEST_USERS.find(
    (candidate) => candidate.email === credentials.email,
  );
  if (!seededUser) throw new Error(`Missing seed user for E2E role: ${role}`);

  const roleCode = ROLE_CODES[role];
  const roleDefinition = roleCode
    ? BASE_ROLE_DEFINITIONS.find((candidate) => candidate.code === roleCode)
    : null;
  const roles = roleCode ? [roleCode] : [];
  const permissions = roleDefinition ? [...roleDefinition.permissions] : [];
  const now = Math.floor(Date.now() / 1000);
  const user = {
    id: seededUser.id,
    email: seededUser.email,
    firstName: seededUser.firstName,
    lastName: seededUser.lastName,
    roles,
    permissions,
  };
  const accessToken = createTestAccessToken({
    sub: user.id,
    email: user.email,
    roles,
    permissions,
    iat: now,
    exp: now + 5 * 60,
  });

  await page.addInitScript(
    ({ token, storedUser }) => {
      window.localStorage.setItem('accessToken', token);
      window.localStorage.setItem('refreshToken', 'e2e-unused-refresh-token');
      window.localStorage.setItem('user', JSON.stringify(storedUser));
    },
    { token: accessToken, storedUser: user },
  );
}

export async function seedLocalSession(
  page: Page,
  permissions: string[],
): Promise<void> {
  await page.addInitScript((storedPermissions) => {
    window.localStorage.setItem('accessToken', 'e2e-access-token');
    window.localStorage.setItem('refreshToken', 'e2e-refresh-token');
    window.localStorage.setItem(
      'user',
      JSON.stringify({
        id: '00000000-0000-4000-8000-000000000019',
        email: 'noaccess@dentalcore.test',
        firstName: 'Nora',
        lastName: 'SinPermisos',
        roles: [],
        permissions: storedPermissions,
      }),
    );
  }, permissions);
}
