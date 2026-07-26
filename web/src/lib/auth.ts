export interface StoredUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
  permissions: string[];
}

export function getStoredUser(): StoredUser | null {
  const raw = localStorage.getItem('user');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredUser;
  } catch {
    return null;
  }
}

export function hasPermission(permission: string): boolean {
  const user = getStoredUser();
  if (!user) return false;
  return user.permissions.includes('*') || user.permissions.includes(permission);
}
