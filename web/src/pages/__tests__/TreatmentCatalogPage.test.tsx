import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MockedProvider } from '@apollo/client/testing/react';
import { MemoryRouter } from 'react-router-dom';
import { gql } from '@apollo/client';

const TREATMENTS_QUERY = gql`
  query Treatments($search: String) {
    treatments(search: $search) {
      id name description price estimatedDuration isActive createdAt updatedAt
    }
  }
`;

const UPDATE_MUTATION = gql`
  mutation UpdateTreatment($id: String!, $input: UpdateTreatmentInput!) {
    updateTreatment(id: $id, input: $input) {
      id name description price estimatedDuration isActive createdAt updatedAt
    }
  }
`;

const DEACTIVATE_MUTATION = gql`
  mutation DeactivateTreatment($id: String!) {
    deactivateTreatment(id: $id) {
      id isActive
    }
  }
`;

const mockPermissions = vi.hoisted(() => ({
  hasPermission: vi.fn(() => true),
}));

vi.mock('@/lib/auth', () => ({
  hasPermission: (p: string) => mockPermissions.hasPermission(p),
}));

import TreatmentCatalogPage from '../../pages/TreatmentCatalogPage';

const twoTreatments = [
  { id: '1', name: 'Prophylaxis Cleaning', description: 'Routine cleaning', price: 120, estimatedDuration: 45, isActive: true, createdAt: '2024-01-01T00:00:00.000Z', updatedAt: '2024-01-01T00:00:00.000Z' },
  { id: '2', name: 'Teeth Whitening', description: 'Cosmetic whitening', price: 250, estimatedDuration: 60, isActive: true, createdAt: '2024-01-01T00:00:00.000Z', updatedAt: '2024-01-01T00:00:00.000Z' },
];

function dataMock() {
  return { request: { query: TREATMENTS_QUERY }, result: { data: { treatments: twoTreatments } } };
}

function emptyMock() {
  return { request: { query: TREATMENTS_QUERY }, result: { data: { treatments: [] } } };
}

function errorMock() {
  return { request: { query: TREATMENTS_QUERY }, error: new Error('Failed to fetch') };
}

