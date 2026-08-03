import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { TEST_CREDENTIALS, loginAs } from './helpers/auth';
import {
  expectGraphqlError,
  expectGraphqlSuccess,
  graphqlRequest,
} from './helpers/graphql';
import { createTestApp } from './helpers/test-app';

describe('API (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET / returns 404 (GraphQL-only API)', async () => {
    await request(app.getHttpServer()).get('/').expect(404);
  });

  it('POST /graphql login rejects invalid credentials', async () => {
    const response = await graphqlRequest(app, {
      query: `
        mutation Login($input: LoginInput!) {
          login(input: $input) { accessToken user { id email } }
        }
      `,
      variables: {
        input: { email: 'noexist@dentalcore.test', password: 'Wrong123!' },
      },
    });

    expectGraphqlError(response, /Invalid credentials/i);
  });

  it('POST /graphql login accepts deterministic admin credentials', async () => {
    const result = await loginAs(app, 'admin');

    expect(result.accessToken).toBeDefined();
    expect(result.refreshCookie).toMatch(/^refresh_token=/);
    expect(result.user.email).toBe(TEST_CREDENTIALS.admin.email);
    expect(result.user.roles).toContain('ADMIN');
  });

  it('POST /graphql protected query fails without token', async () => {
    const response = await graphqlRequest(app, {
      query: 'query { clinicSettings { id name } }',
    });

    expectGraphqlError(response, /No token provided/i);
  });

  it('POST /graphql protected query succeeds with token', async () => {
    const admin = await loginAs(app, 'admin');
    const response = await graphqlRequest<{ clinicSettings: { name: string } }>(
      app,
      {
        query: 'query { clinicSettings { id name } }',
        token: admin.accessToken,
      },
    );

    const data = expectGraphqlSuccess(response);
    expect(data.clinicSettings.name).toContain('DentalCore');
  });
});
