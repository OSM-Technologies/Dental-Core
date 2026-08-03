import type { INestApplication } from '@nestjs/common';
import {
  TEST_CREDENTIALS,
  type LoginResult,
  loginAs,
} from './helpers/auth';
import {
  expectGraphqlError,
  expectGraphqlSuccess,
  graphqlRequest,
} from './helpers/graphql';
import { createIntegrationPrismaClient } from './helpers/prisma';
import {
  USER_IDS,
  cleanupCreatedData,
  createUser,
} from './helpers/data';
import { createTestApp } from './helpers/test-app';

const REFRESH_MUTATION = `
  mutation Refresh($input: RefreshInput!) {
    refresh(input: $input) {
      accessToken
      user { id email roles permissions }
    }
  }
`;

const LOGOUT_MUTATION = `
  mutation Logout {
    logout { success }
  }
`;

const PATIENTS_QUERY = `
  query Patients {
    patients { items { id firstName lastName } total }
  }
`;

const RECEPTION_OPERATIONAL_OPTIONS_QUERY = `
  query ReceptionOperationalOptions {
    appointmentProfessionals { id name specialty }
    treatmentOptions { id name price estimatedDuration }
  }
`;

const EFFECTIVE_PERMISSIONS_QUERY = `
  query EffectivePermissions($userId: String!) {
    effectivePermissions(userId: $userId) {
      userId
      email
      roles
      permissions
      directPermissions { code allowed }
    }
  }
`;

const ASSIGN_USER_PERMISSION = `
  mutation AssignUserPermission($input: UserPermissionInput!) {
    assignUserPermission(input: $input) {
      userId
      permissions
      directPermissions { code allowed }
    }
  }
`;

const REMOVE_USER_PERMISSION = `
  mutation RemoveUserPermission($userId: String!, $permissionCode: String!) {
    removeUserPermission(userId: $userId, permissionCode: $permissionCode) {
      userId
      permissions
    }
  }
`;

