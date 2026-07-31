import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearTestSession, seedTestSession } from '@/test-utils/auth';

const staffMocks = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  deactivate: vi.fn(),
}));

vi.mock('@/hooks/useStaff', () => ({
  useStaff: vi.fn(() => ({
    staff: [
      {
        id: 'staff-1',
        userId: 'user-1',
        userName: 'Ana Martinez',
        userEmail: 'ana@example.com',
        role: 'DENTIST',
        specialty: 'GENERAL',
        status: 'ACTIVE',
        isActive: true,
      },
    ],
    loading: false,
    error: null,
    create: staffMocks.create,
    update: staffMocks.update,
    deactivate: staffMocks.deactivate,
  })),
}));

import StaffManagementPage from '@/pages/StaffManagementPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <StaffManagementPage />
    </MemoryRouter>,
  );
}

describe('StaffManagementPage mutation safety', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearTestSession();
    seedTestSession({
      permissions: [
        'staff.read',
        'staff.create',
        'staff.update',
        'staff.deactivate',
      ],
    });
    staffMocks.create.mockResolvedValue(undefined);
    staffMocks.update.mockResolvedValue(undefined);
    staffMocks.deactivate.mockResolvedValue(undefined);
  });

  it('keeps the add dialog open with entered values when creation fails', async () => {
    const user = userEvent.setup();
    staffMocks.create.mockRejectedValueOnce(new Error('internal detail'));
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Add Member' }));
    await user.type(screen.getByPlaceholderText('UUID del usuario'), 'user-2');
    await user.type(screen.getByPlaceholderText(/SENIOR_DENTIST/), 'DENTIST');
    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByText('No se pudo guardar el miembro del personal.')).toBeVisible();
    expect(screen.getByPlaceholderText('UUID del usuario')).toHaveValue('user-2');
    expect(screen.getByRole('dialog')).toBeVisible();
  });

  it('associates required field errors with staff controls', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Add Member' }));
    const userId = screen.getByLabelText('User ID');
    const role = screen.getByLabelText('Role');
    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(userId).toHaveAttribute('aria-invalid', 'true');
    expect(userId).toHaveAttribute('aria-describedby', 'staff-user-id-error');
    expect(role).toHaveAttribute('aria-invalid', 'true');
    expect(role).toHaveAttribute('aria-describedby', 'staff-role-error');
    expect(document.querySelector('#staff-user-id-error')).not.toBeNull();
    expect(document.querySelector('#staff-role-error')).not.toBeNull();
  });

  it('keeps deactivation open when the mutation fails', async () => {
    const user = userEvent.setup();
    staffMocks.deactivate.mockRejectedValueOnce(new Error('internal detail'));
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Deact' }));
    await user.click(screen.getByRole('button', { name: 'Deactivate' }));

    expect(await screen.findByText('No se pudo desactivar el miembro del personal.')).toBeVisible();
    expect(screen.getByRole('dialog')).toBeVisible();
    expect(staffMocks.deactivate).toHaveBeenCalledWith('staff-1');
  });

  it('hides staff mutations from a read-only user', () => {
    clearTestSession();
    seedTestSession({ permissions: ['staff.read'] });

    renderPage();

    expect(screen.queryByRole('button', { name: 'Add Member' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Deact' })).toBeNull();
  });
});
