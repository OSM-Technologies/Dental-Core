import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const mocks = vi.hoisted(() => ({
  createAppointment: vi.fn().mockResolvedValue(undefined),
  updateAppointment: vi.fn().mockResolvedValue(undefined),
  confirmAppointment: vi.fn().mockResolvedValue(undefined),
  completeAppointment: vi.fn().mockResolvedValue(undefined),
  cancelAppointment: vi.fn().mockResolvedValue(undefined),
  noShowAppointment: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/hooks/useAppointments', () => ({
  useAppointments: vi.fn(() => ({
    appointments: [],
    loading: false,
    error: null,
    create: mocks.createAppointment,
    update: mocks.updateAppointment,
    confirm: mocks.confirmAppointment,
    complete: mocks.completeAppointment,
    cancel: mocks.cancelAppointment,
    noShow: mocks.noShowAppointment,
  })),
}));

vi.mock('@/hooks/usePatients', () => ({
  usePatients: vi.fn(() => ({
    patients: [
      {
        id: 'patient-1',
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana@example.com',
        phone: '555-0101',
        isActive: true,
      },
      {
        id: 'patient-2',
        firstName: 'Luis',
        lastName: 'Gómez',
        email: 'luis@example.com',
        phone: '555-0102',
        isActive: true,
      },
    ],
    total: 2,
    loading: false,
    error: null,
  })),
}));

vi.mock('@apollo/client/react', () => ({
  useQuery: vi.fn(() => ({
    data: {
      staff: [
        {
          id: 'staff-1',
          userName: 'Dra. Sofía Ruiz',
          userEmail: 'sofia@example.com',
          role: 'DENTIST',
          specialty: 'Ortodoncia',
          status: 'ACTIVE',
          isActive: true,
        },
      ],
    },
    loading: false,
    error: null,
  })),
  useMutation: vi.fn(() => [vi.fn().mockResolvedValue(undefined)]),
}));

import AppointmentCalendarPage from '@/pages/AppointmentCalendarPage';

function renderPage() {
  return render(<AppointmentCalendarPage />);
}

describe('AppointmentCalendarPage appointment form', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('uses user-facing selectors instead of UUID fields', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /new appointment/i }));

    expect(screen.queryByText(/patient id/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/staff id/i)).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/uuid/i)).not.toBeInTheDocument();

    expect(screen.getByLabelText(/patient/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/professional|dentist/i)).toBeInTheDocument();
    expect(screen.getByText(/select a patient/i)).toBeInTheDocument();
    expect(screen.getByText(/select a dentist|select a professional/i)).toBeInTheDocument();
  });

  it('selects patient, professional, date, time and calculates the end time', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /new appointment/i }));

    fireEvent.change(screen.getByLabelText(/patient/i), { target: { value: 'patient-1' } });
    fireEvent.change(screen.getByLabelText(/professional|dentist/i), { target: { value: 'staff-1' } });

    await user.click(screen.getByRole('button', { name: /choose start date/i }));
    await user.click(screen.getByRole('button', { name: /next month/i }));
    const calendar = screen.getByRole('grid', { name: /calendar/i });
    const selectableDay = within(calendar)
      .getAllByRole('button', { name: /^select /i })
      .find((button) => !(button as HTMLButtonElement).disabled);
    expect(selectableDay).toBeDefined();
    await user.click(selectableDay as HTMLButtonElement);

    fireEvent.change(screen.getByLabelText(/hour/i), { target: { value: '10' } });
    fireEvent.change(screen.getByLabelText(/minutes/i), { target: { value: '30' } });
    await user.click(screen.getByRole('button', { name: /^45$/ }));

    expect(screen.getByText(/ends at/i)).toHaveTextContent(/11:15/);

    await user.click(screen.getByRole('button', { name: /create appointment/i }));

    expect(mocks.createAppointment).toHaveBeenCalledWith(expect.objectContaining({
      patientId: 'patient-1',
      staffId: 'staff-1',
      durationMinutes: 45,
      startAt: expect.any(String),
      endAt: expect.any(String),
    }));
  });

  it('shows validation errors without losing captured values', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /new appointment/i }));
    fireEvent.change(screen.getByLabelText(/patient/i), { target: { value: 'patient-2' } });
    await user.click(screen.getByRole('button', { name: /create appointment/i }));

    expect(screen.getByText(/professional is required/i)).toBeInTheDocument();
    expect(screen.getByText(/start date and time is required/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/patient/i)).toHaveValue('patient-2');
  });

  it('renders the appointment dialog and calendar with viewport-safe containers', async () => {
    const user = userEvent.setup();
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 360 });
    window.dispatchEvent(new Event('resize'));

    renderPage();

    await user.click(screen.getByRole('button', { name: /new appointment/i }));
    const dialog = document.querySelector('[data-slot="dialog-content"]');
    expect(dialog).toHaveClass('max-h-[90vh]');
    expect(dialog).toHaveClass('overflow-y-auto');

    await user.click(screen.getByRole('button', { name: /choose start date/i }));
    const popover = document.querySelector('[data-slot="popover-content"]');
    expect(popover).toHaveClass('max-w-[calc(100vw-1rem)]');
    expect(popover).toHaveClass('overflow-auto');
  });
});