describe('Auth and PBAC GraphQL integration', () => {
  let app: INestApplication;
  const prisma = createIntegrationPrismaClient();

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await prisma.userPermission.deleteMany({
      where: { userId: USER_IDS.noAccess },
    });
    await prisma.session.deleteMany({ where: { userId: USER_IDS.noAccess } });
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  async function refresh(refreshCookie: string) {
    const response = await graphqlRequest<{ refresh: LoginResult }>(app, {
      query: REFRESH_MUTATION,
      variables: { input: {} },
      cookie: refreshCookie,
    });
    const setCookie = response.headers['set-cookie'];
    const cookieHeader = Array.isArray(setCookie) ? setCookie[0] : setCookie;
    return {
      ...response,
      refreshCookie: cookieHeader?.split(';')[0],
    };
  }

  it('rotates refresh tokens, rejects reuse, and revokes sessions on logout', async () => {
    const dentist = await loginAs(app, 'dentist');

    const refreshResponse = await refresh(dentist.refreshCookie!);
    const refreshed = expectGraphqlSuccess(refreshResponse).refresh;
    expect(refreshResponse.refreshCookie).toMatch(/^refresh_token=/);
    expect(refreshResponse.refreshCookie).not.toBe(dentist.refreshCookie);

    const reuseResponse = await refresh(dentist.refreshCookie!);
    expectGraphqlError(reuseResponse, /Session revoked/i);

    const logoutResponse = await graphqlRequest<{ logout: { success: boolean } }>(
      app,
      {
        query: LOGOUT_MUTATION,
        token: refreshed.accessToken,
      },
    );
    expect(expectGraphqlSuccess(logoutResponse).logout.success).toBe(true);

    const afterLogout = await refresh(refreshResponse.refreshCookie!);
    expectGraphqlError(afterLogout, /Session revoked/i);
  });

  it('rejects login for inactive users', async () => {
    const user = await createUser(prisma, {
      email: 'inactive-itest@dentalcore.test',
      password: 'Inactive123!',
      status: 'DISABLED',
    });

    try {
      const response = await graphqlRequest(app, {
        query: `
          mutation Login($input: LoginInput!) {
            login(input: $input) { accessToken }
          }
        `,
        variables: {
          input: { email: user.email, password: 'Inactive123!' },
        },
      });
      expectGraphqlError(response, /Invalid credentials/i);
    } finally {
      await cleanupCreatedData(prisma, { userIds: [user.id] });
    }
  });

  it('enforces forbidden access for users without permissions', async () => {
    const noAccess = await loginAs(app, 'noAccess');

    const response = await graphqlRequest(app, {
      query: PATIENTS_QUERY,
      token: noAccess.accessToken,
    });

    expectGraphqlError(response, /Missing required permissions: patient.read/i);
  });

  it('limits reception to operational options without exposing administrative catalogs', async () => {
    const reception = await loginAs(app, 'reception');

    const operational = await graphqlRequest<{
      appointmentProfessionals: Array<{ id: string }>;
      treatmentOptions: Array<{ id: string }>;
    }>(app, {
      query: RECEPTION_OPERATIONAL_OPTIONS_QUERY,
      token: reception.accessToken,
    });
    const operationalData = expectGraphqlSuccess(operational);
    expect(operationalData.appointmentProfessionals.length).toBeGreaterThan(0);
    expect(operationalData.treatmentOptions.length).toBeGreaterThan(0);

    for (const [query, permission] of [
      ['query { treatments { id } }', 'treatment.read'],
      ['query { staff { id } }', 'staff.read'],
      ['query { clinicSettings { id } }', 'clinic_settings.read'],
    ] as const) {
      const response = await graphqlRequest(app, {
        query,
        token: reception.accessToken,
      });
      expectGraphqlError(response, new RegExp(permission.replace('.', '\\.'), 'i'));
    }
  });

  it('allows assistants to create patients through the protected GraphQL mutation', async () => {
    const assistant = await loginAs(app, 'assistant');
    const suffix = Date.now().toString();
    let patientId: string | undefined;

    try {
      const response = await graphqlRequest<{
        createPatient: { id: string; firstName: string };
      }>(app, {
        query: `
          mutation CreatePatient($input: CreatePatientInput!) {
            createPatient(input: $input) { id firstName }
          }
        `,
        variables: {
          input: {
            firstName: 'Asistente',
            lastName: `QA ${suffix}`,
            phone: `555${suffix.slice(-7).padStart(7, '0')}`,
            dateOfBirth: '1990-01-01',
            emergencyContactName: 'Contacto QA',
            emergencyContactPhone: `556${suffix.slice(-7).padStart(7, '0')}`,
          },
        },
        token: assistant.accessToken,
      });

      const data = expectGraphqlSuccess(response);
      patientId = data.createPatient.id;
      expect(data.createPatient.firstName).toBe('Asistente');
    } finally {
      if (patientId) {
        await cleanupCreatedData(prisma, { patientIds: [patientId] });
      }
    }
  });

  it('requires all permissions for AND-protected PBAC queries and honors direct grants', async () => {
    const noAccess = await loginAs(app, 'noAccess');
    const userRead = await prisma.permission.findUniqueOrThrow({
      where: { code: 'user.read' },
    });
    const permissionRead = await prisma.permission.findUniqueOrThrow({
      where: { code: 'permission.read' },
    });

    await prisma.userPermission.create({
      data: {
        userId: USER_IDS.noAccess,
        permissionId: userRead.id,
        allowed: true,
        assignedById: USER_IDS.admin,
      },
    });

    const missingOne = await graphqlRequest(app, {
      query: EFFECTIVE_PERMISSIONS_QUERY,
      variables: { userId: USER_IDS.admin },
      token: noAccess.accessToken,
    });
    expectGraphqlError(missingOne, /permission\.read/i);

    await prisma.userPermission.create({
      data: {
        userId: USER_IDS.noAccess,
        permissionId: permissionRead.id,
        allowed: true,
        assignedById: USER_IDS.admin,
      },
    });

    const allowed = await graphqlRequest<{
      effectivePermissions: { userId: string; permissions: string[] };
    }>(app, {
      query: EFFECTIVE_PERMISSIONS_QUERY,
      variables: { userId: USER_IDS.admin },
      token: noAccess.accessToken,
    });

    expect(expectGraphqlSuccess(allowed).effectivePermissions.userId).toBe(
      USER_IDS.admin,
    );
  });

  it('honors inherited role permissions and removes them when the role is inactive', async () => {
    const roleCode = `IT_PATIENT_READER_${Date.now()}`;
    const user = await createUser(prisma, { withStaff: true });
    const patientRead = await prisma.permission.findUniqueOrThrow({
      where: { code: 'patient.read' },
    });
    const role = await prisma.role.create({
      data: {
        code: roleCode,
        name: roleCode,
        description: 'Integration test role',
        rolePermissions: {
          create: { permissionId: patientRead.id },
        },
      },
    });
    await prisma.userRole.create({
      data: { userId: user.id, roleId: role.id, assignedById: USER_IDS.admin },
    });

    try {
      const login = await graphqlRequest<{ login: LoginResult }>(app, {
        query: `
          mutation Login($input: LoginInput!) {
            login(input: $input) {
              accessToken user { id email roles permissions }
            }
          }
        `,
        variables: { input: { email: user.email, password: 'Test123!' } },
      });
      const session = expectGraphqlSuccess(login).login;
      expect(session.user.permissions).toContain('patient.read');

      const allowed = await graphqlRequest(app, {
        query: PATIENTS_QUERY,
        token: session.accessToken,
      });
      expectGraphqlSuccess(allowed);

      await prisma.role.update({
        where: { id: role.id },
        data: { isActive: false },
      });

      const forbidden = await graphqlRequest(app, {
        query: PATIENTS_QUERY,
        token: session.accessToken,
      });
      expectGraphqlError(forbidden, /patient\.read/i);
    } finally {
      await cleanupCreatedData(prisma, {
        userIds: [user.id],
        roleCodes: [roleCode],
      });
    }
  });

  it('invalidates refresh sessions after PBAC changes', async () => {
    const admin = await loginAs(app, 'admin');
    const noAccess = await loginAs(app, 'noAccess');

    const response = await graphqlRequest(app, {
      query: ASSIGN_USER_PERMISSION,
      variables: {
        input: {
          userId: USER_IDS.noAccess,
          permissionCode: 'patient.read',
          allowed: true,
        },
      },
      token: admin.accessToken,
    });
    expectGraphqlSuccess(response);

    const refreshResponse = await refresh(noAccess.refreshCookie!);
    expectGraphqlError(refreshResponse, /Session revoked/i);
  });

  it('blocks self-escalation and writes an audit log', async () => {
    const user = await createUser(prisma);
    const permissionCodes = ['permission.assign', 'user.update'];
    const permissions = await prisma.permission.findMany({
      where: { code: { in: permissionCodes } },
    });
    await prisma.userPermission.createMany({
      data: permissions.map((permission) => ({
        userId: user.id,
        permissionId: permission.id,
        allowed: true,
        assignedById: USER_IDS.admin,
      })),
    });

    try {
      const login = await graphqlRequest<{ login: LoginResult }>(app, {
        query: `
          mutation Login($input: LoginInput!) {
            login(input: $input) {
              accessToken user { id email roles permissions }
            }
          }
        `,
        variables: { input: { email: user.email, password: 'Test123!' } },
      });
      const session = expectGraphqlSuccess(login).login;

      const escalation = await graphqlRequest(app, {
        query: ASSIGN_USER_PERMISSION,
        variables: {
          input: {
            userId: user.id,
            permissionCode: 'patient.deactivate',
            allowed: true,
          },
        },
        token: session.accessToken,
      });
      expectGraphqlError(escalation, /Self-escalation is not allowed/i);

      const auditLog = await prisma.auditLog.findFirst({
        where: {
          userId: user.id,
          action: 'PBAC_ESCALATION_BLOCKED',
          resourceId: user.id,
        },
      });
      expect(auditLog).not.toBeNull();
    } finally {
      await cleanupCreatedData(prisma, { userIds: [user.id] });
    }
  });

  it('blocks removing the last PBAC administrator permission', async () => {
    const admin = await loginAs(app, 'admin');

    const response = await graphqlRequest(app, {
      query: REMOVE_USER_PERMISSION,
      variables: {
        userId: USER_IDS.admin,
        permissionCode: 'permission.assign',
      },
      token: admin.accessToken,
    });

    expectGraphqlError(response, /last PBAC administrator/i);
  });

  it('treats inactive users as forbidden even with an old access token', async () => {
    const user = await createUser(prisma, { withStaff: true });
    const permission = await prisma.permission.findUniqueOrThrow({
      where: { code: 'patient.read' },
    });
    await prisma.userPermission.create({
      data: {
        userId: user.id,
        permissionId: permission.id,
        allowed: true,
        assignedById: USER_IDS.admin,
      },
    });

    try {
      const login = await graphqlRequest<{ login: LoginResult }>(app, {
        query: `
          mutation Login($input: LoginInput!) {
            login(input: $input) {
              accessToken user { id email roles permissions }
            }
          }
        `,
        variables: { input: { email: user.email, password: 'Test123!' } },
      });
      const session = expectGraphqlSuccess(login).login;

      await prisma.user.update({
        where: { id: user.id },
        data: { status: 'DISABLED' },
      });

      const response = await graphqlRequest(app, {
        query: PATIENTS_QUERY,
        token: session.accessToken,
      });
      expectGraphqlError(response, /User is not active/i);
    } finally {
      await cleanupCreatedData(prisma, { userIds: [user.id] });
    }
  });

  it('rejects a password change without the correct current password', async () => {
    const user = await createUser(prisma, {
      password: 'Original123!',
    });

    try {
      const login = await graphqlRequest<{ login: LoginResult }>(app, {
        query: `
          mutation Login($input: LoginInput!) {
            login(input: $input) {
              accessToken user { id email roles permissions }
            }
          }
        `,
        variables: { input: { email: user.email, password: 'Original123!' } },
      });
      const session = expectGraphqlSuccess(login).login;

      const wrongCurrent = await graphqlRequest(app, {
        query: `
          mutation ChangeMyPassword($input: ChangeMyPasswordInput!) {
            changeMyPassword(input: $input)
          }
        `,
        variables: {
          input: {
            currentPassword: 'WrongCurrent123!',
            newPassword: 'NewPass123!',
          },
        },
        token: session.accessToken,
      });
      expectGraphqlError(wrongCurrent, /Invalid current password/i);

      const loginAfter = await graphqlRequest<{ login: LoginResult }>(app, {
        query: `
          mutation Login($input: LoginInput!) {
            login(input: $input) {
              accessToken user { id email roles permissions }
            }
          }
        `,
        variables: { input: { email: user.email, password: 'Original123!' } },
      });
      expectGraphqlSuccess(loginAfter);

      const success = await graphqlRequest(app, {
        query: `
          mutation ChangeMyPassword($input: ChangeMyPasswordInput!) {
            changeMyPassword(input: $input)
          }
        `,
        variables: {
          input: {
            currentPassword: 'Original123!',
            newPassword: 'NewPass123!',
          },
        },
        token: session.accessToken,
      });
      expectGraphqlSuccess(success);
    } finally {
      await cleanupCreatedData(prisma, { userIds: [user.id] });
    }
  });
});
