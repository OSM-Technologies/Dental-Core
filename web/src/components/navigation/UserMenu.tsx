import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { gql } from '@apollo/client';
import { apolloClient } from '@/lib/apollo';
import { clearSession, getStoredUser } from '@/lib/auth';
import { LogOut } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { buttonVariants } from '@/components/ui/button';
import { roleLabel } from '@/lib/labels';

interface Props { collapsed?: boolean; }

const LOGOUT_MUTATION = gql`
  mutation Logout {
    logout {
      success
    }
  }
`;

export function UserMenu({ collapsed = false }: Props) {
  const navigate = useNavigate();
  const [user] = useState(getStoredUser);

  const handleLogout = async () => {
    try {
      await apolloClient.mutate({ mutation: LOGOUT_MUTATION });
    } catch {
      // Local cleanup must still happen when the server session is already gone.
    } finally {
      clearSession();
      try {
        await apolloClient.clearStore();
      } finally {
        navigate('/login', { replace: true });
      }
    }
  };

  const initials = user
    ? `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase() ||
      '??'
    : '??';

  return (
    <div className={`border-t border-border p-3 ${collapsed ? 'flex flex-col items-center' : ''}`}>
      <DropdownMenu>
        <DropdownMenuTrigger
          type="button"
          className={buttonVariants({
            variant: 'ghost',
            size: collapsed ? 'icon-sm' : 'default',
            className: collapsed ? '' : 'w-full justify-start gap-3 h-auto py-2',
          })}
        >
          <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold font-heading text-xs shrink-0">{initials}</div>
          {!collapsed && (
            <div className="flex-1 min-w-0 text-left">
              <div className="text-sm font-medium text-foreground truncate">{user ? `${user.firstName} ${user.lastName}` : 'Cargando...'}</div>
              <div className="text-xs text-muted-foreground truncate">{user?.email || ''}</div>
            </div>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side="top" className="w-56">
          <DropdownMenuGroup>
            <DropdownMenuLabel>
              <div className="text-sm font-medium">{user ? `${user.firstName} ${user.lastName}` : 'Cargando...'}</div>
              <div className="text-xs text-muted-foreground font-normal">{user?.email || ''}</div>
              {user?.roles?.length ? (
                <div className="text-xs text-muted-foreground font-normal">
                  {user.roles.map(roleLabel).join(' · ')}
                </div>
              ) : null}
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={handleLogout} variant="destructive">
              <LogOut />
              <span>Cerrar sesión</span>
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
