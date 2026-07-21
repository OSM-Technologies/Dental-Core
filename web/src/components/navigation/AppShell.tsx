import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { MobileNavigation } from './MobileNavigation';

export function AppShell() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sidebar_collapsed') === 'true');
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => { localStorage.setItem('sidebar_collapsed', String(collapsed)); }, [collapsed]);

  return (
    <div className="flex h-svh overflow-hidden bg-[#F5F7F8]">
      {/* Desktop sidebar */}
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />

      {/* Mobile toggle button */}
      <button
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-3 left-3 z-30 p-2 bg-white rounded-lg border border-[rgba(29,43,46,0.16)] shadow-sm"
        aria-label="Open navigation"
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="2" y="4" width="16" height="1.5" rx="0.75" /><rect x="2" y="9" width="16" height="1.5" rx="0.75" /><rect x="2" y="14" width="16" height="1.5" rx="0.75" />
        </svg>
      </button>

      {/* Mobile drawer */}
      <MobileNavigation open={mobileOpen} onClose={() => setMobileOpen(false)} />

      {/* Content area */}
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
