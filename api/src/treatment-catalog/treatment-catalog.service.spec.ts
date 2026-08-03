import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException } from '@nestjs/common';
import { TreatmentCatalogService } from './treatment-catalog.service';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const mockPrisma = {
  treatment: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  appointment: {
    groupBy: jest.fn(),
  },
};

const cleaning = {
  id: '1',
  clinicId: 'clinic-1',
  name: 'Prophylaxis Cleaning',
  description: 'Routine dental cleaning',
  price: 120,
  estimatedDuration: 45,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const CLINIC_ID = 'clinic-1';

describe('TreatmentCatalogService', () => {
  let service: TreatmentCatalogService;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockPrisma.appointment.groupBy.mockResolvedValue([]);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TreatmentCatalogService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get(TreatmentCatalogService);
  });

  describe('findAll', () => {
    it('returns all treatments', async () => {
      mockPrisma.treatment.findMany.mockResolvedValue([cleaning]);
      const result = await service.findAll(CLINIC_ID);
      expect(result).toHaveLength(1);
      expect(result[0].price).toBe(120);
    });

    it('includes usage counts and confirmed revenue', async () => {
      mockPrisma.treatment.findMany.mockResolvedValue([cleaning]);
      mockPrisma.appointment.groupBy.mockImplementation((args: any) => {
        if (args.where.status === 'COMPLETED')
          return Promise.resolve([
            { treatmentId: '1', _count: { _all: 3 } },
          ]);
        return Promise.resolve([
          { treatmentId: '1', _count: { _all: 5 } },
        ]);
      });

      const result = await service.findAll(CLINIC_ID);
      expect(result[0].usageCount).toBe(5);
      expect(result[0].confirmedRevenue).toBe(360);
    });

    it('returns zero usage when no appointments exist', async () => {
      mockPrisma.treatment.findMany.mockResolvedValue([cleaning]);
      const result = await service.findAll(CLINIC_ID);
      expect(result[0].usageCount).toBe(0);
      expect(result[0].confirmedRevenue).toBe(0);
    });
  });

  describe('findOptions', () => {
    it('returns only active treatments from the current clinic', async () => {
      mockPrisma.treatment.findMany.mockResolvedValue([cleaning]);

      const result = await service.findOptions('clinic-1', 'clean');

      expect(result).toEqual([
        {
          id: '1',
          name: 'Prophylaxis Cleaning',
          price: 120,
          estimatedDuration: 45,
        },
      ]);
      expect(mockPrisma.treatment.findMany).toHaveBeenCalledWith({
        where: {
          clinicId: 'clinic-1',
          isActive: true,
          OR: [
            { name: { contains: 'clean', mode: 'insensitive' } },
            { description: { contains: 'clean', mode: 'insensitive' } },
          ],
        },
        take: 50,
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true,
          price: true,
          estimatedDuration: true,
        },
      });
    });
  });

  describe('findOne', () => {
    it('returns a treatment', async () => {
      mockPrisma.treatment.findFirst.mockResolvedValue(cleaning);
      const result = await service.findOne('1', CLINIC_ID);
      expect(result.name).toBe('Prophylaxis Cleaning');
    });

    it('throws if not found', async () => {
      mockPrisma.treatment.findFirst.mockResolvedValue(null);
      await expect(service.findOne('x', CLINIC_ID)).rejects.toThrow(
        'Treatment not found',
      );
    });
  });

  describe('create', () => {
    it('creates a treatment', async () => {
      mockPrisma.treatment.findFirst.mockResolvedValue(null);
      mockPrisma.treatment.create.mockResolvedValue(cleaning);
      const result = await service.create(
        {
          name: 'Cleaning',
          description: 'Desc',
          price: 100,
          estimatedDuration: 30,
        },
        CLINIC_ID,
      );
      expect(result.name).toBe('Prophylaxis Cleaning');
    });

    it('trims and normalizes whitespace in the name', async () => {
      mockPrisma.treatment.findFirst.mockResolvedValue(null);
      mockPrisma.treatment.create.mockImplementation((args: any) =>
        Promise.resolve({ ...cleaning, name: args.data.name }),
      );
      await service.create(
        {
          name: '  Cleaning   Visit  ',
          description: 'Desc',
          price: 100,
          estimatedDuration: 30,
        },
        CLINIC_ID,
      );
      expect(mockPrisma.treatment.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ name: 'Cleaning Visit' }),
        }),
      );
    });

    it('throws on duplicate name', async () => {
      mockPrisma.treatment.findFirst.mockResolvedValue(cleaning);
      await expect(
        service.create(
          {
            name: 'Cleaning',
            description: 'Desc',
            price: 100,
            estimatedDuration: 30,
          },
          CLINIC_ID,
        ),
      ).rejects.toThrow(ConflictException);
    });

    it('rejects duplicate names case-insensitively', async () => {
      mockPrisma.treatment.findFirst.mockResolvedValue(cleaning);
      await expect(
        service.create(
          {
            name: 'cleaning',
            description: 'Desc',
            price: 100,
            estimatedDuration: 30,
          },
          CLINIC_ID,
        ),
      ).rejects.toThrow(ConflictException);
      expect(mockPrisma.treatment.findFirst).toHaveBeenCalledWith({
        where: {
          clinicId: CLINIC_ID,
          name: { equals: 'cleaning', mode: 'insensitive' },
        },
      });
    });
  });

  describe('update', () => {
    it('updates a treatment', async () => {
      mockPrisma.treatment.findFirst.mockResolvedValueOnce(cleaning);
      mockPrisma.treatment.findFirst.mockResolvedValueOnce(null);
      const updated = { ...cleaning, name: 'Updated', price: 150 };
      mockPrisma.treatment.update.mockResolvedValue(updated);
      const result = await service.update(
        '1',
        { name: 'Updated', price: 150 },
        CLINIC_ID,
      );
      expect(result.name).toBe('Updated');
      expect(result.price).toBe(150);
    });

    it('throws if treatment to update not found', async () => {
      mockPrisma.treatment.findFirst.mockResolvedValue(null);
      await expect(
        service.update('x', { name: 'X' }, CLINIC_ID),
      ).rejects.toThrow(
        'Treatment not found',
      );
    });
  });

  describe('deactivate', () => {
    it('sets isActive to false', async () => {
      mockPrisma.treatment.findFirst.mockResolvedValue(cleaning);
      const deactivated = { ...cleaning, isActive: false };
      mockPrisma.treatment.update.mockResolvedValue(deactivated);
      const result = await service.deactivate('1', CLINIC_ID);
      expect(result.isActive).toBe(false);
    });

    it('throws if treatment to deactivate not found', async () => {
      mockPrisma.treatment.findFirst.mockResolvedValue(null);
      await expect(service.deactivate('x', CLINIC_ID)).rejects.toThrow(
        'Treatment not found',
      );
    });
  });

  describe('reactivate', () => {
    it('sets isActive to true', async () => {
      mockPrisma.treatment.findFirst.mockResolvedValue({
        ...cleaning,
        isActive: false,
      });
      const reactivated = { ...cleaning, isActive: true };
      mockPrisma.treatment.update.mockResolvedValue(reactivated);
      const result = await service.reactivate('1', CLINIC_ID);
      expect(result.isActive).toBe(true);
    });

    it('throws if treatment to reactivate not found', async () => {
      mockPrisma.treatment.findFirst.mockResolvedValue(null);
      await expect(service.reactivate('x', CLINIC_ID)).rejects.toThrow(
        'Treatment not found',
      );
    });
  });

  describe('findAll with search', () => {
    it('returns filtered results when search term provided', async () => {
      mockPrisma.treatment.findMany.mockResolvedValue([cleaning]);
      const result = await service.findAll(CLINIC_ID, 'cleaning');
      expect(result).toHaveLength(1);
    });

    it('returns empty array when no matches', async () => {
      mockPrisma.treatment.findMany.mockResolvedValue([]);
      const result = await service.findAll(CLINIC_ID, 'nonexistent');
      expect(result).toHaveLength(0);
    });
  });

  describe('update edge cases', () => {
    it('throws ConflictException when updating with duplicate name', async () => {
      const duplicate = { ...cleaning, id: '2', name: 'Duplicate' };
      mockPrisma.treatment.findFirst.mockResolvedValueOnce(cleaning);
      mockPrisma.treatment.findFirst.mockResolvedValueOnce(duplicate);

      await expect(
        service.update('1', { name: 'Duplicate' }, CLINIC_ID),
      ).rejects.toThrow(ConflictException);
    });

    it('rejects duplicate names case-insensitively on update', async () => {
      const duplicate = { ...cleaning, id: '2', name: 'Duplicate' };
      mockPrisma.treatment.findFirst.mockResolvedValueOnce(cleaning);
      mockPrisma.treatment.findFirst.mockResolvedValueOnce(duplicate);

      await expect(
        service.update('1', { name: 'duplicate' }, CLINIC_ID),
      ).rejects.toThrow(ConflictException);
      expect(mockPrisma.treatment.findFirst).toHaveBeenCalledWith({
        where: {
          clinicId: CLINIC_ID,
          name: { equals: 'duplicate', mode: 'insensitive' },
          id: { not: '1' },
        },
      });
    });

    it('allows updating with same name (no conflict)', async () => {
      mockPrisma.treatment.findFirst.mockResolvedValueOnce(cleaning);
      mockPrisma.treatment.findFirst.mockResolvedValueOnce(null);
      mockPrisma.treatment.update.mockResolvedValue(cleaning);

      const result = await service.update(
        '1',
        { name: 'Prophylaxis Cleaning' },
        CLINIC_ID,
      );
      expect(result.name).toBe('Prophylaxis Cleaning');
    });
  });
});
