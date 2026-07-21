import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apolloClient } from '@/lib/apollo';

interface Props {
  collapsed?: boolean;
}

export function UserMenu({ collapsed = false }: Props) {
  const navigate = useNavigate();
  const [user, setUser] = useState<{ firstName: string; lastName: string; email: string } | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (stored) {
      try { setUser(JSON.parse(stored)); } catch {}
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    apolloClient.clearStore().then(() => navigate('/login'));
  };

  const initials = user ? `${user.firstName[0]}${user.lastName[0]}`.toUpperCase() : '??';

  return (
    <div className={`border-t border-[rgba(29,43,46,0.06)] p-3 ${collapsed ? 'flex flex-col items-center' : ''}`}>
      {!collapsed ? (
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-[#4FC3F7] flex items-center justify-center text-[#1D2B2E] font-bold font-heading text-xs shrink-0">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-[#1D2B2E] truncate">
              {user ? `${user.firstName} ${user.lastName}` : 'Loading...'}
            </div>
            <div className="text-xs text-[rgba(29,43,46,0.50)] truncate">{user?.email || ''}</div>
          </div>
          <button
            onClick={handleLogout}
            className="p-1.5 rounded-lg text-[rgba(29,43,46,0.40)] hover:bg-red-50 hover:text-red-500 transition-colors"
            aria-label="Cerrar sesión"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M7 3H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" />
              <path d="M12 12l3-3-3-3" />
              <path d="M15 9H7" />
            </svg>
          </button>
        </div>
      ) : (
        <button
          onClick={handleLogout}
          className="p-1.5 rounded-lg text-[rgba(29,43,46,0.40)] hover:bg-red-50 hover:text-red-500 transition-colors"
          aria-label="Cerrar sesión"
          title={`${user ? `${user.firstName} ${user.lastName}` : ''} — Cerrar sesión`}
        >
          <div className="h-8 w-8 rounded-full bg-[#4FC3F7] flex items-center justify-center text-[#1D2B2E] font-bold font-heading text-xs">
            {initials}
          </div>
        </button>
      )}
    </div>
  );
}
