import { Fragment, createElement, type ReactNode } from 'react';

export interface StoredUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
  permissions: string[];
}

export interface SessionData {
  accessToken: string;
  refreshToken: string;
  user: StoredUser;
}

interface ClearSessionOptions {
  redirect?: boolean;
}

const REFRESH_MUTATION = `
  mutation Refresh($input: RefreshInput!) {
    refresh(input: $input) {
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

function readToken(key: 'accessToken' | 'refreshToken'): string | null {
  const token = localStorage.getItem(key);
  return token || null;
}

export function setSession(session: SessionData): void {
  // TODO: Consider migrating from localStorage to httpOnly cookies for token
  // storage. This requires backend Set-Cookie support and CSRF protection.
  localStorage.setItem('accessToken', session.accessToken);
  localStorage.setItem('refreshToken', session.refreshToken);
  localStorage.setItem('user', JSON.stringify(session.user));
}

export function clearSession({ redirect = false }: ClearSessionOptions = {}): void {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');

  if (redirect && window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
}

export function getAccessToken(): string | null {
  return readToken('accessToken');
}

export function getRefreshToken(): string | null {
  return readToken('refreshToken');
}

export function getStoredUser(): StoredUser | null {
  const raw = localStorage.getItem('user');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredUser;
  } catch {
    localStorage.removeItem('user');
    return null;
  }
}

export async function refreshSession(): Promise<SessionData> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    clearSession();
    throw new Error('No refresh token available');
  }

  try {
    const API_URL =
      import.meta.env.VITE_API_URL || 'http://localhost:3000/graphql';
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: REFRESH_MUTATION,
        variables: { input: { refreshToken } },
      }),
    });
    const json = await response.json();

    if (!response.ok) {
      throw new Error(`Refresh failed with status ${response.status}`);
    }

    if (json.errors) {
      throw new Error(json.errors[0]?.message || 'Refresh failed');
    }

    const session = json.data?.refresh as SessionData | undefined;
    if (!session?.accessToken || !session.refreshToken || !session.user) {
      throw new Error('Refresh failed');
    }

    setSession(session);
    return session;
  } catch (error) {
    clearSession();
    throw error instanceof Error ? error : new Error('Refresh failed');
  }
}

export function hasPermission(permission: string): boolean {
  const user = getStoredUser();
  if (!user) return false;
  return user.permissions.includes(permission);
}

export function hasAnyPermission(permissions: string[]): boolean {
  if (permissions.length === 0) return true;
  return permissions.some((permission) => hasPermission(permission));
}

export function hasAllPermissions(permissions: string[]): boolean {
  if (permissions.length === 0) return true;
  return permissions.every((permission) => hasPermission(permission));
}

export function getEffectivePermissions(): string[] {
  return getStoredUser()?.permissions ?? [];
}

export function checkPermissions({
  permission,
  anyPermissions,
  allPermissions,
}: {
  permission?: string;
  anyPermissions?: string[];
  allPermissions?: string[];
}): boolean {
  const requiredAll = [
    ...(permission ? [permission] : []),
    ...(allPermissions ?? []),
  ];
  return (
    hasAllPermissions(requiredAll) &&
    (!anyPermissions || hasAnyPermission(anyPermissions))
  );
}

interface CanProps {
  permission?: string;
  anyPermissions?: string[];
  allPermissions?: string[];
  fallback?: ReactNode;
  children: ReactNode;
}

export function Can({
  permission,
  anyPermissions,
  allPermissions,
  fallback = null,
  children,
}: CanProps): ReactNode {
  return checkPermissions({ permission, anyPermissions, allPermissions })
    ? createElement(Fragment, null, children)
    : fallback;
}
