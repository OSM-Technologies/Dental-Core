import { LayoutDashboard, Users, Calendar, UserCog, Stethoscope, Settings, FileText, ClipboardList, Package, FlaskConical } from 'lucide-react';

export interface NavItem {
  label: string;
  path: string;
  icon: React.FC<{ size?: number }>;
  enabled: boolean;
  permission?: string;
  badge?: string;
  children?: NavItem[];
}

export const NAVIGATION: NavItem[] = [
  { label: 'Dashboard',    path: '/dashboard',   icon: LayoutDashboard, enabled: true,  permission: 'dashboard.read' },
  { label: 'Pacientes',    path: '/patients',    icon: Users,           enabled: true,  permission: 'patient.read' },
  { label: 'Citas',        path: '/schedule',    icon: Calendar,        enabled: true,  permission: 'appointment.read' },
  { label: 'Personal',     path: '/staff',       icon: UserCog,         enabled: true,  permission: 'staff.read' },
  { label: 'Tratamientos', path: '/treatments',  icon: Stethoscope,     enabled: true,  permission: 'treatment.read' },
  { label: 'Expedientes',  path: '/patients',    icon: FileText,        enabled: true,  permission: 'clinical_record.read' },
  { label: 'Configuración',path: '/settings',    icon: Settings,        enabled: true,  permission: 'clinic.read' },
];

export const FUTURE_NAV: NavItem[] = [
  { label: 'Planes',        path: '/treatment-plans', icon: ClipboardList,enabled: false },
  { label: 'Inventario',    path: '/inventory',    icon: Package,        enabled: false },
  { label: 'Laboratorio',   path: '/lab',          icon: FlaskConical,   enabled: false },
];

export function isActive(path: string, current: string): boolean {
  if (path === '/dashboard') return current === '/dashboard';
  return current.startsWith(path);
}
