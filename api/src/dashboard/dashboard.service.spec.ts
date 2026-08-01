import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const mockPrisma: any = {
  patient: { count: jest.fn() },
  appointment: { count: jest.fn(), findMany: jest.fn() },
  staffMember: { findMany: jest.fn() },
  businessHours: { findMany: jest.fn() },
};

const staffWithUser = (id: string, name: string) => ({
  id,
  clinicId: 'c1',
  isActive: true,
  user: { firstName: name.split(' ')[0], lastName: name.split(' ')[1] || '' },
  appointments: [],
});

const businessHour = {
  id: 'h1',
  clinicId: 'c1',
  dayOfWeek: 1,
  openTime: '08:00',
  closeTime: '18:00',
  isClosed: false,
};

describe('DashboardService', () => {
  let service: DashboardService;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockPrisma.patient.count.mockResolvedValue(50);
    mockPrisma.appointment.count.mockResolvedValue(0);
    mockPrisma.appointment.findMany.mockResolvedValue([]);
    mockPrisma.staffMember.findMany.mockResolvedValue([
      staffWithUser('s1', 'Dr. Smith'),
    ]);
    mockPrisma.businessHours.findMany.mockResolvedValue([businessHour]);
    const mod: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = mod.get(DashboardService);
  });

  it('returns total patients', async () => {
    const r = await service.getSummary({
      startDate: '2026-08-01T00:00:00Z',
      endDate: '2026-08-31T23:59:59Z',
    });
    expect(r.totalPatients).toBe(50);
  });

  it('throws if endDate is before startDate', async () => {
    await expect(
      service.getSummary({
        startDate: '2026-09-01T00:00:00Z',
        endDate: '2026-08-01T00:00:00Z',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws on invalid date', async () => {
    await expect(
      service.getSummary({ startDate: 'invalid', endDate: 'invalid' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('calculates estimated revenue from SCHEDULED + CONFIRMED appointments', async () => {
    mockPrisma.appointment.findMany.mockImplementation((args: any) => {
      if (args?.where?.startAt?.gte) {
        // query for appointmentsInRange
        return Promise.resolve([
          {
            id: 'a1',
            status: 'SCHEDULED',
            durationMinutes: 30,
            treatment: { id: 't1', name: 'Cleaning', price: 120 },
          },
          {
            id: 'a2',
            status: 'CONFIRMED',
            durationMinutes: 30,
            treatment: { id: 't1', name: 'Cleaning', price: 120 },
          },
          {
            id: 'a3',
            status: 'CANCELLED',
            durationMinutes: 30,
            treatment: { id: 't1', name: 'Cleaning', price: 120 },
          },
        ]);
      }
      // upcoming appointments
      return Promise.resolve([]);
    });
    const r = await service.getSummary({
      startDate: '2026-08-01T00:00:00Z',
      endDate: '2026-08-31T23:59:59Z',
    });
    expect(r.estimatedRevenue).toBe(240);
    expect(r.confirmedRevenue).toBe(0);
  });

  it('calculates dentist occupancy', async () => {
    mockPrisma.staffMember.findMany.mockResolvedValue([
      {
        ...staffWithUser('s1', 'Dr. Smith'),
        appointments: [
          { id: 'a1', status: 'SCHEDULED', durationMinutes: 60 },
          { id: 'a2', status: 'COMPLETED', durationMinutes: 30 },
          { id: 'a3', status: 'CANCELLED', durationMinutes: 120 },
        ],
      },
    ]);
    const r = await service.getSummary({
      startDate: '2026-08-03T08:00:00',
      endDate: '2026-08-03T20:00:00',
    });
    expect(r.dentistOccupancy[0].occupiedMinutes).toBe(90);
  });

  describe('Edge Cases', () => {
    describe('empty data', () => {
      it('returns zeros and empty arrays when no data exists', async () => {
        mockPrisma.patient.count.mockResolvedValue(0);
        mockPrisma.staffMember.findMany.mockResolvedValue([]);

        const r = await service.getSummary({
          startDate: '2026-08-01T00:00:00Z',
          endDate: '2026-08-31T23:59:59Z',
        });

        expect(r.totalPatients).toBe(0);
        expect(r.newPatients).toBe(0);
        expect(r.todayAppointments).toBe(0);
        expect(r.estimatedRevenue).toBe(0);
        expect(r.confirmedRevenue).toBe(0);
        expect(r.dentistOccupancy).toEqual([]);
        expect(r.mostUsedTreatments).toEqual([]);
        expect(r.upcomingAppointments).toEqual([]);
      });
    });

    describe('revenue edge cases', () => {
      it('treats null treatment price as 0', async () => {
        mockPrisma.appointment.findMany.mockImplementation((args: any) => {
          if (args?.where?.startAt?.lte) {
            return Promise.resolve([
              {
                id: 'a1',
                status: 'SCHEDULED',
                durationMinutes: 30,
                treatment: { id: 't1', name: 'Cleaning', price: null },
              },
            ]);
          }
          return Promise.resolve([]);
        });

        const r = await service.getSummary({
          startDate: '2026-08-01T00:00:00Z',
          endDate: '2026-08-31T23:59:59Z',
        });

        expect(r.estimatedRevenue).toBe(0);
      });

      it('skips appointments without treatment', async () => {
        mockPrisma.appointment.findMany.mockImplementation((args: any) => {
          if (args?.where?.startAt?.lte) {
            return Promise.resolve([
              {
                id: 'a1',
                status: 'SCHEDULED',
                durationMinutes: 30,
                treatment: null,
              },
              {
                id: 'a2',
                status: 'CONFIRMED',
                durationMinutes: 30,
                treatment: { id: 't1', name: 'Filling', price: 200 },
              },
            ]);
          }
          return Promise.resolve([]);
        });

        const r = await service.getSummary({
          startDate: '2026-08-01T00:00:00Z',
          endDate: '2026-08-31T23:59:59Z',
        });

        expect(r.estimatedRevenue).toBe(200);
      });
    });

    describe('occupancy edge cases', () => {
      it('returns 0% occupancy when business is closed', async () => {
        mockPrisma.businessHours.findMany.mockResolvedValue([{
          ...businessHour,
          isClosed: true,
        }]);

        const r = await service.getSummary({
          startDate: '2026-08-03T08:00:00',
          endDate: '2026-08-03T20:00:00',
        });

        expect(r.dentistOccupancy[0].occupancyPercent).toBe(0);
        expect(r.dentistOccupancy[0].availableMinutes).toBe(0);
      });

      it('returns 0% when no matching business hours for day of week', async () => {
        mockPrisma.businessHours.findMany.mockResolvedValue([{
          ...businessHour,
          dayOfWeek: 2,
        }]);

        const r = await service.getSummary({
          startDate: '2026-08-03T08:00:00',
          endDate: '2026-08-03T20:00:00',
        });

        expect(r.dentistOccupancy[0].occupancyPercent).toBe(0);
      });

      it('calculates 100% occupancy when staff fully booked', async () => {
        mockPrisma.staffMember.findMany.mockResolvedValue([
          {
            ...staffWithUser('s1', 'Dr. Smith'),
            appointments: [
              { id: 'a1', status: 'SCHEDULED', durationMinutes: 600 },
            ],
          },
        ]);

        const r = await service.getSummary({
          startDate: '2026-08-03T08:00:00',
          endDate: '2026-08-03T20:00:00',
        });

        expect(r.dentistOccupancy[0].occupancyPercent).toBe(100);
        expect(r.dentistOccupancy[0].availableMinutes).toBe(600);
      });
    });

    describe('date range edge cases', () => {
      it('handles very narrow date range (1 day)', async () => {
        const r = await service.getSummary({
          startDate: '2026-08-01T00:00:00Z',
          endDate: '2026-08-01T23:59:59Z',
        });

        expect(r.totalPatients).toBe(50);
      });

      it('handles very wide date range (365 days)', async () => {
        const r = await service.getSummary({
          startDate: '2026-01-01T00:00:00Z',
          endDate: '2026-12-31T23:59:59Z',
        });

        expect(r.totalPatients).toBe(50);
      });
    });
  });
});
