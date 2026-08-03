import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import { daysFromNow, isoDaysFromNow } from '../../test/helpers/dates';
import { LaboratoryOrdersService } from './laboratory-orders.service';
import { LaboratoryOrderStatus } from './dto/laboratory-order.payload';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const CLINIC_ID = 'clinic-1';

const baseOrder = {
  id: 'lo1',
  patientId: 'p1',
  staffId: 's1',
  laboratoryId: 'lab1',
  treatmentId: null,
  treatmentPlanId: null,
  treatmentPlanItemId: null,
  appointmentId: null,
  orderNumber: 'LAB-202607-ABC123',
  workType: 'CROWN',
  toothNumbers: [11, 12],
  description: 'Corona zirconia',
  material: 'Zirconia',
  shade: 'A2',
  status: 'DRAFT',
  requestedAt: null,
  sentAt: null,
  expectedDeliveryAt: daysFromNow(1, 0, 0),
  readyAt: null,
  receivedAt: null,
  deliveredAt: null,
  cancelledAt: null,
  cancellationReason: null,
  estimatedCost: 1200,
  finalCost: null,
  clinicalNotes: 'Instrucciones clínicas',
  internalNotes: null,
  createdById: 'u1',
  updatedById: null,
  archivedAt: null,
  createdAt: daysFromNow(-2, 0, 0),
  updatedAt: daysFromNow(-2, 0, 0),
  patient: { firstName: 'Ana', lastName: 'Pérez' },
  staff: { user: { firstName: 'Dra.', lastName: 'Ruiz' } },
  laboratory: { name: 'Lab Dental MX' },
  treatment: { name: 'Corona dental' },
  treatmentPlan: null,
  treatmentPlanItem: null,
  appointment: null,
  history: [],
};

