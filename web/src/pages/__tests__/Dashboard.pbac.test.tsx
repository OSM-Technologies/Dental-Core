import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  clearTestSession,
  seedTestSession,
} from '@/test-utils/auth';

vi.mock('@/hooks/useDashboard', () => ({
  useDashboard: vi.fn(() => ({
    dashboard: {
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
    },
    loading: false,
    error: null,
    refetch: vi.fn(),
  })),
}));

import DashboardPage from '@/pages/Dashboard';

function renderPage() {
  return render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  );
}

describe('DashboardPage PBAC rendering', () => {
  beforeEach(() => {
    clearTestSession();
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
