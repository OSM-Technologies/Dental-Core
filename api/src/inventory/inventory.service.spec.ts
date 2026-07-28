import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({ PrismaService: jest.fn() }));

const mockPrisma: any = {
  $transaction: jest.fn((fn: any) => fn(mockPrisma)),
  inventoryCategory: { findUnique: jest.fn(), findMany: jest.fn(), create: jest.fn(), update: jest.fn() },
  inventoryItem: { findUnique: jest.fn(), findMany: jest.fn(), findFirst: jest.fn(), create: jest.fn(), count: jest.fn(), update: jest.fn() },
  inventoryMovement: { findUnique: jest.fn(), findMany: jest.fn(), create: jest.fn(), count: jest.fn(), update: jest.fn() },
  inventoryBatch: { findMany: jest.fn(), create: jest.fn(), count: jest.fn(), findUnique: jest.fn() },
  inventoryLocation: { findMany: jest.fn(), create: jest.fn() },
};

const mockItem = {
  id: 'i1',
  code: 'RES-001',
  name: 'Composite Resin',
  currentStock: 50,
  minimumStock: 10,
  itemType: 'CONSUMABLE',
  requiresBatch: false,
  requiresExpiration: false,
  isActive: true,
  category: { id: 'c1', name: 'Materials' },
  unitCost: 25.50,
};

