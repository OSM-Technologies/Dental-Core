import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { clearTestSession, seedTestSession } from '@/test-utils/auth';

const mocks = vi.hoisted(() => ({
  appointments: [] as Array<Record<string, unknown>>,
  createAppointment: vi.fn().mockResolvedValue(undefined),
  updateAppointment: vi.fn().mockResolvedValue(undefined),
  rescheduleAppointment: vi.fn().mockResolvedValue(undefined),
  confirmAppointment: vi.fn().mockResolvedValue(undefined),
  completeAppointment: vi.fn().mockResolvedValue(undefined),
  cancelAppointment: vi.fn().mockResolvedValue(undefined),
  noShowAppointment: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/hooks/useAppointments', () => ({
  useAppointments: vi.fn(() => ({
    appointments: mocks.appointments,
    loading: false,
    error: null,
    create: mocks.createAppointment,
    update: mocks.updateAppointment,
    reschedule: mocks.rescheduleAppointment,
    confirm: mocks.confirmAppointment,
    complete: mocks.completeAppointment,
    cancel: mocks.cancelAppointment,
    noShow: mocks.noShowAppointment,
  })),
  useAppointmentProfessionals: vi.fn(() => ({
    professionals: [
      {
        id: 'staff-1',
        name: 'Dra. Sofía Ruiz',
        specialty: 'Ortodoncia',
      },
    ],
    loading: false,
    error: null,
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

vi.mock('@/hooks/useTreatmentOptions', () => ({
  useTreatmentOptions: vi.fn(() => ({
    treatments: [
      {
        id: 'treatment-1',
        name: 'Limpieza dental',
        price: 800,
        estimatedDuration: 45,
      },
    ],
    loading: false,
    error: null,
  })),
}));

import AppointmentCalendarPage from '@/pages/AppointmentCalendarPage';

function renderPage() {
  return render(<AppointmentCalendarPage />);
}

async function selectPatient(user: ReturnType<typeof userEvent.setup>, name: RegExp) {
  await user.click(screen.getByLabelText(/paciente/i));
  await user.click(await screen.findByRole('option', { name }));
}

describe('AppointmentCalendarPage appointment form', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    clearTestSession();
    seedTestSession({
      permissions: [
        'appointment.read',
        'appointment.create',
        'appointment.update',
        'appointment.reschedule',
        'appointment.confirm',
        'appointment.complete',
        'appointment.cancel',
        'appointment.no_show',
      ],
    });
    mocks.appointments = [];
    mocks.createAppointment.mockResolvedValue(undefined);
    mocks.updateAppointment.mockResolvedValue(undefined);
    mocks.rescheduleAppointment.mockResolvedValue(undefined);
    mocks.cancelAppointment.mockResolvedValue(undefined);
    mocks.noShowAppointment.mockResolvedValue(undefined);
  });

  it('uses user-facing selectors instead of UUID fields', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /nueva cita/i }));

    expect(screen.queryByText(/patient id/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/staff id/i)).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/uuid/i)).not.toBeInTheDocument();

    expect(screen.getByLabelText(/paciente/i)).toHaveAttribute(
      'placeholder',
      'Buscar paciente por nombre, correo o teléfono',
    );
    expect(screen.getByLabelText(/^profesional \*$/i)).toBeInTheDocument();
    expect(screen.getByText(/^seleccionar profesional$/i)).toBeInTheDocument();
  });

  it('selects patient, professional, date, time and calculates the end time', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /nueva cita/i }));

    await selectPatient(user, /Ana Pérez/i);
    fireEvent.change(screen.getByLabelText(/^profesional \*$/i), { target: { value: 'staff-1' } });

    await user.click(screen.getByRole('button', { name: /seleccionar fecha de inicio/i }));
    await user.click(screen.getByRole('button', { name: /mes siguiente/i }));
    const calendar = screen.getByRole('grid');
    const selectableDay = within(calendar)
      .getAllByRole('button')
      .find((button) => !(button as HTMLButtonElement).disabled);
    expect(selectableDay).toBeDefined();
    await user.click(selectableDay as HTMLButtonElement);

    fireEvent.change(screen.getByLabelText('Hora'), { target: { value: '10' } });
    fireEvent.change(screen.getByLabelText('Minutos'), { target: { value: '30' } });
    await user.click(screen.getByRole('button', { name: /^45$/ }));

    expect(screen.getByText(/termina a las/i)).toHaveTextContent(/11:15/);

    await user.click(screen.getByRole('button', { name: /crear cita/i }));

    expect(mocks.createAppointment).toHaveBeenCalledWith(expect.objectContaining({
      patientId: 'patient-1',
      staffId: 'staff-1',
      durationMinutes: 45,
      startAt: expect.any(String),
      endAt: expect.any(String),
    }));
    const payload = mocks.createAppointment.mock.calls[0][0];
    expect(payload).not.toHaveProperty('treatmentId');
    expect(payload).not.toHaveProperty('reason');
    expect(payload).not.toHaveProperty('notes');
  });

  it('shows validation errors without losing captured values', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /nueva cita/i }));
    await selectPatient(user, /Luis Gómez/i);
    await user.click(screen.getByRole('button', { name: /crear cita/i }));

    expect(screen.getByText(/selecciona un profesional/i)).toBeInTheDocument();
    expect(screen.getByText(/selecciona la fecha y hora de inicio/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/paciente/i)).toHaveValue('Luis Gómez');
    expect(screen.getByLabelText(/^profesional \*$/i)).toHaveAttribute(
      'aria-describedby',
      'appointment-staff-error',
    );
    expect(screen.getByRole('button', { name: /seleccionar fecha de inicio/i })).toHaveAttribute(
      'aria-describedby',
      'appointment-start-error',
    );
    expect(document.querySelector('#appointment-staff-error')).not.toBeNull();
    expect(document.querySelector('#appointment-start-error')).not.toBeNull();
  });

  it('resets the complete form when opening a second new appointment', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /nueva cita/i }));
    await selectPatient(user, /Ana Pérez/i);
    fireEvent.change(screen.getByLabelText(/^profesional \*$/i), {
      target: { value: 'staff-1' },
    });
    await user.type(screen.getByLabelText('Motivo'), 'Dolor dental');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    await user.click(screen.getByRole('button', { name: /nueva cita/i }));

    expect(screen.getByLabelText(/paciente/i)).toHaveValue('');
    expect(screen.getByLabelText(/^profesional \*$/i)).toHaveValue('');
    expect(screen.getByLabelText('Motivo')).toHaveValue('');
  });

  it('keeps entered values and reports a failed creation', async () => {
    const user = userEvent.setup();
    mocks.createAppointment.mockRejectedValueOnce(new Error('internal detail'));
    renderPage();

    await user.click(screen.getByRole('button', { name: /nueva cita/i }));
    await selectPatient(user, /Ana Pérez/i);
    fireEvent.change(screen.getByLabelText(/^profesional \*$/i), { target: { value: 'staff-1' } });
    await user.click(screen.getByRole('button', { name: /seleccionar fecha de inicio/i }));
    await user.click(screen.getByRole('button', { name: /mes siguiente/i }));
    const selectableDay = within(screen.getByRole('grid'))
      .getAllByRole('button')
      .find((button) => !(button as HTMLButtonElement).disabled);
    await user.click(selectableDay as HTMLButtonElement);
    await user.click(screen.getByRole('button', { name: /crear cita/i }));

    expect(await screen.findByText('No se pudo guardar la cita.')).toBeVisible();
    expect(screen.getByLabelText(/paciente/i)).toHaveValue('Ana Pérez');
    expect(screen.getByRole('dialog')).toBeVisible();
  });

  it('uses schema-safe update and reschedule payloads when editing', async () => {
    const today = new Date();
    const fakeNow = new Date(today);
    fakeNow.setUTCHours(7, 0, 0, 0);
    vi.spyOn(Date, 'now').mockReturnValue(fakeNow.getTime());
    const user = userEvent.setup();
    const start = new Date(today);
    start.setUTCHours(9, 0, 0, 0);
    const end = new Date(start.getTime() + 30 * 60_000);
    mocks.appointments = [{
      id: 'appointment-1',
      patientId: 'patient-1',
      patientName: 'Ana Pérez',
      staffId: 'staff-1',
      staffName: 'Dra. Sofía Ruiz',
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      durationMinutes: 30,
      status: 'SCHEDULED',
      reason: 'Valoración',
      notes: 'Primera visita',
    }];
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Editar' }));
    expect(screen.getByLabelText(/paciente/i)).toBeDisabled();
    expect(screen.getByLabelText(/^profesional \*$/i)).toBeDisabled();

    await user.clear(screen.getByLabelText('Motivo'));
    await user.type(screen.getByLabelText('Motivo'), 'Seguimiento');
    await user.click(screen.getByRole('button', { name: '45' }));
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(mocks.rescheduleAppointment).toHaveBeenCalledWith('appointment-1', {
      startAt: expect.any(String),
      endAt: expect.any(String),
      durationMinutes: 45,
    });
    expect(mocks.updateAppointment).toHaveBeenCalledWith(
      'appointment-1',
      expect.objectContaining({
        reason: 'Seguimiento',
        notes: 'Primera visita',
      }),
    );
    const updateInput = mocks.updateAppointment.mock.calls[0][1];
    expect(updateInput).not.toHaveProperty('patientId');
    expect(updateInput).not.toHaveProperty('staffId');
    expect(updateInput).not.toHaveProperty('startAt');
    expect(updateInput).not.toHaveProperty('endAt');
    expect(updateInput).not.toHaveProperty('durationMinutes');
  });

  it('prevents rescheduling an appointment to a previous calendar day', async () => {
    const user = userEvent.setup();
    const start = new Date();
    const end = new Date(start.getTime() + 30 * 60_000);
    mocks.appointments = [{
      id: 'appointment-1',
      patientId: 'patient-1',
      patientName: 'Ana Pérez',
      staffId: 'staff-1',
      staffName: 'Dra. Sofía Ruiz',
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      durationMinutes: 30,
      status: 'SCHEDULED',
    }];
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Editar' }));
    await user.click(screen.getByRole('button', { name: /seleccionar fecha de inicio/i }));
    await user.click(screen.getByRole('button', { name: /mes anterior/i }));

    const dayButtons = within(screen.getByRole('grid')).getAllByRole('button');
    expect(dayButtons).not.toHaveLength(0);
    expect(dayButtons.every((button) => (button as HTMLButtonElement).disabled)).toBe(true);
  });

  it('keeps cancellation open when the mutation fails', async () => {
    const user = userEvent.setup();
    mocks.appointments = [{
      id: 'appointment-1',
      patientId: 'patient-1',
      patientName: 'Ana Pérez',
      staffId: 'staff-1',
      staffName: 'Dra. Sofía Ruiz',
      startAt: new Date().toISOString(),
      endAt: new Date(Date.now() + 30 * 60_000).toISOString(),
      durationMinutes: 30,
      status: 'SCHEDULED',
    }];
    mocks.cancelAppointment.mockRejectedValueOnce(new Error('internal detail'));
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    await user.type(screen.getByLabelText('Motivo de cancelación (opcional)'), 'Paciente cancela');
    await user.click(screen.getByRole('button', { name: 'Cancelar cita' }));

    expect(await screen.findByText('No se pudo cancelar la cita.')).toBeVisible();
    expect(screen.getByRole('dialog')).toBeVisible();
    expect(mocks.cancelAppointment).toHaveBeenCalledWith('appointment-1', 'Paciente cancela');
  });

  it('confirms No Show before changing appointment status', async () => {
    const user = userEvent.setup();
    mocks.appointments = [{
      id: 'appointment-1',
      patientId: 'patient-1',
      patientName: 'Ana Pérez',
      staffId: 'staff-1',
      staffName: 'Dra. Sofía Ruiz',
      startAt: new Date().toISOString(),
      endAt: new Date(Date.now() + 30 * 60_000).toISOString(),
      durationMinutes: 30,
      status: 'CONFIRMED',
    }];
    renderPage();

    await user.click(screen.getByRole('button', { name: 'No asistió' }));

    expect(screen.getByRole('heading', { name: 'Marcar como no asistió' })).toBeVisible();
    expect(mocks.noShowAppointment).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Marcar como no asistió' }));

    expect(mocks.noShowAppointment).toHaveBeenCalledWith('appointment-1');
  });

  it('renders the appointment dialog and calendar with viewport-safe containers', async () => {
    const user = userEvent.setup();
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 360 });
    window.dispatchEvent(new Event('resize'));

    renderPage();

    await user.click(screen.getByRole('button', { name: /nueva cita/i }));
    const dialog = document.querySelector('[data-slot="dialog-content"]');
    expect(dialog).toHaveClass('max-h-[90vh]');
    expect(dialog).toHaveClass('overflow-y-auto');

    await user.click(screen.getByRole('button', { name: /seleccionar fecha de inicio/i }));
    const popover = document.querySelector('[data-slot="popover-content"]');
    expect(popover).toHaveClass('max-w-[calc(100vw-1rem)]');
    expect(popover).toHaveClass('overflow-auto');
  });

  it('hides appointment actions from a read-only user', () => {
    clearTestSession();
    seedTestSession({ permissions: ['appointment.read'] });
    mocks.appointments = [{
      id: 'appointment-1',
      patientId: 'patient-1',
      patientName: 'Ana Pérez',
      staffId: 'staff-1',
      staffName: 'Dra. Sofía Ruiz',
      startAt: new Date().toISOString(),
      endAt: new Date(Date.now() + 30 * 60_000).toISOString(),
      durationMinutes: 30,
      status: 'SCHEDULED',
    }];

    renderPage();

    expect(screen.queryByRole('button', { name: /nueva cita/i })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Confirmar' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Cancelar' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Editar' })).toBeNull();
  });
});
