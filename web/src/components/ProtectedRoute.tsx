import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import {
  clearSession,
  getAccessToken,
  getRefreshToken,
  hasAllPermissions,
  hasAnyPermission,
  refreshSession,
} from '@/lib/auth';

type AuthState = 'authenticated' | 'refreshing' | 'unauthenticated';

function getInitialAuthState(): AuthState {
  if (getAccessToken()) return 'authenticated';
  if (getRefreshToken()) return 'refreshing';
  return 'unauthenticated';
}

export function ProtectedRoute({ children }: { children?: ReactNode }) {
  const [authState, setAuthState] = useState<AuthState>(getInitialAuthState);

  useEffect(() => {
    if (authState !== 'refreshing') return;

    let cancelled = false;

    refreshSession()
      .then(() => {
        if (!cancelled) {
          setAuthState(getAccessToken() ? 'authenticated' : 'unauthenticated');
        }
      })
      .catch(() => {
        clearSession();
        if (!cancelled) setAuthState('unauthenticated');
      });

    return () => {
      cancelled = true;
    };
  }, [authState]);

  if (authState === 'refreshing') return null;
  if (authState === 'unauthenticated') return <Navigate to="/login" replace />;

  return children ? <>{children}</> : <Outlet />;
}

export function Forbidden() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="max-w-md rounded-lg border border-border bg-card p-6 text-center shadow-sm">
        <h1 className="font-heading text-xl font-semibold text-foreground">
          Acceso restringido
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Tu usuario no tiene permisos para abrir esta seccion.
        </p>
      </div>
    </div>
  );
}

export function PermissionRoute({
  permission,
  anyPermissions,
  allPermissions,
  children,
}: {
  permission?: string;
  anyPermissions?: string[];
  allPermissions?: string[];
  children: ReactNode;
}) {
  const requiredAll = [
    ...(permission ? [permission] : []),
    ...(allPermissions ?? []),
  ];
  const allowed =
    hasAllPermissions(requiredAll) &&
    (!anyPermissions || hasAnyPermission(anyPermissions));

  return allowed ? <>{children}</> : <Forbidden />;
}
