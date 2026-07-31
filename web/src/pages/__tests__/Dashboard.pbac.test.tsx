import { describe, it, expect, beforeEach, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import {
  clearTestSession,
  seedTestSession,
} from '@/test-utils/auth';

const useDashboardMock = vi.fn();

vi.mock('@/hooks/useDashboard', () => ({
  useDashboard: (...args: unknown[]) => useDashboardMock(...args),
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

    expect(screen.queryByText('Est. Revenue')).toBeNull();
    expect(screen.queryByText('Conf. Revenue')).toBeNull();
    expect(screen.queryByText('$1,200.00')).toBeNull();
    expect(screen.queryByText('$450.00')).toBeNull();
    expect(screen.queryByRole('button', { name: /new patient/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /new appointment/i })).toBeNull();
    expect(screen.getByRole('button', { name: /view patients/i })).toBeDefined();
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

    expect(screen.getByText('Est. Revenue')).toBeDefined();
    expect(screen.getByText('Conf. Revenue')).toBeDefined();
    expect(screen.getByText('$1,200.00')).toBeDefined();
    expect(screen.getByText('$450.00')).toBeDefined();
    expect(screen.getByRole('button', { name: /new patient/i })).toBeDefined();
    expect(
      screen.getByRole('button', { name: /new appointment/i }),
    ).toBeDefined();
  });
});

describe('DashboardPage behavior', () => {
  beforeEach(() => {
    clearTestSession();
    seedTestSession({
      permissions: ['dashboard.read', 'dashboard.revenue.read', 'appointment.read', 'patient.read', 'treatment.read'],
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

    expect(screen.getByText('Dashboard')).toBeDefined();
    expect(screen.getByText('Total Patients')).toBeDefined();
    expect(screen.getByText('12')).toBeDefined();
    expect(screen.getByText('New Patients')).toBeDefined();
    expect(screen.getByText("Today's Appts")).toBeDefined();
    expect(screen.getByText('4')).toBeDefined();
    expect(screen.getByText('Completed')).toBeDefined();
    expect(screen.getByText('Cancelled')).toBeDefined();
    expect(screen.getByText('Est. Revenue')).toBeDefined();
    expect(screen.getByText('Conf. Revenue')).toBeDefined();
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
    await user.click(screen.getByRole('tab', { name: 'Custom' }));
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowValue = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;
    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: tomorrowValue } });
    expect(screen.getByLabelText('Start date')).toHaveValue(tomorrowValue);
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Start date must be before or equal to end date.');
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

    expect(screen.getByText('Failed to load dashboard')).toBeDefined();
  });

  it('renders empty state when no data is available', () => {
    useDashboardMock.mockReturnValue({
      dashboard: undefined,
      loading: false,
      error: null,
      refetch: vi.fn(),
    });

    renderPage();

    expect(screen.getByText('No data available')).toBeDefined();
  });
});
