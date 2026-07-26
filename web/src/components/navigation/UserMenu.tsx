import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apolloClient } from '@/lib/apollo';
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

interface Props { collapsed?: boolean; }

export function UserMenu({ collapsed = false }: Props) {
  const navigate = useNavigate();
  const [user] = useState<{ firstName: string; lastName: string; email: string } | null>(() => {
    const stored = localStorage.getItem('user');
    if (!stored) return null;
    try {
      return JSON.parse(stored);
    } catch {
      return null;
    }
  });

  const handleLogout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    apolloClient.clearStore().then(() => navigate('/login'));
  };

  const initials = user ? `${user.firstName[0]}${user.lastName[0]}`.toUpperCase() : '??';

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
              <div className="text-sm font-medium text-foreground truncate">{user ? `${user.firstName} ${user.lastName}` : 'Loading...'}</div>
              <div className="text-xs text-muted-foreground truncate">{user?.email || ''}</div>
            </div>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side="top" className="w-56">
          <DropdownMenuGroup>
            <DropdownMenuLabel>
              <div className="text-sm font-medium">{user ? `${user.firstName} ${user.lastName}` : 'Loading...'}</div>
              <div className="text-xs text-muted-foreground font-normal">{user?.email || ''}</div>
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleLogout} variant="destructive">
            <LogOut className="size-4" />
            <span>Cerrar sesión</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
