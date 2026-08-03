import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearTestSession, seedTestSession } from '@/test-utils/auth';

const clinicMocks = vi.hoisted(() => ({
  updateClinic: vi.fn(),
  updateBusinessHours: vi.fn(),
  updatePreferences: vi.fn(),
}));

vi.mock('@/hooks/useClinicSettings', () => ({
  useClinicSettings: vi.fn(() => ({
    settings: {
      id: 'clinic-1',
      name: 'DentalCore Test',
      address: 'Av. Reforma 1',
      city: 'Ciudad de México',
      state: 'CDMX',
      zipCode: '01000',
      phone: '5551234567',
      email: 'clinic@example.com',
      website: null,
      logoUrl: null,
      timezone: 'America/Mexico_City',
      smsEnabled: true,
      autoSyncEnabled: false,
      theme: 'light',
      isActive: true,
      businessHours: [
        { id: 'h1', dayOfWeek: 1, openTime: '08:00', closeTime: '18:00', isClosed: false },
        { id: 'h2', dayOfWeek: 6, openTime: '00:00', closeTime: '00:00', isClosed: true },
      ],
      staffMembers: [],
    },
    loading: false,
    error: null,
    savingClinic: false,
    savingHours: false,
    ...clinicMocks,
  })),
}));

import ClinicSettingsPage from '@/pages/ClinicSettingsPage';

