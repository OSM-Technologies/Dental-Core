import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import {
  clearTestSession,
  seedTestSession,
} from '@/test-utils/auth';

const useDashboardMock = vi.fn();
const useClinicSettingsMock = vi.fn();

vi.mock('@/hooks/useDashboard', () => ({
  useDashboard: (...args: unknown[]) => useDashboardMock(...args),
}));

vi.mock('@/hooks/useClinicSettings', () => ({
  useClinicSettings: (...args: unknown[]) => useClinicSettingsMock(...args),
}));

import DashboardPage from '@/pages/Dashboard';

function renderPage() {
  return render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  );
}

const defaultDashboard = {
  totalPatients: 12,
  newPatients: 2,
  todayAppointments: 4,
  upcomingAppointmentsCount: 4,
  completedAppointments: 3,
  cancelledAppointments: 1,
  estimatedRevenue: 1200,
  confirmedRevenue: 800,
  dentistOccupancy: [],
  mostUsedTreatments: [
    { treatmentName: 'Limpieza', count: 3, revenue: 450 },
  ],
  upcomingAppointments: [],
};

describe('DashboardPage PBAC rendering', () => {
  beforeEach(() => {
    clearTestSession();
    useClinicSettingsMock.mockReturnValue({
      settings: { timezone: 'America/Mexico_City' },
      loading: false,
      error: null,
    });
    useDashboardMock.mockImplementation(() => ({
      dashboard: defaultDashboard,
      loading: false,
      error: null,
      refetch: vi.fn(),
    }));
  });

  it('hides revenue metrics and create actions without permissions', () => {
    seedTestSession({
      permissions: ['dashboard.read', 'patient.read', 'appointment.read'],
    });

    renderPage();

    expect(screen.queryByText('Ingreso estimado')).toBeNull();
    expect(screen.queryByText('Ingreso confirmado')).toBeNull();
    expect(screen.queryByText(/\$1,200\.00\s*MXN/)).toBeNull();
    expect(screen.queryByText(/\$450\.00\s*MXN/)).toBeNull();
    expect(screen.queryByRole('button', { name: /nuevo paciente/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /nueva cita/i })).toBeNull();
    expect(screen.getByRole('button', { name: /ver pacientes/i })).toBeDefined();
  });

  it('shows revenue metrics and create actions with permissions', () => {
    seedTestSession({
      permissions: [
        'dashboard.read',
        'dashboard.revenue.read',
        'patient.read',
        'patient.create',
        'appointment.read',
        'appointment.create',
        'treatment.read',
      ],
    });

    renderPage();

    expect(screen.getByText('Ingreso estimado')).toBeDefined();
    expect(screen.getByText('Ingreso confirmado')).toBeDefined();
    expect(screen.getByText(/\$1,200\.00\s*MXN/)).toBeDefined();
    expect(screen.getByText(/\$450\.00\s*MXN/)).toBeDefined();
    expect(screen.getByRole('button', { name: /nuevo paciente/i })).toBeDefined();
    expect(
      screen.getByRole('button', { name: /nueva cita/i }),
    ).toBeDefined();
  });
});

describe('DashboardPage behavior', () => {
  beforeEach(() => {
    clearTestSession();
    seedTestSession({
      permissions: ['dashboard.read', 'dashboard.revenue.read', 'appointment.read', 'patient.read', 'treatment.read'],
    });
    useClinicSettingsMock.mockReturnValue({
      settings: { timezone: 'America/Mexico_City' },
      loading: false,
      error: null,
    });
  });

  it('renders KPI cards', () => {
    useDashboardMock.mockReturnValue({
      dashboard: defaultDashboard,
      loading: false,
      error: null,
      refetch: vi.fn(),
    });

    renderPage();

    expect(screen.getByText('Tablero')).toBeDefined();
    expect(screen.getByText('Pacientes totales')).toBeDefined();
    expect(screen.getByText('12')).toBeDefined();
    expect(screen.getByText('Pacientes nuevos')).toBeDefined();
    expect(screen.getByText('Citas de hoy')).toBeDefined();
    expect(screen.getByText('4')).toBeDefined();
    expect(screen.getByText('Completadas')).toBeDefined();
    expect(screen.getByText('Canceladas')).toBeDefined();
    expect(screen.getByText('Ingreso estimado')).toBeDefined();
    expect(screen.getByText('Ingreso confirmado')).toBeDefined();
  });

  it('navigates to patient from upcoming appointment', async () => {
    useDashboardMock.mockReturnValue({
      dashboard: {
        ...defaultDashboard,
        upcomingAppointments: [
          {
            id: 'a1',
            patientId: 'p-1',
            patientName: 'Ana Lopez',
            staffName: 'Dr. Smith',
            treatmentName: 'Limpieza',
            startAt: new Date().toISOString(),
            endAt: new Date().toISOString(),
            status: 'SCHEDULED',
          },
        ],
      },
      loading: false,
      error: null,
      refetch: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/patients/:patientId" element={<div>PATIENT_DETAIL_TARGET</div>} />
        </Routes>
      </MemoryRouter>,
    );

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Ana Lopez' }));
    expect(screen.getByText('PATIENT_DETAIL_TARGET')).toBeDefined();
  });

  it('does not apply an inverted custom date range', async () => {
    const refetch = vi.fn();
    useDashboardMock.mockReturnValue({
      dashboard: defaultDashboard,
      loading: false,
      error: null,
      refetch,
    });
    renderPage();

    const user = userEvent.setup();
    await user.click(screen.getByRole('tab', { name: 'Personalizado' }));
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    await user.click(screen.getByLabelText('Fecha inicial'));
    if (tomorrow.getMonth() !== new Date().getMonth()) {
      await user.click(screen.getByRole('button', { name: /mes siguiente/i }));
    }
    const tomorrowCell = Array.from(document.querySelectorAll('[role="gridcell"]')).find(
      (cell) => cell.textContent?.trim() === String(tomorrow.getDate()) && !cell.closest('[class*="outside"]'),
    );
    expect(tomorrowCell).toBeDefined();
    await user.click(tomorrowCell!.querySelector('button') as HTMLElement);

    await user.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(screen.getByRole('alert')).toHaveTextContent('La fecha inicial debe ser anterior o igual a la fecha final.');
    expect(refetch).not.toHaveBeenCalled();
  });

  it('renders loading skeleton', () => {
    useDashboardMock.mockReturnValue({
      dashboard: undefined,
      loading: true,
      error: null,
      refetch: vi.fn(),
    });

    const { container } = renderPage();

    const skeletons = container.querySelectorAll('[data-slot="skeleton"]');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('renders error state', () => {
    useDashboardMock.mockReturnValue({
      dashboard: undefined,
      loading: false,
      error: 'Failed to load dashboard',
      refetch: vi.fn(),
    });

    renderPage();

    expect(screen.getByText('No se pudo cargar el tablero.')).toBeDefined();
  });

  it('renders empty state when no data is available', () => {
    useDashboardMock.mockReturnValue({
      dashboard: undefined,
      loading: false,
      error: null,
      refetch: vi.fn(),
    });

    renderPage();

    expect(screen.getByText('No hay datos disponibles.')).toBeDefined();
  });
});
