import { useCallback, useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { MobileNavigation } from './MobileNavigation';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function AppShell() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sidebar_collapsed') === 'true');
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeMobileNavigation = useCallback(() => setMobileOpen(false), []);

  useEffect(() => { localStorage.setItem('sidebar_collapsed', String(collapsed)); }, [collapsed]);

  return (
    <div className="flex h-svh overflow-hidden bg-background">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      <Button
        variant="outline"
        size="icon"
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-3 left-3 z-30 shadow-sm bg-background"
        aria-label="Open navigation"
      >
        <Menu className="size-5" />
      </Button>
      <MobileNavigation open={mobileOpen} onClose={closeMobileNavigation} />
      <main className="flex-1 overflow-y-auto"><Outlet /></main>
    </div>
  );
}
