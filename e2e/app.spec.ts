import { expect, test } from '@playwright/test';
import {
  E2E_CREDENTIALS,
  loginByRole,
  seedLocalSession,
} from './helpers/auth';
import { createIntegrationPrismaClient } from '../api/test/helpers/prisma';
import { USER_IDS } from '../api/prisma/seeds/constants';

const WRONG_PASSWORD = 'WrongPass1';
const NONEXISTENT_EMAIL = 'noexist@dentalcore.test';

test.describe('Authentication E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
  });

  test('displays login form with required elements', async ({ page }) => {
    await expect(page.locator('text=DentalCore')).toBeVisible();
    await expect(page.getByPlaceholder('Ingresa tu correo')).toBeVisible();
    await expect(page.getByPlaceholder('••••••••')).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Iniciar sesión' }),
    ).toBeVisible();
  });

  test('shows validation error when submitting empty form', async ({ page }) => {
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page.getByText('Todos los campos son requeridos.')).toBeVisible();
  });

  test('shows error message with invalid credentials', async ({ page }) => {
    await page.getByPlaceholder('Ingresa tu correo').fill(NONEXISTENT_EMAIL);
    await page.getByPlaceholder('••••••••').fill(WRONG_PASSWORD);
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();

    await expect(
      page.getByText('Credenciales inválidas. Verifica tu email y contraseña.'),
    ).toBeVisible({ timeout: 10000 });
  });

  test('shows error message with wrong password', async ({ page }) => {
    await page
      .getByPlaceholder('Ingresa tu correo')
      .fill(E2E_CREDENTIALS.admin.email);
    await page.getByPlaceholder('••••••••').fill(WRONG_PASSWORD);
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();

    await expect(
      page.getByText('Credenciales inválidas. Verifica tu email y contraseña.'),
    ).toBeVisible({ timeout: 10000 });
  });

  test('successful login redirects to dashboard', async ({ page }) => {
    await loginByRole(page, 'admin');

    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await expect(
      page.getByRole('button', { name: /admin@dentalcore\.test/i }),
    ).toBeVisible();
  });

  test('toggles password visibility', async ({ page }) => {
    const passwordInput = page.getByPlaceholder('••••••••');
    await expect(passwordInput).toHaveAttribute('type', 'password');

    const toggleButton = page
      .locator('button')
      .filter({ has: page.locator('.lucide-eye, .lucide-eye-off') });
    await toggleButton.click();
    await expect(passwordInput).toHaveAttribute('type', 'text');
  });
});

test.describe('Protected Routes E2E', () => {
  test('redirects to /login when accessing protected routes without token', async ({
    page,
  }) => {
    for (const path of ['/dashboard', '/settings', '/staff', '/treatments']) {
      await page.goto(path);
      await page.waitForURL('**/login');
      await expect(page.getByText('DentalCore')).toBeVisible();
    }
  });

  test('unknown routes redirect to /login', async ({ page }) => {
    await page.goto('/nonexistent');
    await page.waitForURL('**/login');
    await expect(page.getByText('DentalCore')).toBeVisible();
  });

  test('shows forbidden route state when stored permissions are insufficient', async ({
    page,
  }) => {
    await seedLocalSession(page, ['dashboard.read']);
    await page.goto('/access');

    await expect(page.getByText('Acceso restringido')).toBeVisible();
    await expect(
      page.getByText('Tu usuario no tiene permisos para abrir esta seccion.'),
    ).toBeVisible();
  });
});

test.describe('Audit Logs E2E', () => {
  test.describe.configure({ mode: 'serial' });

  const prisma = createIntegrationPrismaClient();
  const resourceType = `PlaywrightAudit-${Date.now()}`;
  let auditLogId: string;

  test.beforeAll(async () => {
    const auditLog = await prisma.auditLog.create({
      data: {
        userId: USER_IDS.admin,
        action: 'USER_UPDATED',
        resourceType,
        resourceId: 'playwright-user',
        metadata: {
          accessToken: 'browser-secret-token',
          changes: {
            previousValues: { firstName: 'Admin' },
            newValues: { firstName: 'Administrador' },
          },
        },
        createdAt: new Date(),
      },
    });
    auditLogId = auditLog.id;
  });

  test.afterAll(async () => {
    if (auditLogId) {
      await prisma.auditLog.deleteMany({ where: { id: auditLogId } });
    }
    await prisma.$disconnect();
  });

  test('auditor filters audit logs and opens sanitized detail', async ({ page }) => {
    const today = new Date().toISOString().slice(0, 10);

    await loginByRole(page, 'auditor');
    await page.goto('/access/audit-logs');

    await expect(page.getByRole('heading', { name: 'Auditoria' })).toBeVisible();
    await page.getByLabel('Entidad').first().fill(resourceType);
    await page.getByLabel('Desde').first().fill(today);
    await page.getByLabel('Hasta').first().fill(today);

    await expect(page.getByText(resourceType).first()).toBeVisible({
      timeout: 10000,
    });
    await page.getByRole('button', { name: 'Detalle' }).first().click();

    const dialog = page.locator('[data-slot="dialog-content"]').last();
    await expect(dialog.getByText('Detalle de auditoria')).toBeVisible();
    await expect(dialog.getByText('Admin DentalCore')).toBeVisible();
    await expect(dialog.getByText('Usuario actualizado')).toBeVisible();
    await expect(dialog.getByRole('cell', { name: 'Administrador' })).toBeVisible();
    await expect(dialog.getByText('[REDACTED]').first()).toBeVisible();
    await expect(page.getByText('browser-secret-token')).toHaveCount(0);
  });

  test('blocks direct audit route without audit permission', async ({ page }) => {
    await seedLocalSession(page, ['dashboard.read']);
    await page.goto('/access/audit-logs');

    await expect(page.getByText('Acceso restringido')).toBeVisible();
  });
});

test.describe('Dashboard E2E', () => {
  test.beforeEach(async ({ page }) => {
    await loginByRole(page, 'admin');
  });

  test('dashboard shows seeded operational data', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await expect(page.getByText('Operational overview')).toBeVisible();
    await expect(page.getByText('Total Patients')).toBeVisible();
    await expect(page.getByRole('button', { name: 'New Patient' })).toBeVisible();
  });
});
