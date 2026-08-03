import { Test, TestingModule } from '@nestjs/testing';
import { TreatmentCatalogResolver } from './treatment-catalog.resolver';
import { TreatmentCatalogService } from './treatment-catalog.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  CreateTreatmentInput,
  UpdateTreatmentInput,
} from './dto/treatment.input';
import { TreatmentPayload } from './dto/treatment.payload';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const mockTreatment: TreatmentPayload = {
  id: '1',
  name: 'Prophylaxis Cleaning',
  description: 'Routine cleaning',
  price: 120,
  estimatedDuration: 45,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  usageCount: 0,
  confirmedRevenue: 0,
};

const mockService = {
  findAll: jest.fn(),
  findOptions: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  deactivate: jest.fn(),
  reactivate: jest.fn(),
};

const CURRENT_USER = {
  sub: 'user-1',
  email: 'admin@example.test',
  clinicId: 'clinic-1',
  roles: ['ADMIN'],
  permissions: [],
};

describe('TreatmentCatalogResolver', () => {
  let resolver: TreatmentCatalogResolver;
  let service: typeof mockService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TreatmentCatalogResolver,
        { provide: TreatmentCatalogService, useValue: mockService },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: jest.fn().mockReturnValue(true) })
      .compile();

    resolver = module.get<TreatmentCatalogResolver>(TreatmentCatalogResolver);
    service = module.get(TreatmentCatalogService);
  });

  describe('treatments', () => {
    it('returns all treatments', async () => {
      service.findAll.mockResolvedValue([mockTreatment]);
      const result = await resolver.treatments(CURRENT_USER);
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('Prophylaxis Cleaning');
    });

    it('passes search term to service', async () => {
      service.findAll.mockResolvedValue([mockTreatment]);
      await resolver.treatments(CURRENT_USER, 'cleaning');
      expect(service.findAll).toHaveBeenCalledWith('clinic-1', 'cleaning');
    });

    it('returns empty array when no treatments', async () => {
      service.findAll.mockResolvedValue([]);
      const result = await resolver.treatments(CURRENT_USER);
      expect(result).toHaveLength(0);
    });
  });

  describe('treatmentById', () => {
    it('returns a single treatment', async () => {
      service.findOne.mockResolvedValue(mockTreatment);
      const result = await resolver.treatmentById('1', CURRENT_USER);
      expect(result.name).toBe('Prophylaxis Cleaning');
    });

    it('propagates not found', async () => {
      service.findOne.mockRejectedValue(new Error('Treatment not found'));
      await expect(resolver.treatmentById('bad-id', CURRENT_USER)).rejects.toThrow(
        'Treatment not found',
      );
    });
  });

  describe('createTreatment', () => {
    it('creates a treatment', async () => {
      const input: CreateTreatmentInput = {
        name: 'Whitening',
        description: 'Teeth whitening',
        price: 200,
        estimatedDuration: 60,
      };
      service.create.mockResolvedValue({
        ...mockTreatment,
        name: 'Whitening',
        price: 200,
      });
      const result = await resolver.createTreatment(input, CURRENT_USER);
      expect(result.name).toBe('Whitening');
      expect(result.price).toBe(200);
    });

    it('propagates duplicate error', async () => {
      service.create.mockRejectedValue(
        new Error('A treatment with this name already exists'),
      );
      await expect(
        resolver.createTreatment({
          name: 'Cleaning',
          description: 'desc',
          price: 100,
          estimatedDuration: 30,
        }, CURRENT_USER),
      ).rejects.toThrow('A treatment with this name already exists');
    });
  });

  describe('updateTreatment', () => {
    it('updates a treatment', async () => {
      const input: UpdateTreatmentInput = { name: 'Updated', price: 150 };
      service.update.mockResolvedValue({
        ...mockTreatment,
        name: 'Updated',
        price: 150,
      });
      const result = await resolver.updateTreatment('1', input, CURRENT_USER);
      expect(result.name).toBe('Updated');
      expect(result.price).toBe(150);
    });

    it('propagates not found on update', async () => {
      service.update.mockRejectedValue(new Error('Treatment not found'));
      await expect(
        resolver.updateTreatment('bad-id', { name: 'X' }, CURRENT_USER),
      ).rejects.toThrow('Treatment not found');
    });
  });

  describe('deactivateTreatment', () => {
    it('deactivates a treatment', async () => {
      service.deactivate.mockResolvedValue({
        ...mockTreatment,
        isActive: false,
      });
      const result = await resolver.deactivateTreatment('1', CURRENT_USER);
      expect(result.isActive).toBe(false);
    });

    it('propagates not found on deactivate', async () => {
      service.deactivate.mockRejectedValue(new Error('Treatment not found'));
      await expect(resolver.deactivateTreatment('bad-id', CURRENT_USER)).rejects.toThrow(
        'Treatment not found',
      );
    });
  });

  describe('reactivateTreatment', () => {
    it('reactivates a treatment', async () => {
      service.reactivate.mockResolvedValue({
        ...mockTreatment,
        isActive: true,
      });
      const result = await resolver.reactivateTreatment('1', CURRENT_USER);
      expect(result.isActive).toBe(true);
    });

    it('propagates not found on reactivate', async () => {
      service.reactivate.mockRejectedValue(new Error('Treatment not found'));
      await expect(resolver.reactivateTreatment('bad-id', CURRENT_USER)).rejects.toThrow(
        'Treatment not found',
      );
    });
  });
});
