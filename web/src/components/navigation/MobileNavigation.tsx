import { useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { NAVIGATION, FUTURE_NAV, canViewNavItem, isActive } from './NavConfig';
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
          {visibleNavigation.map((item) => (
            <NavLink key={item.path} to={item.path}
              className={({ isActive: active }) =>
                `flex items-center gap-3 mx-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active || isActive(item.path, location.pathname)
                    ? 'bg-muted text-secondary'
                    : 'text-muted-foreground hover:bg-muted/50'
                }`}>
              <item.icon size={20} />
              <span>{item.label}</span>
            </NavLink>
          ))}
          <div className="mx-4 mt-3 mb-1">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground/40 font-semibold">Próximamente</span>
          </div>
          {FUTURE_NAV.map((item) => (
            <div key={item.path}
              className="flex items-center gap-3 mx-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground/30 cursor-not-allowed">
              <item.icon size={20} />
              <span>{item.label}</span>
            </div>
          ))}
        </nav>
        <UserMenu />
      </SheetContent>
    </Sheet>
  );
}
