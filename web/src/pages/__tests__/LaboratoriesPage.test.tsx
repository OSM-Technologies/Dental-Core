import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const laboratoryMocks = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  deactivate: vi.fn(),
  reactivate: vi.fn(),
  hasPermission: vi.fn(() => true),
  isActive: true,
}));

vi.mock('@/hooks/useLaboratoryOrders', () => ({
  useLaboratories: vi.fn(() => ({
    laboratories: [{
      id: 'lab-1',
      name: 'Laboratorio Central',
      contactName: 'Laura',
      phone: '5551234567',
      email: 'lab@example.com',
      specialties: ['CROWN'],
      estimatedTurnaroundDays: 5,
      isActive: laboratoryMocks.isActive,
    }],
    total: 1,
    loading: false,
    error: null,
    ...laboratoryMocks,
  })),
}));

vi.mock('@/lib/auth', () => ({
  hasPermission: (permission: string) =>
    laboratoryMocks.hasPermission(permission),
}));

import LaboratoriesPage from '@/pages/LaboratoriesPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <LaboratoriesPage />
    </MemoryRouter>,
  );
}

describe('LaboratoriesPage mutation safety', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    laboratoryMocks.create.mockResolvedValue(undefined);
    laboratoryMocks.update.mockResolvedValue(undefined);
    laboratoryMocks.deactivate.mockResolvedValue(undefined);
    laboratoryMocks.reactivate.mockResolvedValue(undefined);
    laboratoryMocks.hasPermission.mockReturnValue(true);
    laboratoryMocks.isActive = true;
  });

  it('keeps a new laboratory form open when creation fails', async () => {
    const user = userEvent.setup();
    laboratoryMocks.create.mockRejectedValueOnce(new Error('internal detail'));
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Nuevo' }));
    const nameInput = screen.getByRole('textbox', { name: 'Nombre *' });
    await user.type(nameInput, 'Nuevo laboratorio');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('No se pudo guardar el laboratorio.')).toBeVisible();
    expect(nameInput).toHaveValue('Nuevo laboratorio');
  });

  it('associates the required name error with its input', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Nuevo' }));
    const nameInput = screen.getByLabelText('Nombre *');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(nameInput).toHaveAttribute('aria-invalid', 'true');
    expect(nameInput).toHaveAttribute('aria-describedby', 'laboratory-name-error');
    expect(document.querySelector('#laboratory-name-error')).not.toBeNull();
  });

  it('requires confirmation before deactivation', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Desactivar' }));

    expect(screen.getByRole('heading', { name: 'Desactivar laboratorio' })).toBeVisible();
    expect(laboratoryMocks.deactivate).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Desactivar' }));

    expect(laboratoryMocks.deactivate).toHaveBeenCalledWith('lab-1');
  });

  it('uses the dedicated reactivate permission', () => {
    laboratoryMocks.isActive = false;
    laboratoryMocks.hasPermission.mockImplementation(
      (permission: string) => permission !== 'laboratory.reactivate',
    );

    renderPage();

    expect(screen.queryByRole('button', { name: 'Reactivar' })).toBeNull();
  });

  it('reports a reactivation failure and restores the action', async () => {
    const user = userEvent.setup();
    laboratoryMocks.isActive = false;
    laboratoryMocks.reactivate.mockRejectedValueOnce(new Error('internal detail'));
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Reactivar' }));

    expect(
      await screen.findByText('No se pudo reactivar el laboratorio.'),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Reactivar' })).toBeEnabled();
    expect(laboratoryMocks.reactivate).toHaveBeenCalledTimes(1);
  });
});