const mockPrisma = {
  laboratory: {
    findFirst: jest.fn(),
    findUnique: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  laboratoryOrder: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  laboratoryOrderHistory: { create: jest.fn() },
  patient: { findUnique: jest.fn(), findFirst: jest.fn() },
  staffMember: { findUnique: jest.fn(), findFirst: jest.fn() },
  treatment: { findUnique: jest.fn(), findFirst: jest.fn() },
  treatmentPlan: { findUnique: jest.fn(), findFirst: jest.fn() },
  treatmentPlanItem: { findUnique: jest.fn(), findFirst: jest.fn() },
  appointment: { findUnique: jest.fn(), findFirst: jest.fn() },
  auditLog: { create: jest.fn() },
  $transaction: jest.fn(),
};

describe('LaboratoryOrdersService', () => {
  let service: LaboratoryOrdersService;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockPrisma.$transaction.mockImplementation(
      async (cb: (client: typeof mockPrisma) => Promise<unknown>) =>
        cb(mockPrisma),
    );
    mockPrisma.auditLog.create.mockResolvedValue({});
    mockPrisma.laboratoryOrderHistory.create.mockResolvedValue({});

    const mod: TestingModule = await Test.createTestingModule({
      providers: [
        LaboratoryOrdersService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = mod.get(LaboratoryOrdersService);
  });

  describe('laboratories', () => {
    it('creates laboratory', async () => {
      mockPrisma.laboratory.findFirst.mockResolvedValue(null);
      mockPrisma.laboratory.create.mockResolvedValue({
        id: 'lab1',
        name: 'Lab Dental MX',
        contactName: 'Laura',
        phone: '+525551234567',
        email: 'lab@test.com',
        address: null,
        specialties: ['CROWN'],
        estimatedTurnaroundDays: 5,
        notes: null,
        isActive: true,
        createdById: 'u1',
        updatedById: null,
        deactivatedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await service.createLaboratory(
        {
          name: 'Lab Dental MX',
          contactName: 'Laura',
          phone: '+525551234567',
          email: 'lab@test.com',
          specialties: ['CROWN'],
          estimatedTurnaroundDays: 5,
        },
        'u1',
        CLINIC_ID,
      );

      expect(result.name).toBe('Lab Dental MX');
      expect(mockPrisma.auditLog.create).toHaveBeenCalled();
    });

    it('updates and deactivates laboratory', async () => {
      mockPrisma.laboratory.findFirst.mockResolvedValueOnce({
        id: 'lab1',
        isActive: true,
        name: 'Lab',
      });
      mockPrisma.laboratory.update.mockResolvedValueOnce({
        id: 'lab1',
        name: 'Lab Nuevo',
        isActive: true,
        specialties: [],
        createdById: 'u1',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const updated = await service.updateLaboratory(
        'lab1',
        { name: 'Lab Nuevo' },
        'u2',
        CLINIC_ID,
      );

      expect(updated.name).toBe('Lab Nuevo');

      mockPrisma.laboratory.findFirst.mockResolvedValueOnce({
        id: 'lab1',
        isActive: true,
      });
      mockPrisma.laboratory.update.mockResolvedValueOnce({
        id: 'lab1',
        name: 'Lab Nuevo',
        isActive: false,
        specialties: [],
        createdById: 'u1',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const inactive = await service.deactivateLaboratory('lab1', 'u2', CLINIC_ID);
      expect(inactive.isActive).toBe(false);
    });
  });

  describe('orders', () => {
    beforeEach(() => {
      mockPrisma.patient.findFirst.mockResolvedValue({
        id: 'p1',
        isActive: true,
        deletedAt: null,
      });
      mockPrisma.staffMember.findFirst.mockResolvedValue({
        id: 's1',
        isActive: true,
      });
      mockPrisma.laboratory.findFirst.mockResolvedValue({
        id: 'lab1',
        isActive: true,
      });
      mockPrisma.treatment.findFirst.mockResolvedValue({
        id: 't1',
        isActive: true,
      });
      mockPrisma.laboratoryOrder.findUnique.mockResolvedValue(null);
      mockPrisma.laboratoryOrder.create.mockResolvedValue(baseOrder);
    });

    it('creates valid order with generated unique number and Decimal costs', async () => {
      const result = await service.createLaboratoryOrder(
        {
          patientId: 'p1',
          staffId: 's1',
          laboratoryId: 'lab1',
          treatmentId: 't1',
          workType: 'CROWN',
          toothNumbers: [11, 12],
          description: 'Corona zirconia',
          estimatedCost: 1200.5,
        },
        'u1',
        CLINIC_ID,
      );

      expect(result.orderNumber).toMatch(/^LAB-\d{6}-/);
      expect(result.estimatedCost).toBe(1200);
      expect(mockPrisma.laboratoryOrder.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            estimatedCost: 1200.5,
            orderNumber: expect.stringMatching(/^LAB-\d{6}-/),
          }),
        }),
      );
    });

    it('rejects an estimated delivery date in the past', async () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const deliveryDate = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}T00:00:00.000Z`;

      await expect(
        service.createLaboratoryOrder(
          {
            patientId: 'p1',
            staffId: 's1',
            laboratoryId: 'lab1',
            workType: 'CROWN',
            toothNumbers: [11],
            description: 'Corona zirconia',
            expectedDeliveryAt: deliveryDate,
          },
          'u1',
          CLINIC_ID,
        ),
      ).rejects.toThrow('Expected delivery date cannot be in the past');
    });

    it('preserves an unchanged overdue delivery date during an update', async () => {
      const overdueDate = new Date('2020-01-01T00:00:00.000Z');
      const overdueOrder = { ...baseOrder, expectedDeliveryAt: overdueDate };
      mockPrisma.laboratoryOrder.findFirst.mockResolvedValue(overdueOrder);
      mockPrisma.laboratoryOrder.update.mockResolvedValue(overdueOrder);

      await expect(
        service.updateLaboratoryOrder(
          'lo1',
          { expectedDeliveryAt: '2020-01-01T00:00:00.000Z' },
          'u1',
          CLINIC_ID,
        ),
      ).resolves.toEqual(expect.objectContaining({ id: 'lo1' }));
    });

    it('rejects nonexistent patient', async () => {
      mockPrisma.patient.findFirst.mockResolvedValue(null);

      await expect(
        service.createLaboratoryOrder(
          {
            patientId: 'bad',
            staffId: 's1',
            laboratoryId: 'lab1',
            workType: 'CROWN',
            toothNumbers: [11],
            description: 'Trabajo',
          },
          'u1',
          CLINIC_ID,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('rejects inactive dentist', async () => {
      mockPrisma.staffMember.findFirst.mockResolvedValue({
        id: 's1',
        isActive: false,
      });

      await expect(
        service.createLaboratoryOrder(
          {
            patientId: 'p1',
            staffId: 's1',
            laboratoryId: 'lab1',
            workType: 'CROWN',
            toothNumbers: [11],
            description: 'Trabajo',
          },
          'u1',
          CLINIC_ID,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects inactive laboratory', async () => {
      mockPrisma.laboratory.findFirst.mockResolvedValue({
        id: 'lab1',
        isActive: false,
      });

      await expect(
        service.createLaboratoryOrder(
          {
            patientId: 'p1',
            staffId: 's1',
            laboratoryId: 'lab1',
            workType: 'CROWN',
            toothNumbers: [11],
            description: 'Trabajo',
          },
          'u1',
          CLINIC_ID,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('links treatment plan from same patient and rejects plan from other patient', async () => {
      mockPrisma.treatmentPlan.findFirst.mockResolvedValueOnce({
        id: 'tp1',
        patientId: 'p1',
        archivedAt: null,
      });

      await service.createLaboratoryOrder(
        {
          patientId: 'p1',
          staffId: 's1',
          laboratoryId: 'lab1',
          treatmentPlanId: 'tp1',
          workType: 'CROWN',
          toothNumbers: [11],
          description: 'Trabajo',
        },
        'u1',
        CLINIC_ID,
      );

      mockPrisma.treatmentPlan.findFirst.mockResolvedValueOnce({
        id: 'tp2',
        patientId: 'p2',
        archivedAt: null,
      });

      await expect(
        service.createLaboratoryOrder(
          {
            patientId: 'p1',
            staffId: 's1',
            laboratoryId: 'lab1',
            treatmentPlanId: 'tp2',
            workType: 'CROWN',
            toothNumbers: [11],
            description: 'Trabajo',
          },
          'u1',
          CLINIC_ID,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects a second active order for the same treatment plan item', async () => {
      mockPrisma.treatmentPlan.findFirst.mockResolvedValue({
        id: 'tp1',
        patientId: 'p1',
        archivedAt: null,
      });
      mockPrisma.treatmentPlanItem.findFirst.mockResolvedValue({
        id: 'tpi1',
        treatmentPlanId: 'tp1',
        archivedAt: null,
      });
      mockPrisma.laboratoryOrder.findFirst.mockResolvedValue({
        id: 'existing-order',
        treatmentPlanItemId: 'tpi1',
        status: 'DRAFT',
        archivedAt: null,
      });

      await expect(
        service.createLaboratoryOrder(
          {
            patientId: 'p1',
            staffId: 's1',
            laboratoryId: 'lab1',
            treatmentPlanId: 'tp1',
            treatmentPlanItemId: 'tpi1',
            workType: 'CROWN',
            toothNumbers: [11],
            description: 'Duplicated work',
          },
          'u1',
          CLINIC_ID,
        ),
      ).rejects.toThrow(ConflictException);

      expect(mockPrisma.laboratoryOrder.create).not.toHaveBeenCalled();
    });

    it('rejects invalid tooth numbers', async () => {
      await expect(
        service.createLaboratoryOrder(
          {
            patientId: 'p1',
            staffId: 's1',
            laboratoryId: 'lab1',
            workType: 'CROWN',
            toothNumbers: [19],
            description: 'Trabajo',
          },
          'u1',
          CLINIC_ID,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('filters and paginates orders', async () => {
      mockPrisma.laboratoryOrder.findMany.mockResolvedValue([baseOrder]);
      mockPrisma.laboratoryOrder.count.mockResolvedValue(1);

      const result = await service.listOrders(
        CLINIC_ID,
        { status: LaboratoryOrderStatus.DRAFT, overdue: true, search: 'LAB' },
        0,
        10,
      );

      expect(result.total).toBe(1);
      expect(mockPrisma.laboratoryOrder.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 0,
          take: 10,
        }),
      );
    });

    it('allows valid status transitions and audits them', async () => {
      mockPrisma.laboratoryOrder.findFirst.mockResolvedValue({
        ...baseOrder,
        status: 'REQUESTED',
      });
      mockPrisma.laboratoryOrder.update.mockResolvedValue({
        ...baseOrder,
        status: 'SENT',
        sentAt: daysFromNow(-1, 0, 0),
      });

      const result = await service.markSent(
        'lo1',
        { sentAt: isoDaysFromNow(-1, 0, 0) },
        'u1',
        CLINIC_ID,
      );

      expect(result.status).toBe('SENT');
      expect(mockPrisma.laboratoryOrderHistory.create).toHaveBeenCalled();
      expect(mockPrisma.auditLog.create).toHaveBeenCalled();
    });

    it('rejects invalid status transitions and cancellation without reason', async () => {
      mockPrisma.laboratoryOrder.findFirst.mockResolvedValue({
        ...baseOrder,
        status: 'DRAFT',
      });

      await expect(service.markReady('lo1', 'u1', CLINIC_ID)).rejects.toThrow(
        BadRequestException,
      );

      await expect(
        service.cancelOrder('lo1', { reason: '' }, 'u1', CLINIC_ID),
      ).rejects.toThrow(BadRequestException);
    });

    it('detects overdue orders in summary', async () => {
      mockPrisma.laboratoryOrder.count
        .mockResolvedValueOnce(5)
        .mockResolvedValueOnce(2)
        .mockResolvedValueOnce(1)
        .mockResolvedValueOnce(1)
        .mockResolvedValueOnce(1);

      const result = await service.getSummary(CLINIC_ID);
      expect(result.overdueCount).toBe(2);
    });
  });
});
