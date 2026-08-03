import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, Outlet, useNavigate } from 'react-router-dom';
import {
  checkPermissions,
  clearSession,
  getAccessToken,
  onSessionEvent,
  refreshSession,
} from '@/lib/auth';
import { ForbiddenPage } from '@/components/shared/ForbiddenPage';

type AuthState = 'authenticated' | 'refreshing' | 'unauthenticated';

function getInitialAuthState(): AuthState {
  if (getAccessToken()) return 'authenticated';
  return 'refreshing';
}

export function ProtectedRoute({ children }: { children?: ReactNode }) {
  const [authState, setAuthState] = useState<AuthState>(getInitialAuthState);
  const navigate = useNavigate();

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

  useEffect(() => {
    return onSessionEvent((event) => {
      if (event === 'logged-out') {
        clearSession();
        setAuthState('unauthenticated');
        navigate('/login', { replace: true });
      }
    });
  }, [navigate]);

  if (authState === 'refreshing') return null;
  if (authState === 'unauthenticated') return <Navigate to="/login" replace />;

  return children ? <>{children}</> : <Outlet />;
}

export { ForbiddenPage as Forbidden };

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
  return checkPermissions({ permission, anyPermissions, allPermissions }) ? (
    <>{children}</>
  ) : (
    <ForbiddenPage />
  );
}
