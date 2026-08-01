import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { MockedProvider } from '@apollo/client/testing/react';
import { gql } from '@apollo/client';
import Login from '../Login';

const renderLogin = (mocks: unknown[] = []) =>
  render(
    <MemoryRouter>
      <MockedProvider mocks={mocks} addTypename={false}>
        <Login />
      </MockedProvider>
    </MemoryRouter>
  );

const LOGIN_MUTATION = gql`
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      accessToken
      refreshToken
      user {
        id email firstName lastName roles permissions
      }
    }
  }
`;

const mockLoginSuccess = {
  request: {
    query: LOGIN_MUTATION,
    variables: { input: { email: 'dentist@dentalcore.com', password: 'Password123!' } },
  },
  result: {
    data: {
      login: {
        accessToken: 'test-access-token',
        refreshToken: 'test-refresh-token',
        user: {
          id: '1',
          email: 'dentist@dentalcore.com',
          firstName: 'Carlos',
          lastName: 'Orozco',
          roles: ['DENTIST'],
          permissions: ['patient.read'],
        },
      },
    },
  },
};

const mockLoginError = {
  request: {
    query: LOGIN_MUTATION,
    variables: { input: { email: 'bad@email.com', password: 'wrongpassword' } },
  },
  error: new Error('Invalid credentials'),
};

describe('Login Page', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders login form', () => {
    renderLogin();

    expect(screen.getByText('DentalCore')).toBeDefined();
    expect(screen.getByPlaceholderText('Ingresa tu correo')).toBeDefined();
    expect(screen.getByPlaceholderText('••••••••')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Iniciar sesión' })).toBeDefined();
  });

  it('shows validation error when fields are empty', async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    const error = screen.getByText('Todos los campos son requeridos.');
    const email = screen.getByLabelText('Correo electrónico');
    const password = screen.getByLabelText('Contraseña');

    expect(error.closest('#login-error')).not.toBeNull();
    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(email).toHaveAttribute('aria-describedby', 'login-error');
    expect(password).toHaveAttribute('aria-invalid', 'true');
    expect(password).toHaveAttribute('aria-describedby', 'login-error');
  });

  it('shows validation error when only email is empty', async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByPlaceholderText('••••••••'), 'Password123!');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(screen.getByText('Todos los campos son requeridos.')).toBeDefined();
  });

  it('shows validation error when only password is empty', async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByPlaceholderText('Ingresa tu correo'), 'dentist@dentalcore.com');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(screen.getByText('Todos los campos son requeridos.')).toBeDefined();
  });

  it('displays error message on invalid credentials', async () => {
    const user = userEvent.setup();
    renderLogin([mockLoginError]);

    await user.type(screen.getByPlaceholderText('Ingresa tu correo'), 'bad@email.com');
    await user.type(screen.getByPlaceholderText('••••••••'), 'wrongpassword');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    const errorMessage = await screen.findByText(
      'Credenciales inválidas. Verifica tu email y contraseña.',
    );
    expect(errorMessage).toBeDefined();
  });

  it('stores tokens on successful login', async () => {
    const user = userEvent.setup();
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');

    renderLogin([mockLoginSuccess]);

    await user.type(screen.getByPlaceholderText('Ingresa tu correo'), 'dentist@dentalcore.com');
    await user.type(screen.getByPlaceholderText('••••••••'), 'Password123!');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    await vi.waitFor(() => {
      expect(setItemSpy).toHaveBeenCalledWith('accessToken', 'test-access-token');
    });
    expect(setItemSpy).toHaveBeenCalledWith('refreshToken', 'test-refresh-token');
    expect(setItemSpy).toHaveBeenCalledWith(
      'user',
      JSON.stringify(mockLoginSuccess.result.data.login.user),
    );
  });

  it('shows loading state while submitting', async () => {
    const user = userEvent.setup();
    renderLogin([mockLoginSuccess]);

    await user.type(screen.getByPlaceholderText('Ingresa tu correo'), 'dentist@dentalcore.com');
    await user.type(screen.getByPlaceholderText('••••••••'), 'Password123!');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(screen.getByRole('button', { name: 'Ingresando...' })).toBeDefined();
  });

  it('toggles password visibility', async () => {
    const user = userEvent.setup();
    renderLogin();

    const passwordInput = screen.getByPlaceholderText('••••••••');
    expect(passwordInput.getAttribute('type')).toBe('password');

    const toggleButtons = screen.getAllByRole('button');
    const toggleButton = toggleButtons.find((b) => !b.textContent);
    if (toggleButton) {
      await user.click(toggleButton);
      expect(passwordInput.getAttribute('type')).toBe('text');
    }
  });

  it('updates email and password values on input change', async () => {
    const user = userEvent.setup();
    renderLogin();

    const emailInput = screen.getByPlaceholderText('Ingresa tu correo');
    const passwordInput = screen.getByPlaceholderText('••••••••');

    await user.type(emailInput, 'test@mail.com');
    await user.type(passwordInput, 'secret123');

    expect(emailInput).toHaveValue('test@mail.com');
    expect(passwordInput).toHaveValue('secret123');
  });
});