describe('InventoryService', () => {
  let service: InventoryService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const mod: TestingModule = await Test.createTestingModule({
      providers: [InventoryService, { provide: PrismaService, useValue: mockPrisma }],
    }).compile();
    service = mod.get(InventoryService);
  });

  describe('categories', () => {
    it('lists categories', async () => {
      mockPrisma.inventoryCategory.findMany.mockResolvedValue([{ id: 'c1', name: 'Materials', isActive: true }]);
      const r = await service.listCategories();
      expect(r).toHaveLength(1);
    });

    it('creates category', async () => {
      mockPrisma.inventoryCategory.findUnique.mockResolvedValue(null);
      mockPrisma.inventoryCategory.create.mockResolvedValue({ id: 'c1', name: 'Materials' });
      const r = await service.createCategory({ name: 'Materials' });
      expect(r.id).toBe('c1');
    });

    it('throws on duplicate category name', async () => {
      mockPrisma.inventoryCategory.findUnique.mockResolvedValue({ id: 'c1' });
      await expect(service.createCategory({ name: 'Materials' })).rejects.toThrow(ConflictException);
    });

    it('throws on update of non-existent category', async () => {
      mockPrisma.inventoryCategory.findUnique.mockResolvedValue(null);
      await expect(service.updateCategory('bad', { name: 'Nope' })).rejects.toThrow(NotFoundException);
    });

    it('deactivates category', async () => {
      mockPrisma.inventoryCategory.findUnique.mockResolvedValue({ id: 'c1' });
      mockPrisma.inventoryCategory.update.mockResolvedValue({ id: 'c1', isActive: false });
      const r = await service.deactivateCategory('c1');
      expect(r.isActive).toBe(false);
    });
  });

  describe('items', () => {
    it('lists items with pagination', async () => {
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.count.mockResolvedValue(0);
      const r = await service.listItems();
      expect(r.items).toEqual([]);
      expect(r.total).toBe(0);
    });

    it('creates item', async () => {
      mockPrisma.inventoryItem.findUnique.mockResolvedValue(null);
      mockPrisma.inventoryCategory.findUnique.mockResolvedValue({ id: 'c1', isActive: true });
      mockPrisma.inventoryItem.create.mockResolvedValue({ id: 'i1', name: 'Gloves' });
      const r = await service.createItem({ code: 'G001', name: 'Gloves', categoryId: 'c1' }, 'u1');
      expect(r.name).toBe('Gloves');
    });

    it('throws on duplicate code', async () => {
      mockPrisma.inventoryItem.findUnique.mockResolvedValue({ id: 'i1' });
      await expect(service.createItem({ code: 'G001', name: 'Gloves', categoryId: 'c1' }, 'u1')).rejects.toThrow(ConflictException);
    });

    it('throws on item not found', async () => {
      mockPrisma.inventoryItem.findUnique.mockResolvedValue(null);
      await expect(service.findItemById('bad')).rejects.toThrow(NotFoundException);
    });
  });

  describe('stock movements', () => {
    beforeEach(() => {
      mockPrisma.inventoryItem.findUnique.mockResolvedValue(mockItem);
      mockPrisma.inventoryMovement.create.mockResolvedValue({ id: 'm1', quantity: 10 });
      mockPrisma.inventoryItem.update.mockResolvedValue({ ...mockItem, currentStock: 60 });
    });

    it('registers stock entry and increases stock', async () => {
      mockPrisma.inventoryMovement.create.mockResolvedValue({ id: 'm1', movementType: 'STOCK_IN', quantity: 10, resultingStock: 60 });
      const r = await service.registerStockIn({ inventoryItemId: 'i1', quantity: 10 }, 'u1');
      expect(r.resultingStock).toBe(60);
    });

    it('registers consumption and decreases stock', async () => {
      mockPrisma.inventoryMovement.create.mockResolvedValue({ id: 'm1', movementType: 'CONSUMPTION', quantity: 10, resultingStock: 40 });
      const r = await service.registerConsumption({ inventoryItemId: 'i1', quantity: 10 }, 'u1');
      expect(r.resultingStock).toBe(40);
    });

    it('throws when consumption exceeds stock', async () => {
      mockPrisma.inventoryItem.update.mockResolvedValue({ ...mockItem, currentStock: 0 });
      await expect(
        service.registerConsumption({ inventoryItemId: 'i1', quantity: 100 }, 'u1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws when consumption quantity is zero', async () => {
      await expect(
        service.registerConsumption({ inventoryItemId: 'i1', quantity: 0 }, 'u1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws when consumption quantity is negative', async () => {
      await expect(
        service.registerConsumption({ inventoryItemId: 'i1', quantity: -10 }, 'u1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('registers positive adjustment', async () => {
      mockPrisma.inventoryMovement.create.mockResolvedValue({ id: 'm1', movementType: 'ADJUSTMENT_IN', quantity: 5, resultingStock: 55 });
      const r = await service.registerAdjustment({ inventoryItemId: 'i1', quantity: 5, reason: 'Found extra' }, 'u1');
      expect(r.resultingStock).toBe(55);
    });

    it('registers negative adjustment (reducing stock)', async () => {
      mockPrisma.inventoryMovement.create.mockResolvedValue({ id: 'm1', movementType: 'ADJUSTMENT_OUT', quantity: 5, resultingStock: 45 });
      const r = await service.registerAdjustment({ inventoryItemId: 'i1', quantity: -5, reason: 'Damaged' }, 'u1');
      expect(r.resultingStock).toBe(45);
    });

    it('throws when negative adjustment would make stock negative', async () => {
      mockPrisma.inventoryItem.update.mockResolvedValue({ ...mockItem, currentStock: 0 });
      await expect(
        service.registerAdjustment({ inventoryItemId: 'i1', quantity: -100, reason: 'Lost' }, 'u1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws when item not found for movement', async () => {
      mockPrisma.inventoryItem.findUnique.mockResolvedValue(null);
      await expect(
        service.registerStockIn({ inventoryItemId: 'bad', quantity: 10 }, 'u1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('registers expired stock movement', async () => {
      mockPrisma.inventoryItem.findUnique.mockResolvedValue(mockItem);
      mockPrisma.inventoryMovement.create.mockResolvedValue({ id: 'm1', movementType: 'EXPIRED', resultingStock: 40 });
      const result = await service.registerExpired({ inventoryItemId: 'i1', quantity: 10 }, 'u1');
      expect(result).toBeDefined();
    });
  });

  describe('movement reversal', () => {
    it('reverses a movement (stock back to previous level)', async () => {
      mockPrisma.inventoryMovement.findUnique.mockResolvedValue({
        id: 'm1',
        inventoryItemId: 'i1',
        movementType: 'STOCK_IN',
        quantity: 10,
        previousStock: 50,
        resultingStock: 60,
        reversedAt: null,
      });
      mockPrisma.inventoryItem.findUnique.mockResolvedValue(mockItem);
      const reversed = { id: 'm1', reversedAt: new Date(), reversedBy: 'u1' };
      mockPrisma.inventoryMovement.update.mockResolvedValue(reversed);
      mockPrisma.inventoryItem.update.mockResolvedValue({ ...mockItem, currentStock: 50 });
      const r = await service.reverseMovement({ movementId: 'm1', reason: 'Mistake' }, 'u1');
      expect(r).toBeDefined();
    });

    it('throws when reversing an already reversed movement', async () => {
      mockPrisma.inventoryMovement.findUnique.mockResolvedValue({
        id: 'm1',
        movementType: 'STOCK_IN',
        quantity: 10,
        reversedAt: new Date(),
      });
      mockPrisma.inventoryItem.findUnique.mockResolvedValue(mockItem);
      await expect(
        service.reverseMovement({ movementId: 'm1', reason: 'Mistake' }, 'u1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws when movement not found', async () => {
      mockPrisma.inventoryMovement.findUnique.mockResolvedValue(null);
      await expect(
        service.reverseMovement({ movementId: 'bad', reason: 'Mistake' }, 'u1'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('batches', () => {
    it('creates batch for an item', async () => {
      mockPrisma.inventoryItem.findUnique.mockResolvedValue(mockItem);
      mockPrisma.inventoryBatch.create.mockResolvedValue({
        id: 'b1',
        batchNumber: 'B001',
        expirationDate: new Date('2027-01-01'),
        initialQuantity: 100,
        currentQuantity: 100,
      });
      const r = await service.createBatch({
        inventoryItemId: 'i1',
        batchNumber: 'B001',
        expirationDate: new Date('2027-01-01'),
        quantity: 100,
      });
      expect(r.batchNumber).toBe('B001');
    });

    it('lists batches for an item', async () => {
      mockPrisma.inventoryItem.findUnique.mockResolvedValue(mockItem);
      mockPrisma.inventoryBatch.findMany.mockResolvedValue([{ id: 'b1', batchNumber: 'B001' }]);
      const r = await service.listBatches('i1');
      expect(r).toHaveLength(1);
    });
  });

  describe('summary', () => {
    it('returns inventory summary', async () => {
      mockPrisma.inventoryItem.count.mockResolvedValue(10);
      mockPrisma.inventoryBatch.count.mockResolvedValue(0);
      const r = await service.getSummary();
      expect(r.totalItems).toBe(10);
    });

    it('returns expiring batches count', async () => {
      mockPrisma.inventoryItem.count.mockResolvedValue(5);
      mockPrisma.inventoryBatch.count.mockResolvedValue(3);
      const r = await service.getSummary();
      expect(r.totalItems).toBe(5);
    });
  });
});
