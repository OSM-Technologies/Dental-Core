import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { NAVIGATION, canViewNavItem, isActive } from './NavConfig';
import { UserMenu } from './UserMenu';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';

interface Props { open: boolean; onClose: () => void; }

export function MobileNavigation({ open, onClose }: Props) {
  const location = useLocation();
  const visibleNavigation = NAVIGATION.filter(canViewNavItem);

  useEffect(() => {
    onClose();
  }, [location.pathname, onClose]);

  return (
    <Sheet open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent side="left" className="w-64 p-0 flex flex-col">
        <SheetHeader className="p-4 border-b border-border">
          <SheetTitle className="flex items-center gap-2 font-heading">
            <div className="h-8 w-8 rounded-lg bg-secondary flex items-center justify-center text-secondary-foreground font-bold font-heading text-sm">DC</div>
            <span className="text-foreground">DentalCore</span>
          </SheetTitle>
        </SheetHeader>
        <nav className="flex-1 py-2 overflow-y-auto">
          {visibleNavigation.map((item) => {
            const active = isActive(item.path, location.pathname);
            return (
              <Link key={item.path} to={item.path}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 mx-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-muted text-secondary'
                    : 'text-muted-foreground hover:bg-muted/50'
                }`}>
                <item.icon size={20} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <UserMenu />
      </SheetContent>
    </Sheet>
  );
}
