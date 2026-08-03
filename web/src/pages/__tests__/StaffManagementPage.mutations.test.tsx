import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearTestSession, seedTestSession } from '@/test-utils/auth';

const staffMocks = vi.hoisted(() => ({
  create: vi.fn(),
  createUser: vi.fn(),
  update: vi.fn(),
  updatePassword: vi.fn(),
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
    roles: [
      { id: 'role-admin', code: 'ADMIN', name: 'Administrador', isActive: true },
      { id: 'role-dentist', code: 'DENTIST', name: 'Odontologo', isActive: true },
    ],
    loading: false,
    error: null,
    create: staffMocks.create,
    createUser: staffMocks.createUser,
    update: staffMocks.update,
    updatePassword: staffMocks.updatePassword,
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
    staffMocks.createUser.mockRejectedValueOnce(new Error('internal detail'));
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Agregar miembro' }));
    await user.type(screen.getByLabelText('Nombre *'), 'Bruno');
    await user.type(screen.getByLabelText('Apellidos *'), 'Lopez');
    await user.type(screen.getByLabelText('Correo electrónico *'), 'bruno@example.com');
    await user.selectOptions(screen.getByLabelText('Rol *'), 'DENTIST');
    await user.click(screen.getByRole('button', { name: 'Agregar' }));

    expect(await screen.findByText('No se pudo guardar el miembro del personal.')).toBeVisible();
    expect(screen.getByLabelText('Nombre *')).toHaveValue('Bruno');
    expect(screen.getByRole('dialog')).toBeVisible();
  });

  it('associates required field errors with staff controls', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Agregar miembro' }));
    const firstName = screen.getByLabelText('Nombre *');
    const lastName = screen.getByLabelText('Apellidos *');
    const email = screen.getByLabelText('Correo electrónico *');
    const role = screen.getByLabelText('Rol *');
    await user.click(screen.getByRole('button', { name: 'Agregar' }));

    expect(firstName).toHaveAttribute('aria-invalid', 'true');
    expect(firstName).toHaveAttribute('aria-describedby', 'staff-first-name-error');
    expect(lastName).toHaveAttribute('aria-invalid', 'true');
    expect(lastName).toHaveAttribute('aria-describedby', 'staff-last-name-error');
    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(email).toHaveAttribute('aria-describedby', 'staff-email-error');
    expect(role).toHaveAttribute('aria-invalid', 'true');
    expect(role).toHaveAttribute('aria-describedby', 'staff-role-error');
    expect(document.querySelector('#staff-first-name-error')).not.toBeNull();
    expect(document.querySelector('#staff-role-error')).not.toBeNull();
  });

  it('keeps deactivation open when the mutation fails', async () => {
    const user = userEvent.setup();
    staffMocks.deactivate.mockRejectedValueOnce(new Error('internal detail'));
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Desactivar' }));
    await user.click(screen.getByRole('button', { name: 'Desactivar' }));

    expect(await screen.findByText('No se pudo desactivar el miembro del personal.')).toBeVisible();
    expect(screen.getByRole('dialog')).toBeVisible();
    expect(staffMocks.deactivate).toHaveBeenCalledWith('staff-1');
  });

  it('hides staff mutations from a read-only user', () => {
    clearTestSession();
    seedTestSession({ permissions: ['staff.read'] });

    renderPage();

    expect(screen.queryByRole('button', { name: 'Agregar miembro' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Editar' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Desactivar' })).toBeNull();
  });

  it('creates a staff user with a generated password and shows credentials once', async () => {
    const user = userEvent.setup();
    staffMocks.createUser.mockResolvedValue({
      data: {
        createStaffUser: {
          staff: {
            id: 'staff-2',
            userId: 'user-2',
            userName: 'Bruno Lopez',
            userEmail: 'bruno@example.com',
            role: 'DENTIST',
            specialty: null,
            status: 'ACTIVE',
            isActive: true,
          },
          temporaryPassword: 'Gx7!kP9mQw2zA1',
        },
      },
    });
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Agregar miembro' }));
    await user.type(screen.getByLabelText('Nombre *'), 'Bruno');
    await user.type(screen.getByLabelText('Apellidos *'), 'Lopez');
    await user.type(screen.getByLabelText('Correo electrónico *'), 'bruno@example.com');
    await user.selectOptions(screen.getByLabelText('Rol *'), 'DENTIST');
    await user.click(screen.getByRole('button', { name: 'Agregar' }));

    expect(await screen.findByText('Miembro creado')).toBeVisible();
    expect(screen.getByText('Gx7!kP9mQw2zA1')).toBeVisible();
    expect(staffMocks.createUser).toHaveBeenCalledWith({
      firstName: 'Bruno',
      lastName: 'Lopez',
      email: 'bruno@example.com',
      roleCode: 'DENTIST',
      specialty: undefined,
      password: undefined,
    });
  });

  it('generates a password when the admin clicks the generate button', async () => {
    const user = userEvent.setup();
    staffMocks.createUser.mockResolvedValue({
      data: {
        createStaffUser: {
          staff: {
            id: 'staff-3',
            userId: 'user-3',
            userName: 'Clara Diaz',
            userEmail: 'clara@example.com',
            role: 'ASSISTANT',
            specialty: null,
            status: 'ACTIVE',
            isActive: true,
          },
          temporaryPassword: 'Hj8!lQ2mXw4zB1',
        },
      },
    });
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Agregar miembro' }));
    await user.click(screen.getByRole('button', { name: 'Generar contraseña' }));

    const passwordInput = screen.getByLabelText('Contraseña (opcional)') as HTMLInputElement;
    expect(passwordInput.value).toMatch(/^.{10,}$/);
  });

  it('resets a staff member password from the card', async () => {
    const user = userEvent.setup();
    staffMocks.updatePassword.mockResolvedValue({ data: { updateStaffPassword: true } });
    renderPage();

    await user.click(screen.getByRole('button', { name: /contraseña/i }));
    await user.type(screen.getByLabelText('Nueva contraseña'), 'NewPass123!');
    await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));

    expect(await screen.findByText('Ana Martinez')).toBeVisible();
    expect(staffMocks.updatePassword).toHaveBeenCalledWith('user-1', 'NewPass123!');
  });
});
