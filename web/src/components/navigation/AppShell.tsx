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
      <Button
        variant="outline"
        size="icon"
        onClick={() => dispatch(openMobileNavigation())}
        className="lg:hidden fixed top-3 left-3 z-30 shadow-sm bg-background"
        aria-label="Open navigation"
      >
        <Menu className="size-5" />
      </Button>
      <MobileNavigation open={mobileOpen} onClose={closeMobile} />
      <main className="flex-1 overflow-y-auto"><Outlet /></main>
    </div>
  );
}
