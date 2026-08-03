import { Fragment, createElement, type ReactNode } from 'react';
import { getApiUrl } from './env';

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

export type SessionEvent = 'logged-in' | 'logged-out';

const REFRESH_MUTATION = `
  mutation Refresh {
    refresh(input: {}) {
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

let memoryAccessToken: string | null = null;
let memoryRefreshToken: string | null = null;
let memoryUser: StoredUser | null = null;

const SESSION_CHANNEL_NAME = 'dentalcore-auth';

function bootstrapFromWindow(): void {
  if (memoryAccessToken || memoryUser) return;
  const initial = (window as unknown as { __INITIAL_SESSION__?: SessionData })
    .__INITIAL_SESSION__;
  if (initial?.accessToken && initial.user) {
    memoryAccessToken = initial.accessToken;
    memoryRefreshToken = initial.refreshToken ?? null;
    memoryUser = initial.user;
  }
}

export function setSession(session: SessionData): void {
  bootstrapFromWindow();
  memoryAccessToken = session.accessToken;
  memoryRefreshToken = session.refreshToken;
  memoryUser = session.user;
  broadcastSessionEvent('logged-in');
}

export function clearSession(): void {
  const hadSession = !!memoryAccessToken || !!memoryUser;
  memoryAccessToken = null;
  memoryRefreshToken = null;
  memoryUser = null;
  if (hadSession) broadcastSessionEvent('logged-out');
}

export function getAccessToken(): string | null {
  bootstrapFromWindow();
  return memoryAccessToken;
}

export function getRefreshToken(): string | null {
  bootstrapFromWindow();
  return memoryRefreshToken;
}

export function getStoredUser(): StoredUser | null {
  bootstrapFromWindow();
  return memoryUser;
}

export async function refreshSession(): Promise<SessionData> {
  try {
    const response = await fetch(getApiUrl(), {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: REFRESH_MUTATION,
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

function broadcastSessionEvent(event: SessionEvent): void {
  if (typeof BroadcastChannel === 'undefined') return;
  try {
    new BroadcastChannel(SESSION_CHANNEL_NAME).postMessage(event);
  } catch {
    // Channel closed or unavailable — sync is best-effort.
  }
}

export function onSessionEvent(callback: (event: SessionEvent) => void): () => void {
  if (typeof BroadcastChannel === 'undefined') return () => undefined;

  const channel = new BroadcastChannel(SESSION_CHANNEL_NAME);
  channel.onmessage = (message: MessageEvent) => {
    if (message.data === 'logged-in' || message.data === 'logged-out') {
      callback(message.data as SessionEvent);
    }
  };

  return () => channel.close();
}
