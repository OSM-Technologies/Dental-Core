import type { INestApplication } from '@nestjs/common';
import {
  expectGraphqlSuccess,
  graphqlRequest,
} from './graphql';

export type TestRole =
  | 'admin'
  | 'dentist'
  | 'assistant'
  | 'reception'
  | 'inventoryLab'
  | 'auditor'
  | 'noAccess';

export const TEST_CREDENTIALS: Record<
  TestRole,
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

const LOGIN_MUTATION = `
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      accessToken
      refreshToken
      user {
        id
        email
        firstName
        lastName
        roles
        permissions
      }
    }
  }
`;

export interface LoginResult {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    roles: string[];
    permissions: string[];
  };
}

export async function loginAs(
  app: INestApplication,
  role: TestRole,
): Promise<LoginResult> {
  const response = await graphqlRequest<{ login: LoginResult }>(app, {
    query: LOGIN_MUTATION,
    variables: { input: TEST_CREDENTIALS[role] },
  });

  const data = expectGraphqlSuccess(response);
  return data.login;
}

export function authHeaders(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}
