import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import { daysFromNow, isoDaysFromNow } from '../../test/helpers/dates';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const CLINIC_ID = 'clinic-1';

const mockPrisma: any = {
  appointment: { findMany: jest.fn() },
  patient: { count: jest.fn(), findMany: jest.fn() },
  inventoryItem: { count: jest.fn() },
  inventoryBatch: { count: jest.fn() },
  inventoryMovement: { findMany: jest.fn() },
  laboratoryOrder: { findMany: jest.fn() },
};

describe('ReportsService', () => {
  let service: ReportsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockPrisma.appointment.findMany.mockResolvedValue([]);
    mockPrisma.patient.count.mockResolvedValue(0);
    mockPrisma.patient.findMany.mockResolvedValue([]);
    mockPrisma.inventoryItem.count.mockResolvedValue(0);
    mockPrisma.inventoryBatch.count.mockResolvedValue(0);
    mockPrisma.inventoryMovement.findMany.mockResolvedValue([]);
    mockPrisma.laboratoryOrder.findMany.mockResolvedValue([]);

    const mod: TestingModule = await Test.createTestingModule({
      providers: [
        ReportsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = mod.get(ReportsService);
  });

  // Relative ranges so the suite never expires.
  const range = {
    startDate: isoDaysFromNow(1, 0, 0),
    endDate: isoDaysFromNow(30, 23, 59),
  };

  it('rejects invalid date ranges', async () => {
    await expect(
      service.appointmentsReport(
        {
          startDate: 'not-a-date',
          endDate: isoDaysFromNow(30),
        },
        CLINIC_ID,
      ),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.appointmentsReport(
        {
          startDate: isoDaysFromNow(30),
          endDate: isoDaysFromNow(1),
        },
        CLINIC_ID,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('aggregates appointments by status, professional and treatment', async () => {
    const day1 = daysFromNow(1, 10, 0);
    const day2 = daysFromNow(2, 11, 0);
    const day3 = daysFromNow(3, 12, 0);
    mockPrisma.appointment.findMany.mockResolvedValue([
      {
        status: 'COMPLETED',
        startAt: day1,
        staff: { user: { firstName: 'Ana', lastName: 'Perez' } },
        treatment: { name: 'Limpieza' },
      },
      {
        status: 'SCHEDULED',
        startAt: day2,
        staff: { user: { firstName: 'Ana', lastName: 'Perez' } },
        treatment: { name: 'Limpieza' },
      },
      {
        status: 'COMPLETED',
        startAt: day3,
        staff: { user: { firstName: 'Luis', lastName: 'Mora' } },
        treatment: { name: 'Endodoncia' },
      },
    ]);

    const report = await service.appointmentsReport(range, CLINIC_ID);
    expect(report.total).toBe(3);
    expect(report.byStatus.find((s) => s.label === 'COMPLETED')?.count).toBe(2);
    expect(report.byProfessional.find((p) => p.label === 'Ana Perez')?.count).toBe(2);
    expect(report.byTreatment.find((t) => t.label === 'Limpieza')?.count).toBe(2);
    expect(report.dailySeries).toHaveLength(3);
    expect(report.dailySeries[0].label).toBe(day1.toLocaleDateString('en-CA'));
  });

  it('returns patient totals and gender distribution', async () => {
    mockPrisma.patient.count.mockImplementation((args?: any) =>
      Promise.resolve(
        args?.where?.isActive === false ? 2 : args?.where?.createdAt ? 3 : 10,
      ),
    );
    mockPrisma.patient.findMany.mockResolvedValue([
      { gender: 'Female', createdAt: daysFromNow(1) },
      { gender: 'Male', createdAt: daysFromNow(1) },
      { gender: null, createdAt: daysFromNow(1) },
      { gender: 'Female', createdAt: daysFromNow(-400) },
    ]);

    const report = await service.patientsReport(range, CLINIC_ID);
    expect(report.total).toBe(10);
    expect(report.newInPeriod).toBe(3);
    expect(report.byGender.find((g) => g.label === 'Female')?.count).toBe(2);
    expect(report.monthlyNew).toHaveLength(1);
    expect(report.monthlyNew[0].label).toBe(daysFromNow(1).toISOString().slice(0, 7));
    expect(report.monthlyNew[0].count).toBe(3);
  });

  it('computes inventory summary and consumption top', async () => {
    mockPrisma.inventoryItem.count.mockImplementation((args?: any) =>
      Promise.resolve(
        args?.where?.currentStock === 0
          ? 1
          : args?.where?.currentStock?.gt === 0
            ? 2
            : 8,
      ),
    );
    mockPrisma.inventoryBatch.count.mockResolvedValue(1);
    mockPrisma.inventoryMovement.findMany.mockResolvedValue([
      {
        movementType: 'CONSUMPTION',
        quantity: 5,
        inventoryItem: { name: 'Anestesia' },
      },
      {
        movementType: 'CONSUMPTION',
        quantity: 3,
        inventoryItem: { name: 'Anestesia' },
      },
      { movementType: 'STOCK_IN', quantity: 10, inventoryItem: { name: 'Guantes' } },
    ]);

    const report = await service.inventoryReport(range, CLINIC_ID);
    expect(report.totalItems).toBe(8);
    expect(report.outOfStock).toBe(1);
    expect(report.lowStock).toBe(2);
    expect(report.totalMovements).toBe(3);
    expect(report.topConsumption[0].label).toBe('Anestesia');
    expect(report.topConsumption[0].count).toBe(8);
    expect(report.byMovementType.find((m) => m.label === 'STOCK_IN')?.count).toBe(1);
  });

  it('aggregates laboratory orders by status and laboratory', async () => {
    mockPrisma.laboratoryOrder.findMany.mockResolvedValue([
      { status: 'SENT', laboratory: { name: 'Lab Dental MX' } },
      { status: 'READY', laboratory: { name: 'Lab Dental MX' } },
      { status: 'CANCELLED', laboratory: { name: 'Otro Lab' } },
    ]);

    const report = await service.laboratoryReport(range, CLINIC_ID);
    expect(report.total).toBe(3);
    expect(report.byStatus.find((s) => s.label === 'READY')?.count).toBe(1);
    expect(report.byLaboratory.find((l) => l.label === 'Lab Dental MX')?.count).toBe(2);
  });
});
