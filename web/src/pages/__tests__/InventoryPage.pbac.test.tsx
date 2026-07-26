import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  clearTestSession,
  seedTestSession,
} from '@/test-utils/auth';

vi.mock('@/hooks/useInventory', () => ({
  useInventory: vi.fn(() => ({
    items: [],
    summary: {
      totalItems: 0,
      lowStockCount: 0,
      outOfStockCount: 0,
      expiringSoonCount: 0,
      expiredCount: 0,
    },
    lowStockItems: [],
    expiringBatches: [],
    recentMovements: [],
    loading: false,
    error: null,
    stockIn: vi.fn(),
    consume: vi.fn(),
    adjust: vi.fn(),
  })),
}));

import InventoryPage from '@/pages/InventoryPage';

describe('InventoryPage PBAC rendering', () => {
  beforeEach(() => {
    clearTestSession();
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
