import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  clearTestSession,
  seedTestSession,
} from '@/test-utils/auth';

const useInventoryMock = vi.fn();

vi.mock('@/hooks/useInventory', () => ({
  useInventory: (...args: unknown[]) => useInventoryMock(...args),
}));

import InventoryPage from '@/pages/InventoryPage';

const emptyInventory = {
  items: [] as Array<Record<string, unknown>>,
  categories: [] as Array<Record<string, unknown>>,
  summary: {
    totalItems: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    expiringSoonCount: 0,
    expiredCount: 0,
  },
  lowStockItems: [] as Array<Record<string, unknown>>,
  expiringBatches: [] as Array<Record<string, unknown>>,
  recentMovements: [] as Array<Record<string, unknown>>,
  itemsLoading: false,
  summaryLoading: false,
  lowStockLoading: false,
  expiringLoading: false,
  movementsLoading: false,
  error: null,
  stockIn: vi.fn(),
  consume: vi.fn(),
  adjust: vi.fn(),
  createCategory: vi.fn(),
  createItem: vi.fn(),
};

describe('InventoryPage PBAC rendering', () => {
  beforeEach(() => {
    clearTestSession();
    useInventoryMock.mockImplementation(() => ({ ...emptyInventory }));
  });

  it('hides movement actions without movement permissions', () => {
    seedTestSession({ permissions: ['inventory.read'] });

    render(<InventoryPage />);

    expect(screen.queryByRole('button', { name: /entrada/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /consumir/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /ajustar/i })).toBeNull();
  });

  it('shows movement actions with movement permissions', () => {
    seedTestSession({
      permissions: [
        'inventory.read',
        'inventory.movement.create',
        'inventory.movement.adjust',
      ],
    });

    render(<InventoryPage />);

    expect(screen.getByRole('button', { name: /entrada/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /consumir/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /ajustar/i })).toBeDefined();
  });

  it('hides catalog creation without category and item permissions', () => {
    seedTestSession({
      permissions: ['inventory.read', 'inventory.movement.create'],
    });

    render(<InventoryPage />);

    expect(screen.queryByRole('button', { name: 'Nueva categoría' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Nuevo artículo' })).toBeNull();
  });

  it('shows catalog creation with category and item permissions', () => {
    seedTestSession({
      permissions: [
        'inventory.read',
        'inventory.category.create',
        'inventory.item.create',
      ],
    });

    render(<InventoryPage />);

    expect(screen.getByRole('button', { name: 'Nueva categoría' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Nuevo artículo' })).toBeDefined();
  });
});

describe('InventoryPage behavior', () => {
  beforeEach(() => {
    clearTestSession();
    seedTestSession({
      permissions: [
        'inventory.read',
        'inventory.category.create',
        'inventory.item.create',
        'inventory.movement.create',
        'inventory.movement.adjust',
      ],
    });
  });

  const mockItems = [
    {
      id: 'item-1',
      code: 'COD-001',
      name: 'Resina Compuesta',
      description: 'Resina dental',
      categoryId: 'cat-1',
      unitOfMeasure: 'unidad',
      itemType: 'CONSUMABLE',
      currentStock: 50,
      minimumStock: 10,
      unitCost: 100,
      requiresBatchTracking: false,
      requiresExpirationTracking: false,
      locationId: null,
      isActive: true,
      createdById: 'user-1',
      createdAt: '2026-07-01T00:00:00.000Z',
      updatedAt: '2026-07-01T00:00:00.000Z',
    },
    {
      id: 'item-2',
      code: 'COD-002',
      name: 'Guantes Nitrilo',
      description: 'Guantes',
      categoryId: 'cat-2',
      unitOfMeasure: 'caja',
      itemType: 'CONSUMABLE',
      currentStock: 5,
      minimumStock: 20,
      unitCost: 50,
      requiresBatchTracking: false,
      requiresExpirationTracking: true,
      locationId: null,
      isActive: true,
      createdById: 'user-1',
      createdAt: '2026-07-01T00:00:00.000Z',
      updatedAt: '2026-07-01T00:00:00.000Z',
    },
  ];

  const mockLowStockItems = [
    {
      id: 'item-2',
      code: 'COD-002',
      name: 'Guantes Nitrilo',
      currentStock: 5,
      minimumStock: 20,
      unitOfMeasure: 'caja',
    },
  ];

  it('renders items list', () => {
    useInventoryMock.mockReturnValue({
      ...emptyInventory,
      items: mockItems,
    });

    render(<InventoryPage />);

    expect(screen.getByText('Inventario')).toBeDefined();
    expect(screen.getByText('Resina Compuesta')).toBeDefined();
    expect(screen.getByText('Guantes Nitrilo')).toBeDefined();
  });

  it('renders search input', () => {
    useInventoryMock.mockReturnValue({
      ...emptyInventory,
      items: mockItems,
    });

    render(<InventoryPage />);

    const searchInput = screen.getByPlaceholderText('Buscar artículos...');
    expect(searchInput).toBeDefined();
  });

  it('renders loading skeleton', () => {
    useInventoryMock.mockReturnValue({
      ...emptyInventory,
      itemsLoading: true,
      items: [],
    });

    const { container } = render(<InventoryPage />);

    expect(container.querySelector('.animate-pulse')).toBeDefined();
  });

  it('renders error state', () => {
    useInventoryMock.mockReturnValue({
      ...emptyInventory,
      error: 'Failed to load inventory',
    });

    render(<InventoryPage />);

    expect(screen.getByText('No se pudo cargar el inventario.')).toBeDefined();
  });

  it('renders empty state', () => {
    useInventoryMock.mockReturnValue({
      ...emptyInventory,
    });

    render(<InventoryPage />);

    expect(screen.getByText('No se encontraron artículos.')).toBeDefined();
  });

  it('renders low stock alert badge', () => {
    useInventoryMock.mockReturnValue({
      ...emptyInventory,
      items: mockItems,
      lowStockItems: mockLowStockItems,
    });

    render(<InventoryPage />);

    const matches = screen.getAllByText('Guantes Nitrilo');
    expect(matches.length).toBe(2);
    expect(screen.getByText('5/20 caja')).toBeDefined();
  });

  it('associates movement labels with their controls', async () => {
    const user = userEvent.setup();
    useInventoryMock.mockReturnValue({ ...emptyInventory, items: mockItems });
    render(<InventoryPage />);

    await user.click(screen.getByRole('button', { name: /entrada/i }));

    expect(screen.getByLabelText('Artículo *')).toHaveAttribute('id', 'inventory-item-id');
    expect(screen.getByLabelText('Cantidad *')).toHaveAttribute('id', 'inventory-quantity');
    expect(screen.queryByPlaceholderText('UUID')).toBeNull();
    expect(screen.getByRole('option', { name: 'COD-001 · Resina Compuesta' })).toBeDefined();
  });

  it('creates a category and keeps the dialog open on failure', async () => {
    const user = userEvent.setup();
    const createCategory = vi.fn()
      .mockRejectedValueOnce(new Error('internal details'))
      .mockResolvedValueOnce(undefined);
    useInventoryMock.mockReturnValue({
      ...emptyInventory,
      createCategory,
    });
    render(<InventoryPage />);

    await user.click(screen.getByRole('button', { name: 'Nueva categoría' }));
    await user.type(screen.getByLabelText('Nombre de categoría *'), 'Materiales');
    await user.click(screen.getByRole('button', { name: 'Crear categoría' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo crear la categoría.',
    );
    expect(screen.getByRole('dialog')).toBeDefined();

    await user.click(screen.getByRole('button', { name: 'Crear categoría' }));
    expect(createCategory).toHaveBeenLastCalledWith({ name: 'Materiales' });
  });

  it('creates an inventory item from a visible category', async () => {
    const user = userEvent.setup();
    const createItem = vi.fn().mockResolvedValue(undefined);
    useInventoryMock.mockReturnValue({
      ...emptyInventory,
      categories: [{ id: 'cat-1', name: 'Materiales', isActive: true }],
      createItem,
    });
    render(<InventoryPage />);

    await user.click(screen.getByRole('button', { name: 'Nuevo artículo' }));
    await user.type(screen.getByLabelText('Código *'), 'res-001');
    await user.type(screen.getByLabelText('Nombre *'), 'Resina compuesta');
    await user.selectOptions(screen.getByLabelText('Categoría *'), 'cat-1');
    await user.clear(screen.getByLabelText('Stock mínimo'));
    await user.type(screen.getByLabelText('Stock mínimo'), '5');
    await user.click(screen.getByRole('button', { name: 'Crear artículo' }));

    expect(createItem).toHaveBeenCalledWith({
      categoryId: 'cat-1',
      code: 'RES-001',
      minimumStock: 5,
      name: 'Resina compuesta',
      unitOfMeasure: 'UNIT',
    });
  });

  it('registers stock using the selected inventory item id', async () => {
    const user = userEvent.setup();
    const stockIn = vi.fn().mockResolvedValue(undefined);
    useInventoryMock.mockReturnValue({
      ...emptyInventory,
      items: mockItems,
      stockIn,
    });
    render(<InventoryPage />);

    await user.click(screen.getByRole('button', { name: /entrada/i }));
    await user.selectOptions(screen.getByLabelText('Artículo *'), 'item-1');
    await user.clear(screen.getByLabelText('Cantidad *'));
    await user.type(screen.getByLabelText('Cantidad *'), '3');
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(stockIn).toHaveBeenCalledWith({
      inventoryItemId: 'item-1',
      quantity: 3,
    });
  });
});
