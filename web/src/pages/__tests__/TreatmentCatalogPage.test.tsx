import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MockedProvider } from '@apollo/client/testing/react';
import { MemoryRouter } from 'react-router-dom';
import { gql } from '@apollo/client';

const TREATMENTS_QUERY = gql`
  query Treatments($search: String) {
    treatments(search: $search) {
      id name description price estimatedDuration isActive usageCount confirmedRevenue createdAt updatedAt
    }
  }
`;

const UPDATE_MUTATION = gql`
  mutation UpdateTreatment($id: String!, $input: UpdateTreatmentInput!) {
    updateTreatment(id: $id, input: $input) {
      id name description price estimatedDuration isActive usageCount confirmedRevenue createdAt updatedAt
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

const REACTIVATE_MUTATION = gql`
  mutation ReactivateTreatment($id: String!) {
    reactivateTreatment(id: $id) {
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

const baseTreatment = {
  description: 'Routine cleaning',
  estimatedDuration: 45,
  isActive: true,
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
};

const twoTreatments = [
  { id: '1', name: 'Prophylaxis Cleaning', price: 120, usageCount: 5, confirmedRevenue: 360, ...baseTreatment },
  { id: '2', name: 'Teeth Whitening', price: 250, usageCount: 2, confirmedRevenue: 500, ...baseTreatment },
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

function withInactiveMock() {
  const active = { id: '1', name: 'Prophylaxis Cleaning', price: 120, ...baseTreatment };
  const inactive = { ...active, id: '2', name: 'Teeth Whitening', price: 250, isActive: false, usageCount: 0, confirmedRevenue: 0 };
  return { request: { query: TREATMENTS_QUERY }, result: { data: { treatments: [inactive, active] } } };
}

function activeOnlyMock() {
  const active = { id: '1', name: 'Prophylaxis Cleaning', price: 120, ...baseTreatment };
  return { request: { query: TREATMENTS_QUERY }, result: { data: { treatments: [active] } } };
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

    it('formats prices in MXN', async () => {
      render(
        <MockedProvider mocks={[dataMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      await screen.findByText('Prophylaxis Cleaning');
      expect(screen.getByText(/\$120\.00\s*MXN/)).toBeDefined();
      expect(screen.getByText(/\$250\.00\s*MXN/)).toBeDefined();
    });

    it('shows usage count and revenue', async () => {
      render(
        <MockedProvider mocks={[dataMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      await screen.findByText('Prophylaxis Cleaning');
      expect(screen.getByText('5 citas')).toBeDefined();
      expect(screen.getByText(/\$360\.00\s*MXN\s*ingresos/)).toBeDefined();
    });

    it('hides revenue without dashboard.revenue.read permission', async () => {
      mockPermissions.hasPermission.mockImplementation(
        (p: string) => p !== 'dashboard.revenue.read',
      );
      render(
        <MockedProvider mocks={[dataMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      await screen.findByText('Prophylaxis Cleaning');
      expect(screen.getByText('5 citas')).toBeDefined();
      expect(screen.queryByText(/ingresos/)).toBeNull();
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
      expect(await screen.findByText('No se pudo completar la operación.')).toBeDefined();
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

  describe('inactive treatments', () => {
    it('hides inactive treatments by default', async () => {
      render(
        <MockedProvider mocks={[withInactiveMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      await screen.findByText('Prophylaxis Cleaning');
      expect(screen.queryByText('Teeth Whitening')).toBeNull();
    });

    it('shows inactive treatments with a badge when toggled', async () => {
      const user = userEvent.setup();
      render(
        <MockedProvider mocks={[withInactiveMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      await screen.findByText('Prophylaxis Cleaning');
      await user.click(screen.getByLabelText('Mostrar inactivos'));
      expect(screen.getByText('Teeth Whitening')).toBeDefined();
      expect(screen.getAllByText('Inactivo').length).toBeGreaterThan(0);
    });

    it('reactivates from the card', async () => {
      const reactivateMock = { request: { query: REACTIVATE_MUTATION, variables: { id: '2' } }, result: { data: { reactivateTreatment: { id: '2', isActive: true } } } };
      const user = userEvent.setup();
      render(
        <MockedProvider mocks={[withInactiveMock(), reactivateMock, activeOnlyMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      await screen.findByText('Prophylaxis Cleaning');
      await user.click(screen.getByLabelText('Mostrar inactivos'));
      await user.click(screen.getAllByRole('button', { name: /reactivar/i })[0]);

      await waitFor(() => {
        expect(screen.queryByRole('button', { name: /reactivar/i })).toBeNull();
      });
    });

    it('hides Reactivar without treatment.reactivate permission', async () => {
      mockPermissions.hasPermission.mockImplementation(
        (p: string) => p !== 'treatment.reactivate',
      );
      const user = userEvent.setup();
      render(
        <MockedProvider mocks={[withInactiveMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      await screen.findByText('Prophylaxis Cleaning');
      await user.click(screen.getByLabelText('Mostrar inactivos'));
      expect(screen.queryByRole('button', { name: /reactivar/i })).toBeNull();
    });

    it('shows Reactivar tratamiento in the edit dialog for inactive treatments', async () => {
      const user = userEvent.setup();
      render(
        <MockedProvider mocks={[withInactiveMock()]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      await screen.findByText('Prophylaxis Cleaning');
      await user.click(screen.getByLabelText('Mostrar inactivos'));
      await user.click(screen.getAllByText('Editar')[0]);
      expect(screen.getByText('Reactivar tratamiento')).toBeDefined();
    });
  });

  describe('sorting', () => {
    it('sorts by name when selected', async () => {
      const reversed = [twoTreatments[1], twoTreatments[0]];
      const mock = { request: { query: TREATMENTS_QUERY }, result: { data: { treatments: reversed } } };
      const user = userEvent.setup();
      render(
        <MockedProvider mocks={[mock]}>
          <MemoryRouter><TreatmentCatalogPage /></MemoryRouter>
        </MockedProvider>,
      );
      await screen.findByText('Prophylaxis Cleaning');

      await user.selectOptions(screen.getByLabelText('Ordenar tratamientos'), 'Nombre A-Z');

      const headings = screen.getAllByRole('heading', { level: 3 });
      expect(headings[0].textContent).toBe('Prophylaxis Cleaning');
      expect(headings[1].textContent).toBe('Teeth Whitening');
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
      expect(descInput.value).toBe('Routine cleaning');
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
      const updateMock = { request: { query: UPDATE_MUTATION, variables: { id: '1', input: { name: 'Updated', description: 'Desc', price: 200, estimatedDuration: 30 } } }, result: { data: { updateTreatment: { id: '1', name: 'Updated', description: 'Desc', price: 200, estimatedDuration: 30, isActive: true, usageCount: 0, confirmedRevenue: 0, createdAt: '', updatedAt: '' } } } };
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
