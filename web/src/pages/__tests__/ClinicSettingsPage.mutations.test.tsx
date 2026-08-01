import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearTestSession, seedTestSession } from '@/test-utils/auth';

const clinicMocks = vi.hoisted(() => ({
  updateClinic: vi.fn(),
  updateBusinessHours: vi.fn(),
  updatePreferences: vi.fn(),
  deactivate: vi.fn(),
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
      businessHours: [],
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
        'clinic_settings.deactivate',
      ],
    });
    clinicMocks.updateClinic.mockResolvedValue(undefined);
    clinicMocks.updateBusinessHours.mockResolvedValue(undefined);
    clinicMocks.updatePreferences.mockResolvedValue(undefined);
    clinicMocks.deactivate.mockResolvedValue(undefined);
  });

  it('keeps profile editing active when saving fails', async () => {
    const user = userEvent.setup();
    clinicMocks.updateClinic.mockRejectedValueOnce(new Error('internal detail'));
    render(<ClinicSettingsPage />);

    await user.click(screen.getByRole('button', { name: 'Edit Profile' }));
    await user.clear(screen.getByLabelText('Clinic Name'));
    await user.type(screen.getByLabelText('Clinic Name'), 'Clínica sin guardar');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    expect(await screen.findByText('No se pudo guardar el perfil de la clínica.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeVisible();
    expect(screen.getByLabelText('Clinic Name')).toHaveValue('Clínica sin guardar');
  });

  it('submits the values entered in the editable profile', async () => {
    const user = userEvent.setup();
    render(<ClinicSettingsPage />);

    await user.click(screen.getByRole('button', { name: 'Edit Profile' }));
    await user.clear(screen.getByLabelText('Clinic Name'));
    await user.type(screen.getByLabelText('Clinic Name'), 'DentalCore Centro');
    await user.clear(screen.getByLabelText('Email'));
    await user.type(screen.getByLabelText('Email'), 'centro@dentalcore.test');
    await user.type(screen.getByLabelText('Website'), 'https://dentalcore.test');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    expect(clinicMocks.updateClinic).toHaveBeenCalledWith({
      name: 'DentalCore Centro',
      address: 'Av. Reforma 1',
      city: 'Ciudad de México',
      state: 'CDMX',
      zipCode: '01000',
      phone: '5551234567',
      email: 'centro@dentalcore.test',
      website: 'https://dentalcore.test',
    });
    expect(screen.getByRole('button', { name: 'Edit Profile' })).toBeVisible();
  });

  it('discards local profile changes when editing is cancelled', async () => {
    const user = userEvent.setup();
    render(<ClinicSettingsPage />);

    await user.click(screen.getByRole('button', { name: 'Edit Profile' }));
    await user.clear(screen.getByLabelText('Clinic Name'));
    await user.type(screen.getByLabelText('Clinic Name'), 'No persistir');
    await user.click(screen.getByRole('button', { name: 'Cancel Profile Editing' }));
    await user.click(screen.getByRole('button', { name: 'Edit Profile' }));

    expect(screen.getByLabelText('Clinic Name')).toHaveValue('DentalCore Test');
    expect(clinicMocks.updateClinic).not.toHaveBeenCalled();
  });

  it('keeps deactivation confirmation open when the mutation fails', async () => {
    const user = userEvent.setup();
    clinicMocks.deactivate.mockRejectedValueOnce(new Error('internal detail'));
    render(<ClinicSettingsPage />);

    await user.click(screen.getByRole('button', { name: 'Deactivate Clinic' }));
    await user.click(screen.getByRole('button', { name: 'Deactivate Clinic' }));

    expect(await screen.findByText('No se pudo desactivar la clínica.')).toBeVisible();
    expect(screen.getByRole('dialog')).toBeVisible();
  });

  it('provides accessible names for profile fields and preferences', async () => {
    const user = userEvent.setup();
    render(<ClinicSettingsPage />);

    await user.click(screen.getByRole('button', { name: 'Edit Profile' }));

    expect(screen.getByLabelText('Clinic Name')).toHaveAttribute('id', 'clinic-name');
    expect(screen.getByLabelText('Email')).toHaveAttribute('id', 'clinic-email');
    expect(screen.getByLabelText('Website')).toHaveAttribute('id', 'clinic-website');
    expect(screen.getByRole('switch', { name: 'SMS Notifications' })).toBeVisible();
    expect(screen.getByRole('switch', { name: 'Automated Sync' })).toBeVisible();
    expect(screen.getByRole('tablist', { name: 'Display Theme' })).toBeVisible();
  });

  it('renders settings without mutation controls for a read-only user', () => {
    clearTestSession();
    seedTestSession({ permissions: ['clinic_settings.read'] });

    render(<ClinicSettingsPage />);

    expect(screen.queryByRole('button', { name: 'Edit Profile' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Modify Schedule' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Deactivate Clinic' })).toBeNull();
    expect(
      screen.getByRole('switch', { name: 'SMS Notifications' }),
    ).toHaveAttribute('aria-disabled', 'true');
    expect(
      screen.getByRole('switch', { name: 'Automated Sync' }),
    ).toHaveAttribute('aria-disabled', 'true');
  });
});
