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
};

describe('InventoryPage PBAC rendering', () => {
  beforeEach(() => {
    clearTestSession();
    useInventoryMock.mockImplementation(() => ({ ...emptyInventory }));
  });

  it('hides movement actions without movement permissions', () => {
    seedTestSession({ permissions: ['inventory.read'] });

    render(<InventoryPage />);

    expect(screen.queryByRole('button', { name: /stock in/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /consume/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /adjust/i })).toBeNull();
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

    expect(screen.getByRole('button', { name: /stock in/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /consume/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /adjust/i })).toBeDefined();
  });
});

describe('InventoryPage behavior', () => {
  beforeEach(() => {
    clearTestSession();
    seedTestSession({
      permissions: ['inventory.read', 'inventory.movement.create', 'inventory.movement.adjust'],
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

    expect(screen.getByText('Inventory')).toBeDefined();
    expect(screen.getByText('Resina Compuesta')).toBeDefined();
    expect(screen.getByText('Guantes Nitrilo')).toBeDefined();
  });

  it('renders search input', () => {
    useInventoryMock.mockReturnValue({
      ...emptyInventory,
      items: mockItems,
    });

    render(<InventoryPage />);

    const searchInput = screen.getByPlaceholderText('Search items...');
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

    expect(screen.getByText('Failed to load inventory')).toBeDefined();
  });

  it('renders empty state', () => {
    useInventoryMock.mockReturnValue({
      ...emptyInventory,
    });

    render(<InventoryPage />);

    expect(screen.getByText('No items found.')).toBeDefined();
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

    await user.click(screen.getByRole('button', { name: /stock in/i }));

    expect(screen.getByLabelText('Item ID *')).toHaveAttribute('id', 'inventory-item-id');
    expect(screen.getByLabelText('Quantity *')).toHaveAttribute('id', 'inventory-quantity');
  });
});
