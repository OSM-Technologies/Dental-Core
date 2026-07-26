import {
  Calendar,
  ClipboardList,
  FileText,
  FlaskConical,
  LayoutDashboard,
  Package,
  ScrollText,
  Settings,
  ShieldCheck,
  Stethoscope,
  UserCog,
  Users,
} from 'lucide-react';
import { hasAllPermissions, hasAnyPermission, hasPermission } from '@/lib/auth';

export interface NavItem {
  label: string;
  path: string;
  icon: React.FC<{ size?: number }>;
  enabled: boolean;
  permission?: string;
  anyPermissions?: string[];
  allPermissions?: string[];
  future?: boolean;
  badge?: string;
  children?: NavItem[];
}

export const NAVIGATION: NavItem[] = [
  { label: 'Dashboard',    path: '/dashboard',   icon: LayoutDashboard, enabled: true,  permission: 'dashboard.read' },
  { label: 'Pacientes',    path: '/patients',    icon: Users,           enabled: true,  permission: 'patient.read' },
  { label: 'Citas',        path: '/schedule',    icon: Calendar,        enabled: true,  permission: 'appointment.read' },
  { label: 'Personal',     path: '/staff',       icon: UserCog,         enabled: true,  permission: 'staff.read' },
  { label: 'Tratamientos', path: '/treatments',  icon: Stethoscope,     enabled: true,  permission: 'treatment.read' },
  { label: 'Inventario',   path: '/inventory',   icon: Package,         enabled: true,  permission: 'inventory.read' },
  { label: 'Laboratorio',   path: '/lab',         icon: FlaskConical,    enabled: true,  permission: 'laboratory_order.read' },
  { label: 'Accesos',      path: '/access',      icon: ShieldCheck,     enabled: true,  allPermissions: ['role.read', 'permission.read', 'user.read'] },
  { label: 'Auditoria',    path: '/access/audit-logs', icon: ScrollText, enabled: true,  permission: 'audit_log.read' },
  { label: 'Configuración',path: '/settings',    icon: Settings,        enabled: true,  permission: 'clinic_settings.read' },
];

export const FUTURE_NAV: NavItem[] = [
  { label: 'Expedientes',   path: '/records',      icon: FileText,       enabled: false, future: true },
  { label: 'Planes',        path: '/treatment-plans', icon: ClipboardList,enabled: false, future: true },
];

export function isActive(path: string, current: string): boolean {
  if (path === '/dashboard') return current === '/dashboard';
  if (path === '/access') return current === '/access';
  return current.startsWith(path);
}

export function canViewNavItem(item: NavItem): boolean {
  if (!item.enabled) return false;
  if (item.permission && !hasPermission(item.permission)) return false;
  if (item.anyPermissions && !hasAnyPermission(item.anyPermissions)) return false;
  if (item.allPermissions && !hasAllPermissions(item.allPermissions)) {
    return false;
  }
  return true;
}
