import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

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
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    expect(await screen.findByText('No se pudo guardar el perfil de la clínica.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeVisible();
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
    expect(screen.getByRole('switch', { name: 'SMS Notifications' })).toBeVisible();
    expect(screen.getByRole('switch', { name: 'Automated Sync' })).toBeVisible();
    expect(screen.getByRole('tablist', { name: 'Display Theme' })).toBeVisible();
  });
});
