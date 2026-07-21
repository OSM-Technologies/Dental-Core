import { test, expect } from '@playwright/test';

const VALID_EMAIL = 'admin@dentalcore.com';
const VALID_PASSWORD = 'Admin123!';
const WRONG_PASSWORD = 'WrongPass1';
const NONEXISTENT_EMAIL = 'noexist@dentalcore.com';

test.describe('Authentication E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
  });

  test('displays login form with required elements', async ({ page }) => {
    await expect(page.locator('text=DentalCore')).toBeVisible();
    await expect(page.getByPlaceholder('Ingresa tu correo')).toBeVisible();
    await expect(page.getByPlaceholder('••••••••')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible();
  });

  test('shows validation error when submitting empty form', async ({ page }) => {
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page.getByText('Todos los campos son requeridos.')).toBeVisible();
  });

  test('shows validation error when only email provided', async ({ page }) => {
    await page.getByPlaceholder('Ingresa tu correo').fill(VALID_EMAIL);
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page.getByText('Todos los campos son requeridos.')).toBeVisible();
  });

  test('shows validation error when only password provided', async ({ page }) => {
    await page.getByPlaceholder('••••••••').fill(VALID_PASSWORD);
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
    await page.getByPlaceholder('Ingresa tu correo').fill(VALID_EMAIL);
    await page.getByPlaceholder('••••••••').fill(WRONG_PASSWORD);
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();

    await expect(
      page.getByText('Credenciales inválidas. Verifica tu email y contraseña.'),
    ).toBeVisible({ timeout: 10000 });
  });

  test('successful login redirects to dashboard', async ({ page }) => {
    await page.getByPlaceholder('Ingresa tu correo').fill(VALID_EMAIL);
    await page.getByPlaceholder('••••••••').fill(VALID_PASSWORD);
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();

    await page.waitForURL('**/dashboard', { timeout: 15000 });
    await expect(page.getByText('Bienvenido')).toBeVisible();
    await expect(page.getByText('Has iniciado sesion correctamente.')).toBeVisible();
  });

  test('toggles password visibility', async ({ page }) => {
    const passwordInput = page.getByPlaceholder('••••••••');
    await expect(passwordInput).toHaveAttribute('type', 'password');

    const toggleButton = page.locator('button').filter({ has: page.locator('.lucide-eye, .lucide-eye-off') });
    await toggleButton.click();
    await expect(passwordInput).toHaveAttribute('type', 'text');
  });

  test('button shows loading state during login', async ({ page }) => {
    await page.getByPlaceholder('Ingresa tu correo').fill(VALID_EMAIL);
    await page.getByPlaceholder('••••••••').fill(VALID_PASSWORD);
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();

    await expect(page.getByRole('button', { name: 'Ingresando...' })).toBeVisible();
  });
});

test.describe('Protected Routes E2E', () => {
  test('redirects to /login when accessing protected route without token', async ({ page }) => {
    await page.goto('/dashboard');
    await page.waitForURL('**/login');
    await expect(page.getByText('DentalCore')).toBeVisible();
  });

  test('redirects to /login when accessing /settings without token', async ({ page }) => {
    await page.goto('/settings');
    await page.waitForURL('**/login');
    await expect(page.getByText('DentalCore')).toBeVisible();
  });

  test('redirects to /login when accessing /staff without token', async ({ page }) => {
    await page.goto('/staff');
    await page.waitForURL('**/login');
    await expect(page.getByText('DentalCore')).toBeVisible();
  });

  test('redirects to /login when accessing /treatments without token', async ({ page }) => {
    await page.goto('/treatments');
    await page.waitForURL('**/login');
    await expect(page.getByText('DentalCore')).toBeVisible();
  });

  test('unknown routes redirect to /login', async ({ page }) => {
    await page.goto('/nonexistent');
    await page.waitForURL('**/login');
    await expect(page.getByText('DentalCore')).toBeVisible();
  });
});

test.describe('Dashboard E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder('Ingresa tu correo').fill(VALID_EMAIL);
    await page.getByPlaceholder('••••••••').fill(VALID_PASSWORD);
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await page.waitForURL('**/dashboard', { timeout: 15000 });
  });

  test('dashboard shows welcome message with user name', async ({ page }) => {
    await expect(page.getByText('Bienvenido')).toBeVisible();
    await expect(page.getByText('Has iniciado sesion correctamente.')).toBeVisible();
  });
});

test.describe('Clinic Settings E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder('Ingresa tu correo').fill(VALID_EMAIL);
    await page.getByPlaceholder('••••••••').fill(VALID_PASSWORD);
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await page.waitForURL('**/dashboard', { timeout: 15000 });
  });

  test('navigates to clinic settings page', async ({ page }) => {
    await page.goto('/settings');
    await expect(page.getByText('Clinic Settings')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Clinic Profile')).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Staff Management E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder('Ingresa tu correo').fill(VALID_EMAIL);
    await page.getByPlaceholder('••••••••').fill(VALID_PASSWORD);
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await page.waitForURL('**/dashboard', { timeout: 15000 });
  });

  test('navigates to staff management page', async ({ page }) => {
    await page.goto('/staff');
    await expect(page.getByText('Staff Management')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('＋ Add Member')).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Treatment Catalog E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder('Ingresa tu correo').fill(VALID_EMAIL);
    await page.getByPlaceholder('••••••••').fill(VALID_PASSWORD);
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await page.waitForURL('**/dashboard', { timeout: 15000 });
  });

  test('navigates to treatment catalog page', async ({ page }) => {
    await page.goto('/treatments');
    await expect(page.getByText('Treatment Management')).toBeVisible({ timeout: 10000 });
    await expect(page.getByPlaceholder('Search treatments...')).toBeVisible({ timeout: 10000 });
  });

  test('shows Catalog and Patient View tabs', async ({ page }) => {
    await page.goto('/treatments');
    await expect(page.getByText('Catalog')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Patient View')).toBeVisible({ timeout: 10000 });
  });
});