describe('ClinicSettingsPage mutation safety', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearTestSession();
    seedTestSession({
      permissions: [
        'clinic_settings.read',
        'clinic_settings.update',
        'clinic_settings.business_hours.update',
        'clinic_settings.preferences.update',
      ],
    });
    clinicMocks.updateClinic.mockResolvedValue(undefined);
    clinicMocks.updateBusinessHours.mockResolvedValue(undefined);
    clinicMocks.updatePreferences.mockResolvedValue(undefined);
  });

  it('keeps profile editing active when saving fails', async () => {
    const user = userEvent.setup();
    clinicMocks.updateClinic.mockRejectedValueOnce(new Error('internal detail'));
    render(<ClinicSettingsPage />);

    await user.click(screen.getByRole('button', { name: 'Editar perfil' }));
    await user.clear(screen.getByLabelText('Nombre de la clínica'));
    await user.type(screen.getByLabelText('Nombre de la clínica'), 'Clínica sin guardar');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText('No se pudo guardar el perfil de la clínica.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeVisible();
    expect(screen.getByLabelText('Nombre de la clínica')).toHaveValue('Clínica sin guardar');
  });

  it('submits the values entered in the editable profile', async () => {
    const user = userEvent.setup();
    render(<ClinicSettingsPage />);

    await user.click(screen.getByRole('button', { name: 'Editar perfil' }));
    await user.clear(screen.getByLabelText('Nombre de la clínica'));
    await user.type(screen.getByLabelText('Nombre de la clínica'), 'DentalCore Centro');
    await user.clear(screen.getByLabelText('Correo electrónico'));
    await user.type(screen.getByLabelText('Correo electrónico'), 'centro@dentalcore.test');
    await user.type(screen.getByLabelText('Sitio web'), 'https://dentalcore.test');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(clinicMocks.updateClinic).toHaveBeenCalledWith({
      name: 'DentalCore Centro',
      address: 'Av. Reforma 1',
      city: 'Ciudad de México',
      state: 'CDMX',
      zipCode: '01000',
      phone: '5551234567',
      email: 'centro@dentalcore.test',
      website: 'https://dentalcore.test',
      timezone: 'America/Mexico_City',
      logoUrl: '',
    });
    expect(screen.getByRole('button', { name: 'Editar perfil' })).toBeVisible();
  });

  it('discards local profile changes when editing is cancelled', async () => {
    const user = userEvent.setup();
    render(<ClinicSettingsPage />);

    await user.click(screen.getByRole('button', { name: 'Editar perfil' }));
    await user.clear(screen.getByLabelText('Nombre de la clínica'));
    await user.type(screen.getByLabelText('Nombre de la clínica'), 'No persistir');
    await user.click(screen.getByRole('button', { name: 'Cancelar edición del perfil' }));
    await user.click(screen.getByRole('button', { name: 'Editar perfil' }));

    expect(screen.getByLabelText('Nombre de la clínica')).toHaveValue('DentalCore Test');
    expect(clinicMocks.updateClinic).not.toHaveBeenCalled();
  });

  it('provides accessible names for profile fields and preferences', async () => {
    const user = userEvent.setup();
    render(<ClinicSettingsPage />);

    await user.click(screen.getByRole('button', { name: 'Editar perfil' }));

    expect(screen.getByLabelText('Nombre de la clínica')).toHaveAttribute('id', 'clinic-name');
    expect(screen.getByLabelText('Correo electrónico')).toHaveAttribute('id', 'clinic-email');
    expect(screen.getByLabelText('Sitio web')).toHaveAttribute('id', 'clinic-website');
    expect(screen.getByLabelText('Zona horaria')).toHaveAttribute('id', 'clinic-timezone');
    expect(screen.getByLabelText('Logo URL')).toHaveAttribute('id', 'clinic-logo');
    expect(screen.getByRole('switch', { name: 'Notificaciones por SMS' })).toBeVisible();
    expect(screen.getByRole('switch', { name: 'Sincronización automática' })).toBeVisible();
  });

  it('submits timezone and logo with the profile', async () => {
    const user = userEvent.setup();
    render(<ClinicSettingsPage />);

    await user.click(screen.getByRole('button', { name: 'Editar perfil' }));
    await user.selectOptions(screen.getByLabelText('Zona horaria'), 'America/Monterrey');
    await user.clear(screen.getByLabelText('Logo URL'));
    await user.type(screen.getByLabelText('Logo URL'), 'https://dentalcore.test/logo.png');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(clinicMocks.updateClinic).toHaveBeenCalledWith(
      expect.objectContaining({
        timezone: 'America/Monterrey',
        logoUrl: 'https://dentalcore.test/logo.png',
      }),
    );
  });

  it('renders settings without mutation controls for a read-only user', () => {
    clearTestSession();
    seedTestSession({ permissions: ['clinic_settings.read'] });

    render(<ClinicSettingsPage />);

    expect(screen.queryByRole('button', { name: 'Editar perfil' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Modificar horario' })).toBeNull();
    expect(
      screen.getByRole('switch', { name: 'Notificaciones por SMS' }),
    ).toHaveAttribute('aria-disabled', 'true');
    expect(
      screen.getByRole('switch', { name: 'Sincronización automática' }),
    ).toHaveAttribute('aria-disabled', 'true');
  });

  it('edits business hours with hour and minute selects', async () => {
    const user = userEvent.setup();
    clinicMocks.updateBusinessHours.mockResolvedValue(undefined);
    render(<ClinicSettingsPage />);

    await user.click(screen.getByRole('button', { name: 'Modificar horario' }));

    const openHour = screen.getByRole('button', { name: 'Lun hora de apertura hora' });
    const openMinute = screen.getByRole('button', { name: 'Lun hora de apertura minutos' });
    const closeHour = screen.getByRole('button', { name: 'Lun hora de cierre hora' });
    expect(openHour).toHaveTextContent('08');
    expect(openMinute).toHaveTextContent('00');
    expect(closeHour).toHaveTextContent('18');

    await user.click(openHour);
    await user.click(screen.getByRole('option', { name: '09' }));
    await user.click(openMinute);
    await user.click(screen.getByRole('option', { name: '30' }));
    await user.click(screen.getByRole('button', { name: 'Guardar horario' }));

    expect(clinicMocks.updateBusinessHours).toHaveBeenCalledWith([
      { dayOfWeek: 1, openTime: '09:30', closeTime: '18:00', isClosed: false },
      { dayOfWeek: 6, openTime: '00:00', closeTime: '00:00', isClosed: true },
    ]);
  });
});
