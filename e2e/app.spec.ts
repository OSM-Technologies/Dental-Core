import { expect, test } from '@playwright/test';
import {
  E2E_CREDENTIALS,
  loginByRole,
  seedLocalSession,
} from './helpers/auth';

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
