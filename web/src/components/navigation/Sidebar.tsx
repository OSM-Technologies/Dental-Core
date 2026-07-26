import { NavLink, useLocation } from 'react-router-dom';
import { NAVIGATION, FUTURE_NAV, canViewNavItem, isActive } from './NavConfig';
import { UserMenu } from './UserMenu';
import { PanelLeftOpen, PanelLeftClose } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface SidebarProps { collapsed: boolean; onToggle: () => void; }

function NavItem({ item, collapsed }: { item: typeof NAVIGATION[0]; collapsed: boolean }) {
  const location = useLocation();
  const link = (
    <NavLink to={item.path} aria-label={collapsed ? item.label : undefined}
      className={({ isActive: active }) =>
        `flex items-center gap-3 mx-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
          active || isActive(item.path, location.pathname)
            ? 'bg-muted text-secondary'
            : 'text-muted-foreground hover:bg-muted/50'
        }`}>
      <item.icon size={20} />
      {!collapsed && <span>{item.label}</span>}
    </NavLink>
  );

  if (collapsed) {
    return (
      <Tooltip key={item.path}>
        <TooltipTrigger render={link} />
        <TooltipContent side="right" className="ml-2">{item.label}</TooltipContent>
      </Tooltip>
    );
  }
  return link;
}

function FutureNavItem({ item, collapsed }: { item: typeof FUTURE_NAV[0]; collapsed: boolean }) {
  const el = (
    <div aria-disabled="true"
      className={`flex items-center gap-3 mx-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors opacity-40 cursor-not-allowed ${collapsed ? 'justify-center' : ''}`}>
      <item.icon size={20} />
      {!collapsed && <span>{item.label}</span>}
    </div>
  );

  if (collapsed) {
    return (
      <Tooltip key={item.path}>
        <TooltipTrigger render={el} />
        <TooltipContent side="right" className="ml-2">{item.label}</TooltipContent>
      </Tooltip>
    );
  }
  return el;
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const visibleNavigation = NAVIGATION.filter(canViewNavItem);

  return (
    <aside className={`hidden lg:flex flex-col bg-card border-r border-border transition-all duration-200 ${
      collapsed ? 'w-16' : 'w-56'}`}>
      <div className="flex items-center gap-2 px-3 py-4 border-b border-border">
        <div className="h-8 w-8 rounded-lg bg-secondary flex items-center justify-center text-secondary-foreground font-bold font-heading text-sm shrink-0">DC</div>
        {!collapsed && <span className="font-heading font-bold text-foreground text-sm">DentalCore</span>}
      </div>
      <nav className="flex-1 py-2 overflow-y-auto">
        {visibleNavigation.map((item) => (
          <NavItem key={item.path} item={item} collapsed={collapsed} />
        ))}
        {!collapsed && (
          <div className="mx-3 mt-3 mb-1"><span className="text-[10px] uppercase tracking-wider text-muted-foreground/40 font-semibold">Próximamente</span></div>
        )}
        {FUTURE_NAV.map((item) => (
          <FutureNavItem key={item.path} item={item} collapsed={collapsed} />
        ))}
        <div className="px-2 mt-2">
          <button
            type="button"
            onClick={onToggle}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="inline-flex items-center justify-center rounded-lg p-2 text-muted-foreground hover:bg-muted transition-colors"
          >
            {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
          </button>
        </div>
      </nav>
      <UserMenu collapsed={collapsed} />
    </aside>
  );
}
