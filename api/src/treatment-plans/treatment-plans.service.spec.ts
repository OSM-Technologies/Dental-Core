import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { TreatmentPlansService } from './treatment-plans.service';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const CLINIC_ID = 'clinic-1';

const mockPrisma: any = {
  treatmentPlan: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    count: jest.fn(),
    update: jest.fn(),
  },
  treatmentPlanItem: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    aggregate: jest.fn(),
  },
  treatmentPlanSession: {
    findFirst: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    createMany: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
  },
  treatmentPlanPayment: {
    findMany: jest.fn(),
    create: jest.fn(),
  },
  patient: { findUnique: jest.fn(), findFirst: jest.fn() },
  clinicalRecord: { findUnique: jest.fn() },
  treatment: { findUnique: jest.fn(), findFirst: jest.fn() },
  auditLog: { create: jest.fn() },
  $transaction: jest.fn(),
};

describe('TreatmentPlansService', () => {
  let service: TreatmentPlansService;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockPrisma.auditLog.create.mockResolvedValue({});
    mockPrisma.treatmentPlan.count.mockResolvedValue(0);
    mockPrisma.$transaction.mockImplementation(
      async (callback: (client: typeof mockPrisma) => Promise<unknown>) =>
        callback(mockPrisma),
    );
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
      const r = await service.findByPatient(CLINIC_ID, 'p1');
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
      mockPrisma.treatmentPlan.findFirst.mockResolvedValue(plan);
      const r = await service.findById('tp1', CLINIC_ID);
      expect(r.id).toBe('tp1');
    });

    it('returns only active items and calculates totals from the same set', async () => {
      const now = new Date();
      const item = {
        id: 'item-active',
        treatmentPlanId: 'tp1',
        treatmentId: 'treatment-1',
        treatmentSnapshot: { name: 'Limpieza' },
        quantity: 1,
        unitPrice: 120,
        subtotal: 120,
        estimatedDurationMinutes: 30,
        plannedSessions: 1,
        completedSessions: 0,
        displayOrder: 0,
        createdById: 'u1',
        archivedAt: null,
        createdAt: now,
      };
      mockPrisma.treatmentPlan.findFirst.mockResolvedValue({
        id: 'tp1',
        patientId: 'p1',
        title: 'Plan',
        status: 'DRAFT',
        archivedAt: null,
        items: [
          item,
          {
            ...item,
            id: 'item-archived',
            subtotal: 999,
            archivedAt: now,
          },
        ],
        sessions: [],
        payments: [],
        createdById: 'u1',
        updatedById: null,
        createdAt: now,
        updatedAt: now,
        discountAmount: 0,
        clinicalRecordId: null,
        description: null,
      });

      const result = await service.findById('tp1', CLINIC_ID);

      expect(result.items.map(({ id }) => id)).toEqual(['item-active']);
      expect(result.estimatedTotal).toBe(120);
      expect(result.finalTotal).toBe(120);
    });

    it('throws if archived', async () => {
      mockPrisma.treatmentPlan.findFirst.mockResolvedValue({
        id: 'tp1',
        archivedAt: new Date(),
      });
      await expect(service.findById('tp1', CLINIC_ID)).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('creates a plan', async () => {
      mockPrisma.patient.findFirst.mockResolvedValue({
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
      const r = await service.create({ patientId: 'p1', title: 'Plan' }, 'u1', CLINIC_ID);
      expect(r.title).toBe('Plan');
    });

    it('throws for inactive patient', async () => {
      mockPrisma.patient.findFirst.mockResolvedValue({
        id: 'p1',
        isActive: false,
        deletedAt: null,
      });
      await expect(
        service.create({ patientId: 'p1', title: 'Plan' }, 'u1', CLINIC_ID),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('status transitions', () => {
    const makePlan = (overrides: Record<string, unknown> = {}) => ({
      id: 'tp1',
      patientId: 'p1',
      title: 'Plan',
      status: 'DRAFT',
      archivedAt: null,
      discountAmount: 0,
      items: [],
      sessions: [],
      createdById: 'u1',
      updatedById: 'u1',
      createdAt: new Date(),
      updatedAt: new Date(),
      clinicalRecordId: null,
      description: null,
      subtotal: 0,
      totalAmount: 0,
      progressPercentage: 0,
      ...overrides,
    });

    describe('valid transitions', () => {
      it('PROPOSED → APPROVED', async () => {
        const plan = makePlan({
          status: 'PROPOSED',
          items: [{ id: 'i1', archivedAt: null, plannedSessions: 1, completedSessions: 0 }],
        });
        mockPrisma.treatmentPlan.findFirst.mockResolvedValue(plan);
        mockPrisma.treatmentPlan.update.mockResolvedValue({
          ...plan,
          status: 'APPROVED',
          approvedAt: new Date(),
          approvedById: 'u1',
        });

        const r = await service.approve('tp1', 'u1', CLINIC_ID);

        expect(mockPrisma.treatmentPlan.update).toHaveBeenCalledWith(
          expect.objectContaining({
            data: expect.objectContaining({ status: 'APPROVED' }),
          }),
        );
        expect(r.status).toBe('APPROVED');
      });

      it('APPROVED → IN_PROGRESS', async () => {
        const plan = makePlan({ status: 'APPROVED' });
        mockPrisma.treatmentPlan.findFirst.mockResolvedValue(plan);
        mockPrisma.treatmentPlan.update.mockResolvedValue({
          ...plan,
          status: 'IN_PROGRESS',
          startedAt: new Date(),
        });

        const r = await service.start('tp1', 'u1', CLINIC_ID);

        expect(mockPrisma.treatmentPlan.update).toHaveBeenCalledWith(
          expect.objectContaining({
            data: expect.objectContaining({ status: 'IN_PROGRESS' }),
          }),
        );
        expect(r.status).toBe('IN_PROGRESS');
      });

      it('IN_PROGRESS → COMPLETED', async () => {
        const plan = makePlan({
          status: 'IN_PROGRESS',
          items: [
            {
              id: 'i1',
              archivedAt: null,
              plannedSessions: 2,
              completedSessions: 2,
              quantity: 1,
              unitPrice: 100,
              subtotal: 100,
              estimatedDurationMinutes: 30,
              displayOrder: 1,
              treatmentId: 't1',
              treatmentPlanId: 'tp1',
              treatmentSnapshot: { name: 'Treatment', price: 100 },
              createdById: 'u1',
              createdAt: new Date(),
            },
          ],
          sessions: [],
        });
        mockPrisma.treatmentPlan.findFirst.mockResolvedValue(plan);
        mockPrisma.treatmentPlan.update.mockResolvedValue({
          ...plan,
          status: 'COMPLETED',
          completedAt: new Date(),
        });

        const r = await service.complete('tp1', 'u1', CLINIC_ID);

        expect(mockPrisma.treatmentPlan.update).toHaveBeenCalledWith(
          expect.objectContaining({
            data: expect.objectContaining({ status: 'COMPLETED' }),
          }),
        );
        expect(r.status).toBe('COMPLETED');
      });
    });

    describe('invalid transitions', () => {
      it('PROPOSED → COMPLETED throws', async () => {
        mockPrisma.treatmentPlan.findFirst.mockResolvedValue(
          makePlan({ status: 'PROPOSED', items: [], sessions: [] }),
        );

        await expect(service.complete('tp1', 'u1', CLINIC_ID)).rejects.toThrow(
          BadRequestException,
        );
      });

      it('CANCELLED → APPROVED throws', async () => {
        mockPrisma.treatmentPlan.findFirst.mockResolvedValue(
          makePlan({ status: 'CANCELLED' }),
        );

        await expect(service.approve('tp1', 'u1', CLINIC_ID)).rejects.toThrow(
          BadRequestException,
        );
      });

      it('COMPLETED → CANCELLED throws', async () => {
        mockPrisma.treatmentPlan.findFirst.mockResolvedValue(
          makePlan({ status: 'COMPLETED' }),
        );

        await expect(
          service.cancel('tp1', { reason: 'no longer needed' }, 'u1', CLINIC_ID),
        ).rejects.toThrow(BadRequestException);
      });
    });
  });

  describe('items management', () => {
    const makePlan = (overrides: Record<string, unknown> = {}) => ({
      id: 'tp1',
      patientId: 'p1',
      title: 'Plan',
      status: 'DRAFT',
      archivedAt: null,
      discountAmount: 0,
      items: [],
      sessions: [],
      createdById: 'u1',
      updatedById: 'u1',
      createdAt: new Date(),
      updatedAt: new Date(),
      clinicalRecordId: null,
      description: null,
      subtotal: 0,
      totalAmount: 0,
      progressPercentage: 0,
      ...overrides,
    });

    it('adds item to plan', async () => {
      mockPrisma.treatmentPlan.findFirst.mockResolvedValue(
        makePlan({ status: 'DRAFT' }),
      );
      mockPrisma.treatment.findFirst.mockResolvedValue({
        id: 't1',
        name: 'Cleaning',
        description: 'Teeth cleaning',
        price: 120,
        estimatedDuration: 30,
        isActive: true,
      });
      mockPrisma.treatmentPlanItem.aggregate.mockResolvedValue({
        _max: { displayOrder: 0 },
      });
      mockPrisma.treatmentPlanItem.create.mockResolvedValue({
        id: 'i1',
        treatmentPlanId: 'tp1',
      });

      await service.addItem(
        { treatmentPlanId: 'tp1', treatmentId: 't1' },
        'u1',
        CLINIC_ID,
      );

      expect(mockPrisma.treatmentPlanItem.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            treatmentPlanId: 'tp1',
            treatmentId: 't1',
          }),
        }),
      );
    });

    it('rejects a manual price override without financial permission', async () => {
      mockPrisma.treatmentPlan.findFirst.mockResolvedValue(
        makePlan({ status: 'PROPOSED' }),
      );
      mockPrisma.treatment.findFirst.mockResolvedValue({
        id: 't1',
        clinicId: CLINIC_ID,
        name: 'Cleaning',
        description: 'Teeth cleaning',
        price: 120,
        estimatedDuration: 30,
        isActive: true,
      });

      await expect(
        service.addItem(
          {
            treatmentPlanId: 'tp1',
            treatmentId: 't1',
            unitPrice: 100,
          },
          'u1',
          CLINIC_ID,
          false,
        ),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.treatmentPlanItem.create).not.toHaveBeenCalled();
    });

    it('rejects editing an item price without financial permission', async () => {
      mockPrisma.treatmentPlanItem.findFirst.mockResolvedValue({
        id: 'i1',
        treatmentPlanId: 'tp1',
        unitPrice: 120,
        quantity: 1,
        treatmentPlan: makePlan({ status: 'PROPOSED' }),
      });

      await expect(
        service.updateItem(
          'i1',
          { unitPrice: 100 },
          'u1',
          CLINIC_ID,
          false,
        ),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.treatmentPlanItem.update).not.toHaveBeenCalled();
    });

    it('removes item (archive)', async () => {
      const item = {
        id: 'i1',
        treatmentPlanId: 'tp1',
        archivedAt: null,
        treatmentPlan: makePlan({ status: 'DRAFT' }),
      };
      mockPrisma.treatmentPlanItem.findFirst.mockResolvedValue(item);
      mockPrisma.treatmentPlanItem.update.mockResolvedValue({
        ...item,
        archivedAt: new Date(),
      });

      await service.archiveItem('i1', 'u1', CLINIC_ID);

      expect(mockPrisma.treatmentPlanItem.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'i1' },
          data: expect.objectContaining({ archivedAt: expect.any(Date) }),
        }),
      );
    });
  });

  describe('payments', () => {
    const payablePlan = (overrides: Record<string, unknown> = {}) => ({
      id: 'tp1',
      clinicId: CLINIC_ID,
      patientId: 'p1',
      status: 'APPROVED',
      archivedAt: null,
      discountAmount: 20,
      items: [
        { subtotal: 120, archivedAt: null, plannedSessions: 1, completedSessions: 0 },
      ],
      payments: [{ amount: 25 }],
      ...overrides,
    });

    it('lists payments only for a plan in the current clinic', async () => {
      mockPrisma.treatmentPlan.findFirst.mockResolvedValue(payablePlan());
      mockPrisma.treatmentPlanPayment.findMany.mockResolvedValue([
        {
          id: 'payment-1',
          treatmentPlanId: 'tp1',
          amount: 25,
          method: 'CARD',
          paidAt: new Date('2026-08-03T12:00:00.000Z'),
          createdById: 'u1',
          createdAt: new Date('2026-08-03T12:00:00.000Z'),
        },
      ]);

      const payments = await service.listPayments('tp1', CLINIC_ID);

      expect(payments).toHaveLength(1);
      expect(mockPrisma.treatmentPlan.findFirst).toHaveBeenCalledWith({
        where: { id: 'tp1', clinicId: CLINIC_ID },
      });
    });

    it('creates a payment and audit entry transactionally', async () => {
      mockPrisma.treatmentPlan.findFirst.mockResolvedValue(payablePlan());
      mockPrisma.treatmentPlanPayment.create.mockResolvedValue({
        id: 'payment-2',
        treatmentPlanId: 'tp1',
        amount: 50,
        method: 'TRANSFER',
        paidAt: new Date('2026-08-03T12:00:00.000Z'),
        createdById: 'u1',
        createdAt: new Date('2026-08-03T12:00:00.000Z'),
      });

      const payment = await service.createPayment(
        {
          treatmentPlanId: 'tp1',
          amount: 50,
          method: 'TRANSFER',
          paidAt: new Date('2026-08-03T12:00:00.000Z'),
        },
        'u1',
        CLINIC_ID,
      );

      expect(payment.amount).toBe(50);
      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          action: 'TREATMENT_PLAN_PAYMENT_CREATED',
          resourceType: 'TreatmentPlanPayment',
          clinicId: CLINIC_ID,
          userId: 'u1',
          metadata: expect.objectContaining({
            planId: 'tp1',
            amount: 50,
            method: 'TRANSFER',
          }),
        }),
      });
    });

    it('rejects overpayment against the balance inside the transaction', async () => {
      mockPrisma.treatmentPlan.findFirst.mockResolvedValue(payablePlan());

      await expect(
        service.createPayment(
          { treatmentPlanId: 'tp1', amount: 76, method: 'CASH' },
          'u1',
          CLINIC_ID,
        ),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.treatmentPlanPayment.create).not.toHaveBeenCalled();
    });

    it.each([
      ['CANCELLED', null],
      ['APPROVED', new Date()],
    ])('rejects payments for status %s with archivedAt %p', async (status, archivedAt) => {
      mockPrisma.treatmentPlan.findFirst.mockResolvedValue(
        payablePlan({ status, archivedAt }),
      );

      await expect(
        service.createPayment(
          { treatmentPlanId: 'tp1', amount: 10, method: 'OTHER' },
          'u1',
          CLINIC_ID,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('does not expose a plan from another clinic', async () => {
      mockPrisma.treatmentPlan.findFirst.mockResolvedValue(null);

      await expect(service.listPayments('tp1', CLINIC_ID)).rejects.toThrow(
        NotFoundException,
      );
      await expect(
        service.createPayment(
          { treatmentPlanId: 'tp1', amount: 10, method: 'CASH' },
          'u1',
          CLINIC_ID,
        ),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('financial calculations', () => {
    it('computes subtotal from active items', async () => {
      mockPrisma.treatmentPlan.findFirst.mockResolvedValue({
        id: 'tp1',
        patientId: 'p1',
        title: 'Plan',
        status: 'APPROVED',
        archivedAt: null,
        discountAmount: 0,
        items: [
          {
            id: 'i1',
            archivedAt: null,
            subtotal: 200,
            plannedSessions: 2,
            completedSessions: 1,
            quantity: 1,
            unitPrice: 200,
            estimatedDurationMinutes: 30,
            displayOrder: 1,
            treatmentId: 't1',
            treatmentPlanId: 'tp1',
            treatmentSnapshot: { name: 'Filling', price: 200 },
            createdById: 'u1',
            createdAt: new Date(),
          },
          {
            id: 'i2',
            archivedAt: null,
            subtotal: 300,
            plannedSessions: 1,
            completedSessions: 1,
            quantity: 1,
            unitPrice: 300,
            estimatedDurationMinutes: 60,
            displayOrder: 2,
            treatmentId: 't2',
            treatmentPlanId: 'tp1',
            treatmentSnapshot: { name: 'Crown', price: 300 },
            createdById: 'u1',
            createdAt: new Date(),
          },
        ],
        sessions: [],
        createdById: 'u1',
        updatedById: 'u1',
        createdAt: new Date(),
        updatedAt: new Date(),
        clinicalRecordId: null,
        description: null,
        subtotal: 0,
        totalAmount: 0,
        progressPercentage: 0,
      });

      const r = await service.findById('tp1', CLINIC_ID);

      expect(r.estimatedTotal).toBe(500);
      expect(r.finalTotal).toBe(500);
    });

    it('applies discount to final total', async () => {
      mockPrisma.treatmentPlan.findFirst.mockResolvedValue({
        id: 'tp1',
        patientId: 'p1',
        title: 'Plan',
        status: 'APPROVED',
        archivedAt: null,
        discountAmount: 50,
        items: [
          {
            id: 'i1',
            archivedAt: null,
            subtotal: 200,
            plannedSessions: 2,
            completedSessions: 1,
            quantity: 1,
            unitPrice: 200,
            estimatedDurationMinutes: 30,
            displayOrder: 1,
            treatmentId: 't1',
            treatmentPlanId: 'tp1',
            treatmentSnapshot: { name: 'Filling', price: 200 },
            createdById: 'u1',
            createdAt: new Date(),
          },
          {
            id: 'i2',
            archivedAt: null,
            subtotal: 300,
            plannedSessions: 1,
            completedSessions: 1,
            quantity: 1,
            unitPrice: 300,
            estimatedDurationMinutes: 60,
            displayOrder: 2,
            treatmentId: 't2',
            treatmentPlanId: 'tp1',
            treatmentSnapshot: { name: 'Crown', price: 300 },
            createdById: 'u1',
            createdAt: new Date(),
          },
        ],
        sessions: [],
        createdById: 'u1',
        updatedById: 'u1',
        createdAt: new Date(),
        updatedAt: new Date(),
        clinicalRecordId: null,
        description: null,
        subtotal: 0,
        totalAmount: 0,
        progressPercentage: 0,
      });

      const r = await service.findById('tp1', CLINIC_ID);

      expect(r.estimatedTotal).toBe(500);
      expect(r.finalTotal).toBe(450);
    });

    it('clamps final total to 0 when discount exceeds subtotal', async () => {
      mockPrisma.treatmentPlan.findFirst.mockResolvedValue({
        id: 'tp1',
        patientId: 'p1',
        title: 'Plan',
        status: 'APPROVED',
        archivedAt: null,
        discountAmount: 600,
        items: [
          {
            id: 'i1',
            archivedAt: null,
            subtotal: 400,
            plannedSessions: 1,
            completedSessions: 1,
            quantity: 1,
            unitPrice: 400,
            estimatedDurationMinutes: 30,
            displayOrder: 1,
            treatmentId: 't1',
            treatmentPlanId: 'tp1',
            treatmentSnapshot: { name: 'Treatment', price: 400 },
            createdById: 'u1',
            createdAt: new Date(),
          },
        ],
        sessions: [],
        createdById: 'u1',
        updatedById: 'u1',
        createdAt: new Date(),
        updatedAt: new Date(),
        clinicalRecordId: null,
        description: null,
        subtotal: 0,
        totalAmount: 0,
        progressPercentage: 0,
      });

      const r = await service.findById('tp1', CLINIC_ID);

      expect(r.estimatedTotal).toBe(400);
      expect(r.finalTotal).toBe(0);
    });
  });
});
