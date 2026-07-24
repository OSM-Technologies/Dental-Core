import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { TreatmentPlansService } from './treatment-plans.service';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const mockPrisma: any = {
  treatmentPlan: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    count: jest.fn(),
    update: jest.fn(),
  },
  treatmentPlanItem: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  treatmentPlanSession: {
    findFirst: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    createMany: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
  },
  patient: { findUnique: jest.fn() },
  clinicalRecord: { findUnique: jest.fn() },
  treatment: { findUnique: jest.fn() },
  auditLog: { create: jest.fn() },
};

describe('TreatmentPlansService', () => {
  let service: TreatmentPlansService;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockPrisma.auditLog.create.mockResolvedValue({});
    mockPrisma.treatmentPlan.count.mockResolvedValue(0);
    const mod: TestingModule = await Test.createTestingModule({
      providers: [
        TreatmentPlansService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = mod.get(TreatmentPlansService);
  });

  describe('findByPatient', () => {
    it('returns paginated plans', async () => {
      mockPrisma.treatmentPlan.findMany.mockResolvedValue([]);
      const r = await service.findByPatient('p1');
      expect(r.items).toEqual([]);
      expect(r.total).toBe(0);
    });
  });

  describe('findById', () => {
    it('returns a plan', async () => {
      const plan = {
        id: 'tp1',
        patientId: 'p1',
        title: 'Plan',
        status: 'DRAFT',
        archivedAt: null,
        items: [],
        sessions: [],
        createdById: 'u1',
        updatedById: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        discountAmount: 0,
        clinicalRecordId: null,
        description: null,
        subtotal: 0,
        totalAmount: 0,
        progressPercentage: 0,
      };
      mockPrisma.treatmentPlan.findUnique.mockResolvedValue(plan);
      const r = await service.findById('tp1');
      expect(r.id).toBe('tp1');
    });

    it('throws if archived', async () => {
      mockPrisma.treatmentPlan.findUnique.mockResolvedValue({
        id: 'tp1',
        archivedAt: new Date(),
      });
      await expect(service.findById('tp1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('creates a plan', async () => {
      mockPrisma.patient.findUnique.mockResolvedValue({
        id: 'p1',
        isActive: true,
        deletedAt: null,
      });
      const plan = {
        id: 'tp1',
        patientId: 'p1',
        title: 'Plan',
        status: 'DRAFT',
        archivedAt: null,
        items: [],
        sessions: [],
        createdById: 'u1',
        updatedById: 'u1',
        createdAt: new Date(),
        updatedAt: new Date(),
        discountAmount: 0,
        clinicalRecordId: null,
        description: null,
        subtotal: 0,
        totalAmount: 0,
        progressPercentage: 0,
      };
      mockPrisma.treatmentPlan.create.mockResolvedValue(plan);
      const r = await service.create({ patientId: 'p1', title: 'Plan' }, 'u1');
      expect(r.title).toBe('Plan');
    });

    it('throws for inactive patient', async () => {
      mockPrisma.patient.findUnique.mockResolvedValue({
        id: 'p1',
        isActive: false,
        deletedAt: null,
      });
      await expect(
        service.create({ patientId: 'p1', title: 'Plan' }, 'u1'),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
