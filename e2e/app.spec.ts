import { expect, test } from '@playwright/test';
import {
  E2E_CREDENTIALS,
  loginByRole,
  seedLocalSession,
  seedRoleSession,
} from './helpers/auth';
import { CLINIC_ID } from '../api/prisma/seeds/constants';
import { createIntegrationPrismaClient } from '../api/test/helpers/prisma';
import { STAFF_IDS, USER_IDS } from '../api/prisma/seeds/constants';

const WRONG_PASSWORD = 'WrongPass1';
const NONEXISTENT_EMAIL = 'noexist@dentalcore.test';

test.describe('Authentication E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
  });

  test('displays login form with required elements', async ({ page }) => {
    await expect(page.locator('text=DentalCore')).toBeVisible();
    await expect(page.getByLabel('Correo electrónico')).toBeVisible();
    await expect(page.getByLabel('Contraseña', { exact: true })).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Iniciar sesión' }),
    ).toBeVisible();
  });

  test('publishes DentalCore brand metadata and share assets', async ({
    page,
    request,
  }) => {
    const siteOrigin = new URL(page.url()).origin;

    await expect(page).toHaveTitle('DentalCore');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es-MX');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      'Gestión clínica dental',
    );
    await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute(
      'href',
      '/favicon.svg',
    );
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
      'href',
      '/apple-touch-icon.png',
    );
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      'content',
      'DentalCore',
    );
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
      'content',
      'Gestión clínica dental',
    );
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      'content',
      siteOrigin,
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      `${siteOrigin}/og-image.png`,
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      'content',
      'summary_large_image',
    );

    for (const asset of [
      '/favicon.svg',
      '/favicon-32x32.png',
      '/apple-touch-icon.png',
      '/og-image.png',
    ]) {
      const response = await request.get(asset);
      expect(response.ok(), `${asset} should be publicly available`).toBe(true);
    }

    const dimensions = await page.evaluate(async () => {
      const loadImage = (source: string) =>
        new Promise<{ width: number; height: number }>((resolve, reject) => {
          const image = new Image();
          image.onload = () =>
            resolve({ width: image.naturalWidth, height: image.naturalHeight });
          image.onerror = reject;
          image.src = source;
        });
      return {
        apple: await loadImage('/apple-touch-icon.png'),
        social: await loadImage('/og-image.png'),
      };
    });

    expect(dimensions.apple).toEqual({ width: 180, height: 180 });
    expect(dimensions.social).toEqual({ width: 1200, height: 630 });
  });

  test('shows validation error when submitting empty form', async ({ page }) => {
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page.getByText('Todos los campos son requeridos.')).toBeVisible();
  });

  test('shows error message with invalid credentials', async ({ page }) => {
    await page.getByLabel('Correo electrónico').fill(NONEXISTENT_EMAIL);
    await page.getByLabel('Contraseña', { exact: true }).fill(WRONG_PASSWORD);
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();

    await expect(
      page.getByText('Credenciales inválidas. Verifica tu email y contraseña.'),
    ).toBeVisible({ timeout: 10000 });
  });

  test('shows error message with wrong password', async ({ page }) => {
    await page
      .getByLabel('Correo electrónico')
      .fill(E2E_CREDENTIALS.admin.email);
    await page.getByLabel('Contraseña', { exact: true }).fill(WRONG_PASSWORD);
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
    const passwordInput = page.getByLabel('Contraseña', { exact: true });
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
      await expect(page.getByText('DentalCore').first()).toBeVisible();
    }
  });

  test('unknown routes redirect to /login', async ({ page }) => {
    await page.goto('/nonexistent');
    await page.waitForURL('**/login');
    await expect(page.getByText('DentalCore').first()).toBeVisible();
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
        clinicId: CLINIC_ID,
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
    await loginByRole(page, 'auditor');
    await page.goto('/access/audit-logs');

    await expect(page.getByRole('heading', { name: 'Auditoría' })).toBeVisible();
    const filtersButton = page.getByRole('button', { name: /Filtros/ });
    const usesFilterSheet = await filtersButton.isVisible();
    if (usesFilterSheet) {
      await filtersButton.click();
    }
    await page.getByLabel('Entidad').last().fill(resourceType);
    if (usesFilterSheet) {
      await page.keyboard.press('Escape');
      await expect(filtersButton).toBeVisible();
    }

    await expect(page.getByText(resourceType).first()).toBeVisible({
      timeout: 10000,
    });
    await page.getByRole('button', { name: 'Detalle' }).first().click();

    const dialog = page.locator('[data-slot="dialog-content"]').last();
    await expect(dialog.getByText('Detalle de auditoría')).toBeVisible();
    await expect(dialog.getByText('Admin DentalCore')).toBeVisible({ timeout: 15000 });
    await expect(dialog.getByText('Usuario actualizado')).toBeVisible({ timeout: 15000 });
    await expect(dialog.getByRole('cell', { name: 'Administrador' })).toBeVisible({ timeout: 15000 });
    await expect(dialog.getByText('[REDACTED]').first()).toBeVisible({ timeout: 15000 });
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

test.describe('Clinic settings E2E', () => {
  test('edits and persists the clinic profile through GraphQL', async ({ page }) => {
    await loginByRole(page, 'admin');
    await page.goto('/settings');

    await page.getByRole('button', { name: 'Edit Profile' }).click();
    const suffix = Date.now();
    const clinicName = `DentalCore Playwright ${suffix}`;
    const clinicEmail = `playwright-${suffix}@dentalcore.test`;
    const clinicWebsite = `https://clinic-${suffix}.dentalcore.test`;

    await page.locator('#clinic-name').fill(clinicName);
    await page.locator('#clinic-email').fill(clinicEmail);
    await page.locator('#clinic-website').fill(clinicWebsite);

    const updateResponsePromise = page.waitForResponse((response) => {
      const request = response.request();
      return (
        response.url().endsWith('/graphql')
        && request.method() === 'POST'
        && request.postDataJSON()?.operationName === 'UpdateClinicSettings'
      );
    });
    await page.getByRole('button', { name: 'Save Changes' }).click();
    const updateResponse = await updateResponsePromise;
    const responseBody = (await updateResponse.json()) as {
      errors?: Array<{ message: string }>;
    };
    expect(
      responseBody.errors,
      JSON.stringify(responseBody.errors),
    ).toBeUndefined();

    const variables = updateResponse.request().postDataJSON().variables as {
      input: Record<string, unknown>;
    };
    expect(variables.input).toEqual(
      expect.objectContaining({
        name: clinicName,
        email: clinicEmail,
        website: clinicWebsite,
      }),
    );
    await expect(page.getByText(clinicName).first()).toBeVisible();
    await expect(page.getByText(clinicEmail)).toBeVisible();
    await expect(page.getByText(clinicWebsite)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Edit Profile' })).toBeVisible();
  });
});

test.describe('Appointment E2E', () => {
  test.beforeEach(async ({ page }) => {
    const prisma = createIntegrationPrismaClient();
    await prisma.appointment.deleteMany({
      where: { reason: { startsWith: 'Playwright appointment' } },
    });
    await prisma.$disconnect();

    await loginByRole(page, 'dentist');
    await page.goto('/schedule');
  });

  test('creates and edits an appointment through the real GraphQL contract', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Schedule' })).toBeVisible();

    await page.getByRole('button', { name: 'New Appointment' }).click();
    await expect(page.getByRole('heading', { name: 'New Appointment' })).toBeVisible();

    const patientCombobox = page.locator('#appointment-patient');
    const patientSearchResponsePromise = page.waitForResponse((response) => {
      const request = response.request();
      if (!response.url().endsWith('/graphql') || request.method() !== 'POST') {
        return false;
      }
      try {
        const body = request.postDataJSON() as {
          operationName?: string;
          variables?: { filter?: { search?: string } };
        };
        return body.operationName === 'Patients' && body.variables?.filter?.search === 'Maria';
      } catch {
        return false;
      }
    });
    await patientCombobox.fill('Maria');
    const patientSearchResponse = await patientSearchResponsePromise;
    const patientSearchBody = (await patientSearchResponse.json()) as {
      errors?: Array<{ message: string }>;
    };
    expect(patientSearchBody.errors, JSON.stringify(patientSearchBody.errors)).toBeUndefined();
    await page.getByRole('option', { name: /Maria/i }).first().click();

    const staffSelect = page.locator('#appointment-staff');
    await staffSelect.selectOption({ label: 'Ana Martinez · ODONTOLOGIA_GENERAL' });

    await page.getByRole('button', { name: 'Choose start date' }).click();
    const startGrid = page.getByRole('dialog').getByRole('grid');
    await page.getByRole('button', { name: /mes siguiente/i }).click();
    await page.getByRole('button', { name: /mes siguiente/i }).click();
    const startDay = startGrid.getByRole('button', { name: /^[\p{L}]+,\s*15 de /u });
    await expect(startDay).toBeVisible();
    const selectedDateLabel = await startDay.getAttribute('aria-label');
    expect(selectedDateLabel).not.toBeNull();
    await startDay.click();

    const minutesSelect = page.locator('#appointment-minute');
    await minutesSelect.selectOption('15');

    const hourSelect = page.locator('#appointment-hour');
    await hourSelect.selectOption('10');

    const reason = `Playwright appointment ${Date.now()}`;
    await page.locator('#appointment-reason').fill(reason);

    const createResponsePromise = page.waitForResponse((response) => {
      const request = response.request();
      return (
        response.url().endsWith('/graphql') &&
        request.method() === 'POST' &&
        request.postData()?.includes('CreateAppointment') === true
      );
    });
    await page.getByRole('button', { name: 'Create Appointment' }).click();
    const createResponse = await createResponsePromise;
    const createBody = (await createResponse.json()) as {
      errors?: Array<{ message: string; extensions?: unknown }>;
    };
    expect(createBody.errors, JSON.stringify(createBody.errors)).toBeUndefined();

    await page.getByRole('button', { name: 'Choose schedule date' }).click();
    const scheduleGrid = page.getByRole('grid').last();
    const scheduleDay = scheduleGrid.getByRole('button', { name: selectedDateLabel || '' });
    for (let i = 0; i < 4 && !(await scheduleDay.isVisible().catch(() => false)); i += 1) {
      await page.getByRole('button', { name: /mes siguiente/i }).click();
    }
    await expect(scheduleDay).toBeVisible();
    await scheduleDay.click();
    await expect(page.getByText(reason)).toBeVisible({ timeout: 10000 });

    const appointmentCard = page
      .getByText(reason)
      .locator('xpath=ancestor::*[@data-slot="card"]');
    await appointmentCard.getByRole('button', { name: 'Edit' }).click();
    await expect(page.locator('#appointment-patient')).toBeDisabled();
    await expect(page.locator('#appointment-staff')).toBeDisabled();

    const editedReason = `${reason} edited`;
    await page.locator('#appointment-reason').fill(editedReason);
    await page.getByRole('button', { name: '45' }).click();

    const updateResponsePromise = page.waitForResponse((response) => {
      const request = response.request();
      return (
        response.url().endsWith('/graphql')
        && request.method() === 'POST'
        && request.postDataJSON()?.operationName === 'UpdateAppointment'
      );
    });
    const rescheduleResponsePromise = page.waitForResponse((response) => {
      const request = response.request();
      return (
        response.url().endsWith('/graphql')
        && request.method() === 'POST'
        && request.postDataJSON()?.operationName === 'RescheduleAppointment'
      );
    });
    await page.getByRole('button', { name: 'Save Changes' }).click();

    const [updateResponse, rescheduleResponse] = await Promise.all([
      updateResponsePromise,
      rescheduleResponsePromise,
    ]);
    const updateBody = (await updateResponse.json()) as {
      errors?: Array<{ message: string }>;
    };
    const rescheduleBody = (await rescheduleResponse.json()) as {
      errors?: Array<{ message: string }>;
    };
    expect(updateBody.errors, JSON.stringify(updateBody.errors)).toBeUndefined();
    expect(
      rescheduleBody.errors,
      JSON.stringify(rescheduleBody.errors),
    ).toBeUndefined();

    const updateVariables = updateResponse.request().postDataJSON().variables as {
      input: Record<string, unknown>;
    };
    expect(updateVariables.input).not.toHaveProperty('patientId');
    expect(updateVariables.input).not.toHaveProperty('staffId');
    expect(updateVariables.input).not.toHaveProperty('startAt');
    expect(updateVariables.input).not.toHaveProperty('endAt');
    expect(updateVariables.input).not.toHaveProperty('durationMinutes');

    const rescheduleVariables = rescheduleResponse.request().postDataJSON()
      .variables as { input: Record<string, unknown> };
    expect(rescheduleVariables.input).toEqual(
      expect.objectContaining({
        startAt: expect.any(String),
        endAt: expect.any(String),
        durationMinutes: 45,
      }),
    );
    await expect(page.getByText(editedReason)).toBeVisible({ timeout: 10000 });
  });

  test('shows validation error for missing required fields', async ({ page }) => {
    await page.getByRole('button', { name: 'New Appointment' }).click();
    await expect(page.getByRole('heading', { name: 'New Appointment' })).toBeVisible();

    await page.getByRole('button', { name: 'Create Appointment' }).click();

    await expect(page.getByText('Patient is required')).toBeVisible();
    await expect(page.getByText('Professional is required')).toBeVisible();
  });
});

test.describe('Laboratory order editing E2E', () => {
  test.describe.configure({ mode: 'serial' });

  const prisma = createIntegrationPrismaClient();
  const suffix = Date.now();
  let laboratoryId: string;
  let orderId: string;

  test.beforeAll(async () => {
    const patient = await prisma.patient.findFirstOrThrow({
      where: { isActive: true, deletedAt: null },
      orderBy: { createdAt: 'asc' },
    });
    const laboratory = await prisma.laboratory.create({
      data: {
        clinicId: CLINIC_ID,
        name: `Playwright Laboratory ${suffix}`,
        specialties: ['CROWN'],
        createdById: USER_IDS.admin,
      },
    });
    laboratoryId = laboratory.id;

    const order = await prisma.laboratoryOrder.create({
      data: {
        clinicId: CLINIC_ID,
        patientId: patient.id,
        staffId: STAFF_IDS.dentistA,
        laboratoryId,
        orderNumber: `PW-${suffix}`,
        workType: 'CROWN',
        toothNumbers: [11],
        description: 'Original Playwright laboratory order',
        createdById: USER_IDS.admin,
      },
    });
    orderId = order.id;
  });

  test.afterAll(async () => {
    if (orderId) {
      await prisma.laboratoryOrder.deleteMany({ where: { id: orderId } });
    }
    if (laboratoryId) {
      await prisma.laboratory.deleteMany({ where: { id: laboratoryId } });
    }
    await prisma.$disconnect();
  });

  test('updates an order without sending immutable patientId', async ({ page }) => {
    await loginByRole(page, 'admin');
    await page.goto(`/lab/${orderId}/edit`);

    await expect(
      page.getByRole('heading', { name: 'Editar orden de laboratorio' }),
    ).toBeVisible();
    await expect(page.locator('#lab-order-patient')).toBeDisabled();

    const description = `Updated Playwright order ${suffix}`;
    await page.locator('#lab-order-description').fill(description);

    const updateResponsePromise = page.waitForResponse((response) => {
      const request = response.request();
      return (
        response.url().endsWith('/graphql')
        && request.method() === 'POST'
        && request.postDataJSON()?.operationName === 'UpdateLaboratoryOrder'
      );
    });
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    const updateResponse = await updateResponsePromise;
    const responseBody = (await updateResponse.json()) as {
      errors?: Array<{ message: string }>;
    };
    expect(
      responseBody.errors,
      JSON.stringify(responseBody.errors),
    ).toBeUndefined();

    const variables = updateResponse.request().postDataJSON().variables as {
      input: Record<string, unknown>;
    };
    expect(variables.input).not.toHaveProperty('patientId');
    await expect(page).toHaveURL(new RegExp(`/lab/${orderId}$`));
    await expect(page.getByText(description)).toBeVisible();
  });
});

test.describe('Clinical record creation E2E', () => {
  test.describe.configure({ mode: 'serial' });

  const prisma = createIntegrationPrismaClient();
  const suffix = Date.now();
  let patientId: string;
  let clinicalRecordId: string | undefined;

  test.beforeAll(async () => {
    const patient = await prisma.patient.create({
      data: {
        clinicId: CLINIC_ID,
        firstName: 'Paciente',
        lastName: `Sin Expediente ${suffix}`,
        email: `clinical-record-${suffix}@dentalcore.test`,
        phone: `+521${String(suffix).slice(-10)}`,
        dateOfBirth: new Date('1990-01-15T00:00:00.000Z'),
        gender: 'OTHER',
        emergencyContactName: 'Contacto Playwright',
        emergencyContactPhone: `+522${String(suffix).slice(-10)}`,
      },
    });
    patientId = patient.id;
  });

  test.afterAll(async () => {
    if (clinicalRecordId) {
      await prisma.auditLog.deleteMany({
        where: {
          resourceType: 'ClinicalRecord',
          resourceId: clinicalRecordId,
        },
      });
      await prisma.clinicalRecord.deleteMany({
        where: { id: clinicalRecordId },
      });
    }
    if (patientId) {
      await prisma.patient.deleteMany({ where: { id: patientId } });
    }
    await prisma.$disconnect();
  });

  test('shows a read-only missing-record state without create permission', async ({
    page,
  }) => {
    await seedRoleSession(page, 'assistant');
    await page.goto(`/patients/${patientId}/records`);

    await expect(
      page.getByRole('heading', { name: 'Expediente clínico no creado' }),
    ).toBeVisible();
    await expect(
      page.getByText('No tienes permiso para crear este expediente.'),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Crear expediente clínico' }),
    ).toHaveCount(0);
  });

  test('creates the missing record through the real GraphQL contract', async ({
    page,
  }) => {
    await seedRoleSession(page, 'dentist');

    const missingRecordResponsePromise = page.waitForResponse((response) => {
      const request = response.request();
      return (
        response.url().endsWith('/graphql')
        && request.method() === 'POST'
        && request.postDataJSON()?.operationName === 'ClinicalRecordByPatientId'
      );
    });
    await page.goto(`/patients/${patientId}/records`);
    const missingRecordResponse = await missingRecordResponsePromise;
    const missingRecordBody = (await missingRecordResponse.json()) as {
      data?: { clinicalRecordByPatientId: unknown };
      errors?: Array<{ message: string }>;
    };
    expect(
      missingRecordBody.errors,
      JSON.stringify(missingRecordBody.errors),
    ).toBeUndefined();
    expect(missingRecordBody.data?.clinicalRecordByPatientId).toBeNull();

    const createResponsePromise = page.waitForResponse((response) => {
      const request = response.request();
      return (
        response.url().endsWith('/graphql')
        && request.method() === 'POST'
        && request.postDataJSON()?.operationName === 'CreateRecord'
      );
    });
    await page
      .getByRole('button', { name: 'Crear expediente clínico' })
      .click();
    const createResponse = await createResponsePromise;
    const createBody = (await createResponse.json()) as {
      data?: { createClinicalRecord?: { id: string } };
      errors?: Array<{ message: string }>;
    };
    expect(createBody.errors, JSON.stringify(createBody.errors)).toBeUndefined();
    clinicalRecordId = createBody.data?.createClinicalRecord?.id;
    expect(clinicalRecordId).toBeTruthy();

    const variables = createResponse.request().postDataJSON().variables as {
      input: Record<string, unknown>;
    };
    expect(variables.input).toEqual({ patientId });
    await expect(
      page.getByRole('heading', { name: 'Expediente clínico no creado' }),
    ).toHaveCount(0);
    await expect(page.getByText('Medical History')).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Inventory workflow E2E', () => {
  test.describe.configure({ mode: 'serial' });

  const prisma = createIntegrationPrismaClient();
  const suffix = Date.now();
  const categoryName = `Materiales Playwright ${suffix}`;
  const itemCode = `PW-${suffix}`;
  const itemName = `Resina Playwright ${suffix}`;
  let categoryId: string | undefined;
  let itemId: string | undefined;

  test.afterAll(async () => {
    if (itemId) {
      await prisma.inventoryMovement.deleteMany({
        where: { inventoryItemId: itemId },
      });
      await prisma.inventoryBatch.deleteMany({
        where: { inventoryItemId: itemId },
      });
      await prisma.inventoryItem.deleteMany({ where: { id: itemId } });
    }
    if (categoryId) {
      await prisma.inventoryCategory.deleteMany({ where: { id: categoryId } });
    }
    await prisma.$disconnect();
  });

  test('creates catalog and registers stock through the real GraphQL contract', async ({
    page,
  }) => {
    await seedRoleSession(page, 'inventoryLab');
    await page.goto('/inventory');

    await expect(page.getByRole('heading', { name: 'Inventory' })).toBeVisible();

    await page.getByRole('button', { name: 'Nueva categoría' }).click();
    await page.getByLabel('Nombre de categoría *').fill(categoryName);

    const categoryResponsePromise = page.waitForResponse((response) => {
      const request = response.request();
      return (
        response.url().endsWith('/graphql')
        && request.method() === 'POST'
        && request.postDataJSON()?.operationName === 'CreateInventoryCategory'
      );
    });
    await page.getByRole('button', { name: 'Crear categoría' }).click();
    const categoryResponse = await categoryResponsePromise;
    const categoryBody = (await categoryResponse.json()) as {
      data?: { createInventoryCategory?: { id: string } };
      errors?: Array<{ message: string }>;
    };
    expect(
      categoryBody.errors,
      JSON.stringify(categoryBody.errors),
    ).toBeUndefined();
    categoryId = categoryBody.data?.createInventoryCategory?.id;
    expect(categoryId).toBeTruthy();
    expect(categoryResponse.request().postDataJSON().variables.input).toEqual({
      name: categoryName,
    });

    const newItemButton = page.getByRole('button', { name: 'Nuevo artículo' });
    await expect(newItemButton).toBeEnabled();
    await newItemButton.click();
    await page.getByLabel('Código *').fill(itemCode);
    await page.getByLabel('Nombre *').fill(itemName);
    await page.getByLabel('Categoría *').selectOption({ label: categoryName });
    await page.getByLabel('Stock mínimo').fill('2');

    const itemResponsePromise = page.waitForResponse((response) => {
      const request = response.request();
      return (
        response.url().endsWith('/graphql')
        && request.method() === 'POST'
        && request.postDataJSON()?.operationName === 'CreateInventoryItem'
      );
    });
    await page.getByRole('button', { name: 'Crear artículo' }).click();
    const itemResponse = await itemResponsePromise;
    const itemBody = (await itemResponse.json()) as {
      data?: { createInventoryItem?: { id: string } };
      errors?: Array<{ message: string }>;
    };
    expect(itemBody.errors, JSON.stringify(itemBody.errors)).toBeUndefined();
    itemId = itemBody.data?.createInventoryItem?.id;
    expect(itemId).toBeTruthy();
    expect(itemResponse.request().postDataJSON().variables.input).toEqual({
      categoryId,
      code: itemCode,
      minimumStock: 2,
      name: itemName,
      unitOfMeasure: 'UNIT',
    });

    const itemNameInCard = page
      .locator('[data-slot="card"] p')
      .filter({ hasText: itemName })
      .first();
    await expect(itemNameInCard).toBeVisible();
    await page.getByRole('button', { name: 'Stock In' }).click();
    await page
      .getByLabel('Artículo *')
      .selectOption({ label: `${itemCode} · ${itemName}` });
    await page.getByLabel('Quantity *').fill('3');

    const stockResponsePromise = page.waitForResponse((response) => {
      const request = response.request();
      return (
        response.url().endsWith('/graphql')
        && request.method() === 'POST'
        && request.postDataJSON()?.operationName === 'StockIn'
      );
    });
    await page.getByRole('button', { name: 'Confirm' }).click();
    const stockResponse = await stockResponsePromise;
    const stockBody = (await stockResponse.json()) as {
      data?: {
        registerStockEntry?: {
          resultingStock: number;
        };
      };
      errors?: Array<{ message: string }>;
    };
    expect(stockBody.errors, JSON.stringify(stockBody.errors)).toBeUndefined();
    expect(stockBody.data?.registerStockEntry?.resultingStock).toBe(3);
    expect(stockResponse.request().postDataJSON().variables.input).toEqual({
      inventoryItemId: itemId,
      quantity: 3,
    });

    const itemCard = itemNameInCard.locator(
      'xpath=ancestor::*[@data-slot="card"]',
    );
    await expect(itemCard.getByText('3', { exact: true })).toBeVisible();
  });
});

test.describe('PBAC E2E', () => {
  test('noaccess user sees forbidden on protected routes', async ({ page }) => {
    await loginByRole(page, 'noAccess');

    const protectedPaths = ['/patients', '/staff', '/access'];
    for (const path of protectedPaths) {
      await page.goto(path);
      await expect(page.getByText('Acceso restringido')).toBeVisible();
      await expect(
        page.getByText('Tu usuario no tiene permisos para abrir esta seccion.'),
      ).toBeVisible();
    }
  });

  test('admin can view access control page with roles listed', async ({ page }) => {
    await loginByRole(page, 'admin');
    await page.goto('/access');

    await expect(
      page.getByRole('heading', { name: 'Roles del usuario' }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Crear' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Asignar' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Guardar' })).toBeVisible();
    await expect(page.getByRole('checkbox').first()).toBeEnabled();
  });

  test('auditor sees mutation controls removed or disabled', async ({ page }) => {
    await loginByRole(page, 'auditor');

    await page.goto('/access');
    await expect(
      page.getByRole('heading', { name: 'Roles del usuario' }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Crear' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Asignar' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Guardar' })).toHaveCount(0);
    await expect(page.getByRole('checkbox').first()).toBeDisabled();
    await expect(
      page.getByRole('button', { name: /^Quitar (rol|permiso)/ }),
    ).toHaveCount(0);

    await page.goto('/staff');
    await expect(
      page.getByRole('heading', { name: 'Staff Management' }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Add Member' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Edit' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Deactivate' })).toHaveCount(0);

    await page.goto('/settings');
    await expect(
      page.getByRole('heading', { name: 'Clinic Settings' }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Edit Profile' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Modify Schedule' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Deactivate Clinic' })).toHaveCount(0);
    await expect(page.getByRole('switch', { name: 'SMS Notifications' }))
      .toHaveAttribute('aria-disabled', 'true');
    await expect(page.getByRole('switch', { name: 'Automated Sync' }))
      .toHaveAttribute('aria-disabled', 'true');
  });
});

test.describe('Session E2E', () => {
  test('login then logout redirects to /login', async ({ page }) => {
    await loginByRole(page, 'admin');

    const userButton = page.getByRole('button', { name: /admin@dentalcore\.test/i });
    await userButton.click();

    await page.getByRole('menuitem', { name: 'Cerrar sesión' }).click();

    await page.waitForURL('**/login', { timeout: 10000 });
    await expect(page.getByText('DentalCore').first()).toBeVisible();
  });

  test('session persists across tabs via httpOnly refresh cookie', async ({
    page,
    context,
  }) => {
    await loginByRole(page, 'admin');
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();

    const cookies = await context.cookies();
    const refreshCookie = cookies.find((c) => c.name === 'refresh_token');
    expect(refreshCookie).toBeTruthy();
    expect(refreshCookie!.httpOnly).toBe(true);

    const newPage = await context.newPage();
    await newPage.goto('/dashboard');

    await expect(
      newPage.getByRole('heading', { name: 'Dashboard' }),
    ).toBeVisible();

    await newPage.close();
  });

  test('unauthenticated visit to /dashboard redirects to /login', async ({ page }) => {
    await page.goto('/dashboard');
    await page.waitForURL('**/login', { timeout: 10000 });
    await expect(page.getByText('DentalCore').first()).toBeVisible();
  });

  test('unknown routes show a 404 page when authenticated', async ({
    page,
  }) => {
    await loginByRole(page, 'admin');

    await page.goto('/this-route-does-not-exist');

    await expect(
      page.getByRole('heading', { name: 'Página no encontrada' }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Volver al panel' }),
    ).toHaveAttribute('href', '/dashboard');
  });
});
