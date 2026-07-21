import { useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { NAVIGATION, FUTURE_NAV, isActive } from './NavConfig';
import { UserMenu } from './UserMenu';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function MobileNavigation({ open, onClose }: Props) {
  const location = useLocation();
  const drawerRef = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);

  // Close on navigate
  useEffect(() => {
    if (!mounted.current) { mounted.current = true; return; }
    if (open) onClose();
  }, [location.pathname]);

  // Close on Escape
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    if (open) document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  // Focus trap
  useEffect(() => {
    if (open) drawerRef.current?.focus();
  }, [open]);

  if (!open) return null;

  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 bg-black/30 z-40 lg:hidden" onClick={onClose} />

      {/* Drawer */}
      <div
        ref={drawerRef}
        tabIndex={-1}
        className="fixed inset-y-0 left-0 w-64 bg-white shadow-xl z-50 flex flex-col lg:hidden animate-[slideIn_200ms_ease-out]"
      >
        {/* Logo */}
        <div className="flex items-center gap-2 px-4 py-4 border-b border-[rgba(29,43,46,0.06)]">
          <div className="h-8 w-8 rounded-lg bg-[#4DB6AC] flex items-center justify-center text-[#1D2B2E] font-bold font-heading text-sm">
            DC
          </div>
          <span className="font-heading font-bold text-[#1D2B2E] text-sm">DentalCore</span>
        </div>

        <nav className="flex-1 py-2 overflow-y-auto">
          {NAVIGATION.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive: active }) =>
                `flex items-center gap-3 mx-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active || isActive(item.path, location.pathname)
                    ? 'bg-[#E6F5F3] text-[#4DB6AC]'
                    : 'text-[rgba(29,43,46,0.70)] hover:bg-gray-50'
                }`
              }
            >
              <item.icon size={20} />
              <span>{item.label}</span>
            </NavLink>
          ))}

          <div className="mx-4 mt-3 mb-1">
            <span className="text-[10px] uppercase tracking-wider text-[rgba(29,43,46,0.30)] font-semibold">Próximamente</span>
          </div>

          {FUTURE_NAV.map((item) => (
            <div
              key={item.path}
              className="flex items-center gap-3 mx-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[rgba(29,43,46,0.30)] cursor-not-allowed"
            >
              <item.icon size={20} />
              <span>{item.label}</span>
            </div>
          ))}
        </nav>

        <UserMenu />
      </div>
    </>
  );
}
