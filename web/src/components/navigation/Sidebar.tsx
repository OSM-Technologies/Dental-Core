import { NavLink, useLocation } from 'react-router-dom';
import { NAVIGATION, FUTURE_NAV, isActive } from './NavConfig';
import { UserMenu } from './UserMenu';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const location = useLocation();

  return (
    <aside
      className={`hidden lg:flex flex-col bg-white border-r border-[rgba(29,43,46,0.08)] transition-all duration-200 ${
        collapsed ? 'w-16' : 'w-56'
      }`}
    >
      {/* Logo */}
      <div className="flex items-center gap-2 px-3 py-4 border-b border-[rgba(29,43,46,0.06)]">
        <div className="h-8 w-8 rounded-lg bg-[#4DB6AC] flex items-center justify-center text-[#1D2B2E] font-bold font-heading text-sm shrink-0">
          DC
        </div>
        {!collapsed && <span className="font-heading font-bold text-[#1D2B2E] text-sm">DentalCore</span>}
      </div>

      {/* Nav items */}
      <nav className="flex-1 py-2 overflow-y-auto">
        {NAVIGATION.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            aria-label={collapsed ? item.label : undefined}
            className={({ isActive: active }) =>
              `flex items-center gap-3 mx-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors group relative ${
                active || isActive(item.path, location.pathname)
                  ? 'bg-[#E6F5F3] text-[#4DB6AC]'
                  : 'text-[rgba(29,43,46,0.70)] hover:bg-gray-50'
              }`
            }
          >
            <item.icon size={20} />
            {!collapsed && <span>{item.label}</span>}
            {collapsed && (
              <span className="absolute left-full ml-2 px-2 py-1 bg-[#1D2B2E] text-white text-xs rounded-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                {item.label}
              </span>
            )}
          </NavLink>
        ))}

        {/* Future modules divider */}
        {!collapsed && (
          <div className="mx-3 mt-3 mb-1">
            <span className="text-[10px] uppercase tracking-wider text-[rgba(29,43,46,0.30)] font-semibold">Próximamente</span>
          </div>
        )}

        {FUTURE_NAV.map((item) => (
          <div
            key={item.path}
            aria-disabled="true"
            className={`flex items-center gap-3 mx-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors opacity-40 cursor-not-allowed group relative ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            <item.icon size={20} />
            {!collapsed && <span>{item.label}</span>}
            {collapsed && (
              <span className="absolute left-full ml-2 px-2 py-1 bg-[#1D2B2E] text-white text-xs rounded-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                {item.label}
              </span>
            )}
          </div>
        ))}

        {/* Toggle */}
        <button
          onClick={onToggle}
          className="flex items-center justify-center mx-3 mt-2 p-2 rounded-lg text-[rgba(29,43,46,0.40)] hover:bg-gray-50 transition-colors"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className={`transition-transform ${collapsed ? 'rotate-180' : ''}`}>
            <path d="M3 3L8 8L3 13" />
          </svg>
        </button>
      </nav>

      {/* User menu */}
      <UserMenu collapsed={collapsed} />
    </aside>
  );
}
