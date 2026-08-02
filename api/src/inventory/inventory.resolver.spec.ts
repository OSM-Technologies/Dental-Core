import { Test, TestingModule } from '@nestjs/testing';
import { InventoryResolver } from './inventory.resolver';
import { InventoryService } from './inventory.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({ PrismaService: jest.fn() }));

const CLINIC_ID = 'clinic-1';

const mockUser = {
  sub: 'user-1',
  email: 'u@t.com',
  roles: ['ADMIN'],
  permissions: ['inventory.read'],
  clinicId: CLINIC_ID,
};

const mockSvc = () => ({
  listCategories: jest.fn(),
  createCategory: jest.fn(),
  updateCategory: jest.fn(),
  deactivateCategory: jest.fn(),
  listItems: jest.fn(),
  findItemById: jest.fn(),
  createItem: jest.fn(),
  updateItem: jest.fn(),
  deactivateItem: jest.fn(),
  reactivateItem: jest.fn(),
  registerInitialStock: jest.fn(),
  registerStockIn: jest.fn(),
  registerConsumption: jest.fn(),
  registerAdjustment: jest.fn(),
  registerExpired: jest.fn(),
  reverseMovement: jest.fn(),
  listMovements: jest.fn(),
  createBatch: jest.fn(),
  listBatches: jest.fn(),
  createLocation: jest.fn(),
  listLocations: jest.fn(),
  getSummary: jest.fn(),
  getLowStockItems: jest.fn(),
  getExpiringBatches: jest.fn(),
});

describe('InventoryResolver', () => {
  let resolver: InventoryResolver;
  let s: ReturnType<typeof mockSvc>;

  beforeEach(async () => {
    jest.clearAllMocks();
    const mod: TestingModule = await Test.createTestingModule({
      providers: [InventoryResolver, { provide: InventoryService, useFactory: mockSvc }],
    })
      .overrideGuard(JwtAuthGuard).useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard).useValue({ canActivate: () => true })
      .compile();
    resolver = mod.get(InventoryResolver);
    s = mod.get(InventoryService);
  });

  it('inventoryCategories delegates', async () => {
    s.listCategories.mockResolvedValue([]);
    const r = await resolver.inventoryCategories(mockUser);
    expect(r).toEqual([]);
  });

  it('createCategory delegates', async () => {
    s.createCategory.mockResolvedValue({ id: 'c1' });
    resolver.createInventoryCategory(mockUser, { name: 'Test' });
    expect(s.createCategory).toHaveBeenCalledWith({ name: 'Test' }, CLINIC_ID);
  });

  it('createItem delegates with user', async () => {
    s.createItem.mockResolvedValue({} as any);
    resolver.createInventoryItem({ code: 'X', name: 'X', categoryId: 'c1' } as any, mockUser);
    expect(s.createItem).toHaveBeenCalledWith(expect.any(Object), 'user-1', CLINIC_ID);
  });

  it('inventoryItems delegates with filter and pagination', async () => {
    s.listItems.mockResolvedValue({ items: [], total: 0, skip: 0, take: 20 });
    const r = await resolver.inventoryItems(mockUser, undefined, 0, 20);
    expect(r.total).toBe(0);
  });

  it('registerStockEntry delegates with user', async () => {
    s.registerStockIn.mockResolvedValue({} as any);
    resolver.registerStockEntry({ inventoryItemId: 'i1', quantity: 10 } as any, mockUser);
    expect(s.registerStockIn).toHaveBeenCalledWith(expect.any(Object), 'user-1', CLINIC_ID);
  });

  it('getSummary delegates', async () => {
    s.getSummary.mockResolvedValue({ totalItems: 5, lowStockItems: 1, outOfStockItems: 0, expiringSoonBatches: 0, expiredBatches: 0, estimatedValue: null });
    const r = await resolver.inventorySummary(mockUser);
    expect(r.totalItems).toBe(5);
  });
});
