import type { Page } from '@playwright/test';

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

export async function loginByRole(page: Page, role: E2ERole): Promise<void> {
  const credentials = E2E_CREDENTIALS[role];
  await page.goto('/login');
  await page.getByPlaceholder('Ingresa tu correo').fill(credentials.email);
  await page.getByPlaceholder('••••••••').fill(credentials.password);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await page.waitForURL('**/dashboard', { timeout: 15000 });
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
