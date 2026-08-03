import type { INestApplication } from '@nestjs/common';
import request from 'supertest';

interface GraphqlRequestOptions {
  query: string;
  variables?: Record<string, unknown>;
  token?: string;
  cookie?: string;
}

interface GraphqlResponse<T> {
  status: number;
  body: { data?: T; errors?: Array<{ message: string }> };
  headers: Record<string, string | string[] | undefined>;
}

export async function graphqlRequest<T = Record<string, unknown>>(
  app: INestApplication,
  { query, variables, token, cookie }: GraphqlRequestOptions,
): Promise<GraphqlResponse<T>> {
  const req = request(app.getHttpServer())
    .post('/graphql')
    .set('Content-Type', 'application/json');

  if (token) req.set('Authorization', `Bearer ${token}`);
  if (cookie) req.set('Cookie', cookie);

  const response = await req.send({ query, variables });
  return {
    status: response.status,
    body: response.body as GraphqlResponse<T>['body'],
    headers: response.headers,
  };
}

export function expectGraphqlSuccess<T>(
  response: { body: { data?: T; errors?: unknown } },
): T {
  expect(response.body.errors).toBeUndefined();
  expect(response.body.data).toBeDefined();
  return response.body.data as T;
}

export function expectGraphqlError(
  response: { body: { errors?: Array<{ message: string }> } },
  message: RegExp | string,
): void {
  expect(response.body.errors).toBeDefined();
  const errorMessages = response.body.errors?.map((error) => error.message) ?? [];
  if (message instanceof RegExp) {
    expect(errorMessages.join('\n')).toMatch(message);
  } else {
    expect(errorMessages.join('\n')).toContain(message);
  }
}
