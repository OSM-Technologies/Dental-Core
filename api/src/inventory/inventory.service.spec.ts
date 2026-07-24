import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({ PrismaService: jest.fn() }));

const mockPrisma: any = {
  inventoryCategory: { findUnique: jest.fn(), findMany: jest.fn(), create: jest.fn(), update: jest.fn() },
  inventoryItem: { findUnique: jest.fn(), findMany: jest.fn(), findFirst: jest.fn(), create: jest.fn(), count: jest.fn(), update: jest.fn() },
  inventoryMovement: { findUnique: jest.fn(), findMany: jest.fn(), create: jest.fn(), count: jest.fn(), update: jest.fn() },
  inventoryBatch: { findMany: jest.fn(), create: jest.fn(), count: jest.fn() },
  inventoryLocation: { findMany: jest.fn(), create: jest.fn() },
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

  describe('summary', () => {
    it('returns inventory summary', async () => {
      mockPrisma.inventoryItem.count.mockResolvedValue(10);
      mockPrisma.inventoryBatch.count.mockResolvedValue(0);
      const r = await service.getSummary();
      expect(r.totalItems).toBe(10);
    });
  });
});
