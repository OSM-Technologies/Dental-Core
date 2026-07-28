import { useCallback } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { MobileNavigation } from './MobileNavigation';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  selectSidebarCollapsed,
  selectMobileNavigationOpen,
} from '@/store/selectors';
import {
  closeMobileNavigation,
  openMobileNavigation,
  toggleSidebar,
} from '@/store/slices/uiSlice';

export function AppShell() {
  const dispatch = useAppDispatch();
  const collapsed = useAppSelector(selectSidebarCollapsed);
  const mobileOpen = useAppSelector(selectMobileNavigationOpen);
  const closeMobile = useCallback(() => dispatch(closeMobileNavigation()), [dispatch]);

  return (
    <div className="flex h-svh overflow-hidden bg-background">
      <Sidebar collapsed={collapsed} onToggle={() => dispatch(toggleSidebar())} />
      <div className="flex flex-1 flex-col min-w-0">
        <header className="lg:hidden flex shrink-0 items-center gap-3 border-b border-border px-3 py-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => dispatch(openMobileNavigation())}
            className="size-11 shrink-0"
            aria-label="Abrir menu de navegacion"
          >
            <Menu className="size-5" aria-hidden="true" />
          </Button>
          <div className="min-w-0">
            <span className="font-heading text-sm font-bold text-foreground">DentalCore</span>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto"><Outlet /></main>
      </div>
      <MobileNavigation open={mobileOpen} onClose={closeMobile} />
    </div>
  );
}
