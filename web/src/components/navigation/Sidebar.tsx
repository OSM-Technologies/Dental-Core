import { PanelLeftOpen, PanelLeftClose } from 'lucide-react';

interface SidebarProps { collapsed: boolean; onToggle: () => void; }

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  return (
    <aside className={collapsed ? 'w-16' : 'w-56'}>
      <nav>
        <div className="px-2 mt-2">
          <button
            type="button"
            onClick={onToggle}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            data-version="minimal-test"
          >
            {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
          </button>
        </div>
      </nav>
    </aside>
  );
}