describe('TreatmentCatalogPage', () => {
  beforeEach(() => {
    localStorage.setItem('accessToken', 'test-token');
    mockPermissions.hasPermission.mockReturnValue(true);
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('rendering', () => {
    it('renders treatment list', async () => {
      render(
        <MockedProvider mocks={[dataMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      expect(await screen.findByText('Prophylaxis Cleaning')).toBeDefined();
      expect(screen.getByText('Teeth Whitening')).toBeDefined();
    });

    it('shows empty state', async () => {
      render(
        <MockedProvider mocks={[emptyMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      expect(await screen.findByText('No se encontraron tratamientos')).toBeDefined();
    });

    it('shows error state', async () => {
      render(
        <MockedProvider mocks={[errorMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      expect(await screen.findByText('Failed to fetch')).toBeDefined();
    });

    it('does not show X delete button on cards', async () => {
      render(
        <MockedProvider mocks={[dataMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      await screen.findByText('Prophylaxis Cleaning');
      expect(screen.queryByLabelText('Desactivar tratamiento')).toBeNull();
    });

    it('hides create actions without create permission', async () => {
      mockPermissions.hasPermission.mockImplementation(
        (permission: string) => permission !== 'treatment.create',
      );
      render(
        <MockedProvider mocks={[dataMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );

      await screen.findByText('Prophylaxis Cleaning');
      expect(screen.queryByText('+ Nuevo Tratamiento')).toBeNull();
    });
  });

  describe('edit dialog', () => {
    it('associates validation messages with treatment controls', async () => {
      const user = userEvent.setup();
      render(
        <MockedProvider mocks={[dataMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      await screen.findByText('Prophylaxis Cleaning');
      await user.click(screen.getByText('+ Nuevo Tratamiento'));
      await user.click(screen.getByRole('button', { name: 'Agregar Tratamiento' }));

      const name = screen.getByLabelText('Nombre');
      const description = screen.getByLabelText('Descripcion');
      const price = screen.getByLabelText('Precio ($)');

      expect(name).toHaveAttribute('aria-describedby', 'treatment-name-error');
      expect(description).toHaveAttribute('aria-describedby', 'treatment-description-error');
      expect(price).toHaveAttribute('aria-describedby', 'treatment-price-error');
      expect(document.querySelector('#treatment-name-error')).not.toBeNull();
    });

    it('opens edit dialog with current values', async () => {
      const user = userEvent.setup();
      render(
        <MockedProvider mocks={[dataMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      await screen.findByText('Prophylaxis Cleaning');

      const editButtons = screen.getAllByText('Editar');
      await user.click(editButtons[0]);

      expect(screen.getByText('Editar Tratamiento')).toBeDefined();
      const nameInput = screen.getByLabelText('Nombre') as HTMLInputElement;
      expect(nameInput.value).toBe('Prophylaxis Cleaning');
      const descInput = screen.getByLabelText('Descripcion') as HTMLTextAreaElement;
      expect(descInput.value).toBe('Routine cleaning');
      const priceInput = screen.getByLabelText('Precio ($)') as HTMLInputElement;
      expect(priceInput.value).toBe('120');
      const durInput = screen.getByLabelText('Duracion (min)') as HTMLInputElement;
      expect(durInput.value).toBe('45');
    });

    it('switching treatments replaces all values', async () => {
      const user = userEvent.setup();
      render(
        <MockedProvider mocks={[dataMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      await screen.findByText('Prophylaxis Cleaning');

      const editButtons = screen.getAllByText('Editar');
      await user.click(editButtons[0]);

      let nameInput = screen.getByLabelText('Nombre') as HTMLInputElement;
      expect(nameInput.value).toBe('Prophylaxis Cleaning');

      const cancelBtn = screen.getByRole('button', { name: 'Cancelar' });
      await user.click(cancelBtn);

      await user.click(editButtons[1]);

      nameInput = screen.getByLabelText('Nombre') as HTMLInputElement;
      expect(nameInput.value).toBe('Teeth Whitening');
      const descInput = screen.getByLabelText('Descripcion') as HTMLTextAreaElement;
      expect(descInput.value).toBe('Cosmetic whitening');
      const priceInput = screen.getByLabelText('Precio ($)') as HTMLInputElement;
      expect(priceInput.value).toBe('250');
    });

    it('create dialog does not reuse edit values', async () => {
      const user = userEvent.setup();
      render(
        <MockedProvider mocks={[dataMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      await screen.findByText('Prophylaxis Cleaning');

      const editButtons = screen.getAllByText('Editar');
      await user.click(editButtons[0]);
      const cancelBtn = screen.getByRole('button', { name: 'Cancelar' });
      await user.click(cancelBtn);

      const newBtn = screen.getByText('+ Nuevo Tratamiento');
      await user.click(newBtn);

      expect(screen.getByText('Nuevo Tratamiento')).toBeDefined();
      const nameInput = screen.getByLabelText('Nombre') as HTMLInputElement;
      expect(nameInput.value).toBe('');
    });

    it('save calls update with correct id and values', async () => {
      const updateMock = { request: { query: UPDATE_MUTATION, variables: { id: '1', input: { name: 'Updated', description: 'Desc', price: 200, estimatedDuration: 30 } } }, result: { data: { updateTreatment: { id: '1', name: 'Updated', description: 'Desc', price: 200, estimatedDuration: 30, isActive: true, createdAt: '', updatedAt: '' } } } };
      const user = userEvent.setup();
      render(
        <MockedProvider mocks={[dataMock(), updateMock, dataMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      await screen.findByText('Prophylaxis Cleaning');

      await user.click(screen.getAllByText('Editar')[0]);
      await user.clear(screen.getByLabelText('Nombre'));
      await user.type(screen.getByLabelText('Nombre'), 'Updated');
      await user.clear(screen.getByLabelText('Descripcion'));
      await user.type(screen.getByLabelText('Descripcion'), 'Desc');
      await user.clear(screen.getByLabelText('Precio ($)'));
      await user.type(screen.getByLabelText('Precio ($)'), '200');
      await user.clear(screen.getByLabelText('Duracion (min)'));
      await user.type(screen.getByLabelText('Duracion (min)'), '30');

      await user.click(screen.getByText('Guardar Cambios'));
      await waitFor(() => {
        expect(screen.queryByText('Editar Tratamiento')).toBeNull();
      });
    });

    it('shows error on update failure without closing dialog', async () => {
      const failMock = { request: { query: UPDATE_MUTATION, variables: { id: '1', input: { name: 'Updated', description: 'Desc', price: 200, estimatedDuration: 30 } } }, error: new Error('Server error') };
      const user = userEvent.setup();
      render(
        <MockedProvider mocks={[dataMock(), failMock]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      await screen.findByText('Prophylaxis Cleaning');

      await user.click(screen.getAllByText('Editar')[0]);
      await user.clear(screen.getByLabelText('Nombre'));
      await user.type(screen.getByLabelText('Nombre'), 'Updated');
      await user.clear(screen.getByLabelText('Descripcion'));
      await user.type(screen.getByLabelText('Descripcion'), 'Desc');
      await user.clear(screen.getByLabelText('Precio ($)'));
      await user.type(screen.getByLabelText('Precio ($)'), '200');
      await user.clear(screen.getByLabelText('Duracion (min)'));
      await user.type(screen.getByLabelText('Duracion (min)'), '30');

      await user.click(screen.getByText('Guardar Cambios'));
      expect(await screen.findByText('No se pudo guardar el tratamiento.')).toBeDefined();
      expect(screen.getByText('Editar Tratamiento')).toBeDefined();
    });
  });

  describe('delete', () => {
    it('shows Eliminar tratamiento in edit dialog with permission', async () => {
      const user = userEvent.setup();
      render(
        <MockedProvider mocks={[dataMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      await screen.findByText('Prophylaxis Cleaning');
      await user.click(screen.getAllByText('Editar')[0]);
      expect(screen.getByText('Eliminar tratamiento')).toBeDefined();
    });

    it('hides Eliminar tratamiento without deactivate permission', async () => {
      mockPermissions.hasPermission.mockImplementation((p: string) => p !== 'treatment.deactivate');
      const user = userEvent.setup();
      render(
        <MockedProvider mocks={[dataMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      await screen.findByText('Prophylaxis Cleaning');
      await user.click(screen.getAllByText('Editar')[0]);
      expect(screen.queryByText('Eliminar tratamiento')).toBeNull();
    });

    it('closes edit before opening a single confirmation dialog', async () => {
      const user = userEvent.setup();
      render(
        <MockedProvider mocks={[dataMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      await screen.findByText('Prophylaxis Cleaning');
      await user.click(screen.getAllByText('Editar')[0]);
      await user.click(screen.getByText('Eliminar tratamiento'));

      expect(screen.getAllByRole('dialog')).toHaveLength(1);
      expect(screen.queryByText('Editar Tratamiento')).toBeNull();
      expect(screen.getAllByText(/Prophylaxis Cleaning/).length).toBeGreaterThan(0);
    });

    it('cancel confirmation does not delete', async () => {
      const user = userEvent.setup();
      render(
        <MockedProvider mocks={[dataMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      await screen.findByText('Prophylaxis Cleaning');
      await user.click(screen.getAllByText('Editar')[0]);
      await user.click(screen.getByText('Eliminar tratamiento'));

      const cancelButtons = screen.getAllByText('Cancelar');
      const confirmCancelBtn = cancelButtons[cancelButtons.length - 1];
      await user.click(confirmCancelBtn);

      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('confirm executes deactivate mutation', async () => {
      const deactivateMock = { request: { query: DEACTIVATE_MUTATION, variables: { id: '1' } }, result: { data: { deactivateTreatment: { id: '1', isActive: false } } } };
      const user = userEvent.setup();
      render(
        <MockedProvider mocks={[dataMock(), deactivateMock, dataMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      await screen.findByText('Prophylaxis Cleaning');
      await user.click(screen.getAllByText('Editar')[0]);
      await user.click(screen.getByText('Eliminar tratamiento'));

      const confirmBtns = screen.getAllByText('Eliminar');
      const confirmDeleteBtn = confirmBtns[confirmBtns.length - 1];
      await user.click(confirmDeleteBtn);

      await waitFor(() => {
        expect(screen.queryByText('Eliminar tratamiento')).toBeNull();
      });
    });

    it('hides Edit button without update permission', async () => {
      mockPermissions.hasPermission.mockImplementation((p: string) => p !== 'treatment.update');
      render(
        <MockedProvider mocks={[dataMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      await screen.findByText('Prophylaxis Cleaning');
      expect(screen.queryByText('Editar')).toBeNull();
    });
  });
});
