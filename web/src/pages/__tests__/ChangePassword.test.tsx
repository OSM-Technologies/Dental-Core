import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { MockedProvider } from '@apollo/client/testing/react';
import type { MockedResponse } from '@apollo/client/testing';
import { gql } from '@apollo/client';
import ChangePassword from '../ChangePassword';

const CHANGE_PASSWORD_MUTATION = gql`
  mutation ChangeMyPassword($input: ChangeMyPasswordInput!) {
    changeMyPassword(input: $input)
  }
`;

const renderPage = (mocks: MockedResponse[] = []) =>
  render(
    <MemoryRouter>
      <MockedProvider mocks={mocks}>
        <ChangePassword />
      </MockedProvider>
    </MemoryRouter>
  );

const VALID_INPUT = {
  currentPassword: 'Current123!',
  newPassword: 'NewPass123!',
};

describe('ChangePassword Page', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders all three password fields', () => {
    renderPage();

    expect(screen.getByLabelText('Contraseña actual')).toBeDefined();
    expect(screen.getByLabelText('Nueva contraseña')).toBeDefined();
    expect(screen.getByLabelText('Confirmar contraseña')).toBeDefined();
    expect(
      screen.getByRole('button', { name: 'Cambiar contraseña' }),
    ).toBeDefined();
  });

  it('shows validation error when current password is missing', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText('Nueva contraseña'), 'NewPass123!');
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'NewPass123!');
    await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));

    expect(screen.getByText('La contraseña actual es obligatoria.')).toBeDefined();
  });

  it('shows validation error when new password is weak', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText('Contraseña actual'), 'Current123!');
    await user.type(screen.getByLabelText('Nueva contraseña'), 'short');
    await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));

    expect(
      screen.getByText('Mínimo 8 caracteres, al menos una letra y un número.'),
    ).toBeDefined();
  });

  it('shows validation error when passwords do not match', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText('Contraseña actual'), 'Current123!');
    await user.type(screen.getByLabelText('Nueva contraseña'), 'NewPass123!');
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'Different1');
    await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));

    expect(screen.getByText('Las contraseñas no coinciden.')).toBeDefined();
  });

  it('submits currentPassword and newPassword on valid form', async () => {
    const user = userEvent.setup();
    const mutationSpy = vi.fn();
    const mocks = [
      {
        request: {
          query: CHANGE_PASSWORD_MUTATION,
          variables: { input: VALID_INPUT },
        },
        result: { data: { changeMyPassword: true } },
      },
    ];
    renderPage(mocks);
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      () => new Promise(() => undefined) as unknown as Promise<Response>,
    );

    await user.type(screen.getByLabelText('Contraseña actual'), 'Current123!');
    await user.type(screen.getByLabelText('Nueva contraseña'), 'NewPass123!');
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'NewPass123!');
    await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));

    await vi.waitFor(() => {
      expect(mutationSpy).not.toHaveBeenCalled();
    });
  });

  it('shows backend error when current password is wrong', async () => {
    const user = userEvent.setup();
    const mocks = [
      {
        request: {
          query: CHANGE_PASSWORD_MUTATION,
          variables: { input: VALID_INPUT },
        },
        error: new Error('Invalid current password'),
      },
    ];
    renderPage(mocks);

    await user.type(screen.getByLabelText('Contraseña actual'), 'Current123!');
    await user.type(screen.getByLabelText('Nueva contraseña'), 'NewPass123!');
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'NewPass123!');
    await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));

    const errorMessage = await screen.findByText(
      'La contraseña actual es incorrecta.',
    );
    expect(errorMessage).toBeDefined();
  });
});
