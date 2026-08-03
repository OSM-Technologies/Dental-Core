import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({ PrismaService: jest.fn() }));

const CLINIC_ID = 'clinic-1';

const mockPrisma: any = {
  $transaction: jest.fn((fn: any) => fn(mockPrisma)),
  inventoryCategory: { findUnique: jest.fn(), findFirst: jest.fn(), findMany: jest.fn(), create: jest.fn(), update: jest.fn() },
  inventoryItem: { findUnique: jest.fn(), findMany: jest.fn(), findFirst: jest.fn(), create: jest.fn(), count: jest.fn(), update: jest.fn() },
  inventoryMovement: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    count: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
  },
  inventoryBatch: {
    findMany: jest.fn(),
    create: jest.fn(),
    count: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
  },
  inventoryLocation: { findMany: jest.fn(), create: jest.fn() },
  auditLog: { create: jest.fn().mockResolvedValue({}) },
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
      const r = await service.listCategories(CLINIC_ID);
      expect(r).toHaveLength(1);
    });

    it('creates category', async () => {
      mockPrisma.inventoryCategory.findFirst.mockResolvedValue(null);
      mockPrisma.inventoryCategory.create.mockResolvedValue({ id: 'c1', name: 'Materials' });
      const r = await service.createCategory({ name: 'Materials' }, CLINIC_ID);
      expect(r.id).toBe('c1');
    });

    it('throws on duplicate category name', async () => {
      mockPrisma.inventoryCategory.findFirst.mockResolvedValue({ id: 'c1' });
      await expect(service.createCategory({ name: 'Materials' }, CLINIC_ID)).rejects.toThrow(ConflictException);
    });

    it('throws on update of non-existent category', async () => {
      mockPrisma.inventoryCategory.findFirst.mockResolvedValue(null);
      await expect(service.updateCategory('bad', { name: 'Nope' }, CLINIC_ID)).rejects.toThrow(NotFoundException);
    });

    it('deactivates category', async () => {
      mockPrisma.inventoryCategory.findFirst.mockResolvedValue({ id: 'c1' });
      mockPrisma.inventoryCategory.update.mockResolvedValue({ id: 'c1', isActive: false });
      const r = await service.deactivateCategory('c1', CLINIC_ID);
      expect(r.isActive).toBe(false);
    });
  });

  describe('items', () => {
    it('lists items with pagination', async () => {
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.count.mockResolvedValue(0);
      const r = await service.listItems(CLINIC_ID);
      expect(r.items).toEqual([]);
      expect(r.total).toBe(0);
      expect(mockPrisma.inventoryItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            clinicId: CLINIC_ID,
            isActive: true,
          }),
        }),
      );
      expect(mockPrisma.inventoryItem.count).toHaveBeenCalledWith({
        where: expect.objectContaining({
          clinicId: CLINIC_ID,
          isActive: true,
        }),
      });
    });

    it('creates item', async () => {
      mockPrisma.inventoryItem.findFirst.mockResolvedValue(null);
      mockPrisma.inventoryCategory.findFirst.mockResolvedValue({ id: 'c1', isActive: true });
      mockPrisma.inventoryItem.create.mockResolvedValue({ id: 'i1', name: 'Gloves' });
      const r = await service.createItem({ code: 'G001', name: 'Gloves', categoryId: 'c1' }, 'u1', CLINIC_ID);
      expect(r.name).toBe('Gloves');
    });

    it('throws on duplicate code', async () => {
      mockPrisma.inventoryItem.findFirst.mockResolvedValue({ id: 'i1' });
      await expect(service.createItem({ code: 'G001', name: 'Gloves', categoryId: 'c1' }, 'u1', CLINIC_ID)).rejects.toThrow(ConflictException);
    });

    it('throws on item not found', async () => {
      mockPrisma.inventoryItem.findFirst.mockResolvedValue(null);
      await expect(service.findItemById('bad', CLINIC_ID)).rejects.toThrow(NotFoundException);
    });
  });

  describe('stock movements', () => {
    beforeEach(() => {
      mockPrisma.inventoryItem.findFirst.mockResolvedValue(mockItem);
      mockPrisma.inventoryMovement.create.mockResolvedValue({ id: 'm1', quantity: 10 });
      mockPrisma.inventoryItem.update.mockResolvedValue({ ...mockItem, currentStock: 60 });
    });

    it('registers stock entry and increases stock', async () => {
      mockPrisma.inventoryMovement.create.mockResolvedValue({ id: 'm1', movementType: 'STOCK_IN', quantity: 10, resultingStock: 60 });
      const r = await service.registerStockIn({ inventoryItemId: 'i1', quantity: 10 }, 'u1', CLINIC_ID);
      expect(r.resultingStock).toBe(60);
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId: 'u1',
            clinicId: CLINIC_ID,
            action: 'INVENTORY_MOVEMENT_CREATED',
            resourceType: 'inventoryMovement',
            resourceId: 'm1',
            metadata: expect.objectContaining({ movementType: 'STOCK_IN' }),
          }),
        }),
      );
    });

    it('registers consumption and decreases stock', async () => {
      mockPrisma.inventoryMovement.create.mockResolvedValue({ id: 'm1', movementType: 'CONSUMPTION', quantity: 10, resultingStock: 40 });
      const r = await service.registerConsumption({ inventoryItemId: 'i1', quantity: 10 }, 'u1', CLINIC_ID);
      expect(r.resultingStock).toBe(40);
    });

    it('retries a concurrent write conflict before registering consumption', async () => {
      mockPrisma.$transaction.mockRejectedValueOnce({ code: 'P2034' });
      mockPrisma.inventoryMovement.create.mockResolvedValue({
        id: 'm1',
        movementType: 'CONSUMPTION',
        quantity: 10,
        resultingStock: 40,
      });

      const result = await service.registerConsumption(
        { inventoryItemId: 'i1', quantity: 10 },
        'u1',
        CLINIC_ID,
      );

      expect(result.resultingStock).toBe(40);
      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(2);
      expect(mockPrisma.$transaction).toHaveBeenNthCalledWith(
        1,
        expect.any(Function),
        { isolationLevel: 'Serializable' },
      );
    });

    it('returns a conflict after repeated concurrent write conflicts', async () => {
      mockPrisma.$transaction
        .mockRejectedValueOnce({ code: 'P2034' })
        .mockRejectedValueOnce({ code: 'P2034' })
        .mockRejectedValueOnce({ code: 'P2034' });

      await expect(
        service.registerConsumption(
          { inventoryItemId: 'i1', quantity: 10 },
          'u1',
          CLINIC_ID,
        ),
      ).rejects.toThrow(ConflictException);

      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(3);
      expect(mockPrisma.inventoryMovement.create).not.toHaveBeenCalled();
    });

    it('throws when consumption exceeds stock', async () => {
      mockPrisma.inventoryItem.update.mockResolvedValue({ ...mockItem, currentStock: 0 });
      await expect(
        service.registerConsumption({ inventoryItemId: 'i1', quantity: 100 }, 'u1', CLINIC_ID),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws when consumption quantity is zero', async () => {
      await expect(
        service.registerConsumption({ inventoryItemId: 'i1', quantity: 0 }, 'u1', CLINIC_ID),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws when consumption quantity is negative', async () => {
      await expect(
        service.registerConsumption({ inventoryItemId: 'i1', quantity: -10 }, 'u1', CLINIC_ID),
      ).rejects.toThrow(BadRequestException);
    });

    it('registers positive adjustment', async () => {
      mockPrisma.inventoryMovement.create.mockResolvedValue({ id: 'm1', movementType: 'ADJUSTMENT_IN', quantity: 5, resultingStock: 55 });
      const r = await service.registerAdjustment({ inventoryItemId: 'i1', quantity: 5, reason: 'Found extra' }, 'u1', CLINIC_ID);
      expect(r.resultingStock).toBe(55);
    });

    it('registers negative adjustment (reducing stock)', async () => {
      mockPrisma.inventoryMovement.create.mockResolvedValue({ id: 'm1', movementType: 'ADJUSTMENT_OUT', quantity: 5, resultingStock: 45 });
      const r = await service.registerAdjustment({ inventoryItemId: 'i1', quantity: -5, reason: 'Damaged' }, 'u1', CLINIC_ID);
      expect(r.resultingStock).toBe(45);
    });

    it('throws when negative adjustment would make stock negative', async () => {
      mockPrisma.inventoryItem.update.mockResolvedValue({ ...mockItem, currentStock: 0 });
      await expect(
        service.registerAdjustment({ inventoryItemId: 'i1', quantity: -100, reason: 'Lost' }, 'u1', CLINIC_ID),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws when item not found for movement', async () => {
      mockPrisma.inventoryItem.findFirst.mockResolvedValue(null);
      await expect(
        service.registerStockIn({ inventoryItemId: 'bad', quantity: 10 }, 'u1', CLINIC_ID),
      ).rejects.toThrow(NotFoundException);
    });

    it('registers expired stock movement', async () => {
      mockPrisma.inventoryItem.findFirst.mockResolvedValue(mockItem);
      mockPrisma.inventoryMovement.create.mockResolvedValue({ id: 'm1', movementType: 'EXPIRED', resultingStock: 40 });
      const result = await service.registerExpired({ inventoryItemId: 'i1', quantity: 10 }, 'u1', CLINIC_ID);
      expect(result).toBeDefined();
    });
  });

  describe('movement reversal', () => {
    it('reverses an inbound movement by subtracting its quantity', async () => {
      mockPrisma.inventoryMovement.findFirst.mockResolvedValue({
        id: 'm1',
        inventoryItemId: 'i1',
        movementType: 'STOCK_IN',
        quantity: 10,
        previousStock: 50,
        resultingStock: 60,
        reversedAt: null,
      });
      mockPrisma.inventoryItem.findUnique.mockResolvedValue({
        ...mockItem,
        currentStock: 60,
      });
      mockPrisma.inventoryMovement.updateMany.mockResolvedValue({ count: 1 });
      mockPrisma.inventoryMovement.create.mockResolvedValue({
        id: 'm2',
        movementType: 'ADJUSTMENT_OUT',
        previousStock: 60,
        resultingStock: 50,
      });
      mockPrisma.inventoryMovement.update.mockResolvedValue({
        id: 'm1',
        reversedAt: new Date(),
      });

      await service.reverseMovement(
        { movementId: 'm1', reason: 'Mistake' },
        'u1',
        CLINIC_ID,
      );

      expect(mockPrisma.inventoryItem.update).toHaveBeenCalledWith({
        where: { id: 'i1' },
        data: { currentStock: 50 },
      });
      expect(mockPrisma.inventoryMovement.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          movementType: 'ADJUSTMENT_OUT',
          previousStock: 60,
          resultingStock: 50,
          quantity: 10,
        }),
      });
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId: 'u1',
            clinicId: CLINIC_ID,
            action: 'INVENTORY_MOVEMENT_REVERSED',
            resourceType: 'inventoryMovement',
            resourceId: 'm1',
            metadata: expect.objectContaining({ reason: 'Mistake' }),
          }),
        }),
      );
    });

    it('reverses an outbound movement by returning its quantity', async () => {
      mockPrisma.inventoryMovement.findFirst.mockResolvedValue({
        id: 'm1',
        inventoryItemId: 'i1',
        movementType: 'CONSUMPTION',
        quantity: 10,
        previousStock: 50,
        resultingStock: 40,
        reversedAt: null,
      });
      mockPrisma.inventoryItem.findUnique.mockResolvedValue({
        ...mockItem,
        currentStock: 40,
      });
      mockPrisma.inventoryMovement.updateMany.mockResolvedValue({ count: 1 });

      await service.reverseMovement(
        { movementId: 'm1', reason: 'Mistake' },
        'u1',
        CLINIC_ID,
      );

      expect(mockPrisma.inventoryItem.update).toHaveBeenCalledWith({
        where: { id: 'i1' },
        data: { currentStock: 50 },
      });
      expect(mockPrisma.inventoryMovement.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          movementType: 'RETURN',
          previousStock: 40,
          resultingStock: 50,
          quantity: 10,
        }),
      });
    });

    it('restores the batch quantity when reversing an outbound movement', async () => {
      mockPrisma.inventoryMovement.findFirst.mockResolvedValue({
        id: 'm1',
        inventoryItemId: 'i1',
        batchId: 'b1',
        movementType: 'CONSUMPTION',
        quantity: 10,
        previousStock: 50,
        resultingStock: 40,
        reversedAt: null,
      });
      mockPrisma.inventoryItem.findUnique.mockResolvedValue({
        ...mockItem,
        currentStock: 40,
      });
      mockPrisma.inventoryMovement.updateMany.mockResolvedValue({ count: 1 });

      await service.reverseMovement(
        { movementId: 'm1', reason: 'Mistake' },
        'u1',
        CLINIC_ID,
      );

      expect(mockPrisma.inventoryBatch.update).toHaveBeenCalledWith({
        where: { id: 'b1' },
        data: { currentQuantity: { increment: 10 } },
      });
    });

    it('rejects an inbound reversal that would make stock negative', async () => {
      mockPrisma.inventoryMovement.findFirst.mockResolvedValue({
        id: 'm1',
        inventoryItemId: 'i1',
        movementType: 'STOCK_IN',
        quantity: 10,
        reversedAt: null,
      });
      mockPrisma.inventoryItem.findUnique.mockResolvedValue({
        ...mockItem,
        currentStock: 5,
      });
      mockPrisma.inventoryMovement.updateMany.mockResolvedValue({ count: 1 });

      await expect(
        service.reverseMovement(
          { movementId: 'm1', reason: 'Mistake' },
          'u1',
          CLINIC_ID,
        ),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.inventoryItem.update).not.toHaveBeenCalled();
      expect(mockPrisma.inventoryMovement.create).not.toHaveBeenCalled();
    });

    it('rejects a reversal when another transaction already claimed it', async () => {
      mockPrisma.inventoryMovement.findFirst.mockResolvedValue({
        id: 'm1',
        inventoryItemId: 'i1',
        movementType: 'CONSUMPTION',
        quantity: 10,
        reversedAt: null,
      });
      mockPrisma.inventoryItem.findUnique.mockResolvedValue({
        ...mockItem,
        currentStock: 40,
      });
      mockPrisma.inventoryMovement.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.reverseMovement(
          { movementId: 'm1', reason: 'Duplicate' },
          'u1',
          CLINIC_ID,
        ),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.inventoryItem.update).not.toHaveBeenCalled();
      expect(mockPrisma.inventoryMovement.create).not.toHaveBeenCalled();
    });

    it('throws when reversing an already reversed movement', async () => {
      mockPrisma.inventoryMovement.findFirst.mockResolvedValue({
        id: 'm1',
        movementType: 'STOCK_IN',
        quantity: 10,
        reversedAt: new Date(),
      });
      mockPrisma.inventoryItem.findUnique.mockResolvedValue(mockItem);
      await expect(
        service.reverseMovement({ movementId: 'm1', reason: 'Mistake' }, 'u1', CLINIC_ID),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws when movement not found', async () => {
      mockPrisma.inventoryMovement.findFirst.mockResolvedValue(null);
      await expect(
        service.reverseMovement({ movementId: 'bad', reason: 'Mistake' }, 'u1', CLINIC_ID),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('batches', () => {
    it('creates batch for an item', async () => {
      mockPrisma.inventoryItem.findFirst.mockResolvedValue(mockItem);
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
      }, CLINIC_ID);
      expect(r.batchNumber).toBe('B001');
    });

    it('lists batches for an item', async () => {
      mockPrisma.inventoryItem.findUnique.mockResolvedValue(mockItem);
      mockPrisma.inventoryBatch.findMany.mockResolvedValue([{ id: 'b1', batchNumber: 'B001' }]);
      const r = await service.listBatches('i1', CLINIC_ID);
      expect(r).toHaveLength(1);
    });
  });

  describe('summary', () => {
    it('returns inventory summary', async () => {
      mockPrisma.inventoryItem.count.mockResolvedValue(10);
      mockPrisma.inventoryBatch.count.mockResolvedValue(0);
      const r = await service.getSummary(CLINIC_ID);
      expect(r.totalItems).toBe(10);
    });

    it('returns expiring batches count', async () => {
      mockPrisma.inventoryItem.count.mockResolvedValue(5);
      mockPrisma.inventoryBatch.count.mockResolvedValue(3);
      const r = await service.getSummary(CLINIC_ID);
      expect(r.totalItems).toBe(5);
    });
  });
});
