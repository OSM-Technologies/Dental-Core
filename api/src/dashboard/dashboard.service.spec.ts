import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import { isoDaysFromNow, isoNextDayOfWeek } from '../../test/helpers/dates';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const CLINIC_ID = 'clinic-1';

const mockPrisma: any = {
  clinic: { findFirst: jest.fn() },
  patient: { count: jest.fn() },
  appointment: {
    count: jest.fn(),
    findMany: jest.fn(),
    groupBy: jest.fn(),
  },
  staffMember: { findMany: jest.fn() },
  businessHours: { findMany: jest.fn() },
  treatment: { findMany: jest.fn() },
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

const treatmentGroup = (treatmentId: string, count: number) => ({
  treatmentId,
  _count: { _all: count },
});

const occupiedGroup = (staffId: string, minutes: number) => ({
  staffId,
  _sum: { durationMinutes: minutes },
});

describe('DashboardService', () => {
  let service: DashboardService;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockPrisma.clinic.findFirst.mockResolvedValue({
      timezone: 'America/Mexico_City',
    });
    mockPrisma.patient.count.mockResolvedValue(50);
    mockPrisma.appointment.count.mockResolvedValue(0);
    mockPrisma.appointment.findMany.mockResolvedValue([]);
    mockPrisma.appointment.groupBy.mockResolvedValue([]);
    mockPrisma.treatment.findMany.mockResolvedValue([]);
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
      startDate: isoDaysFromNow(1),
      endDate: isoDaysFromNow(30),
    }, CLINIC_ID);
    expect(r.totalPatients).toBe(50);
  });

  it('throws if endDate is before startDate', async () => {
    await expect(
      service.getSummary({
        startDate: isoDaysFromNow(30),
        endDate: isoDaysFromNow(1),
      }, CLINIC_ID),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws on invalid date', async () => {
    await expect(
      service.getSummary({ startDate: 'invalid', endDate: 'invalid' }, CLINIC_ID),
    ).rejects.toThrow(BadRequestException);
  });

  it('calculates estimated revenue from SCHEDULED + CONFIRMED appointments', async () => {
    mockPrisma.appointment.groupBy.mockImplementation((args: any) => {
      if (args.by[0] === 'treatmentId') {
        if (args.where.status === 'COMPLETED') return Promise.resolve([]);
        return Promise.resolve([treatmentGroup('t1', 2)]);
      }
      return Promise.resolve([]);
    });
    mockPrisma.treatment.findMany.mockResolvedValue([
      { id: 't1', name: 'Cleaning', price: 120 },
    ]);

    const r = await service.getSummary({
      startDate: isoDaysFromNow(1),
      endDate: isoDaysFromNow(30),
    }, CLINIC_ID);
    expect(r.estimatedRevenue).toBe(240);
    expect(r.confirmedRevenue).toBe(0);
  });

  it('calculates confirmed revenue from COMPLETED appointments', async () => {
    mockPrisma.appointment.groupBy.mockImplementation((args: any) => {
      if (args.by[0] === 'treatmentId') {
        if (args.where.status === 'COMPLETED')
          return Promise.resolve([treatmentGroup('t1', 3)]);
        return Promise.resolve([]);
      }
      return Promise.resolve([]);
    });
    mockPrisma.treatment.findMany.mockResolvedValue([
      { id: 't1', name: 'Cleaning', price: 100 },
    ]);

    const r = await service.getSummary({
      startDate: isoDaysFromNow(1),
      endDate: isoDaysFromNow(30),
    }, CLINIC_ID);
    expect(r.confirmedRevenue).toBe(300);
    expect(r.estimatedRevenue).toBe(300);
  });

  it('sorts most used treatments by count and caps at 10', async () => {
    const groups = Array.from({ length: 12 }, (_, i) =>
      treatmentGroup(`t${i + 1}`, i + 1),
    );
    mockPrisma.appointment.groupBy.mockImplementation((args: any) => {
      if (args.by[0] === 'treatmentId') {
        if (args.where.status === 'COMPLETED') return Promise.resolve([]);
        return Promise.resolve(groups);
      }
      return Promise.resolve([]);
    });
    mockPrisma.treatment.findMany.mockImplementation((args: any) =>
      Promise.resolve(
        args.where.id.in.map((id: string) => ({
          id,
          name: `Treatment ${id}`,
          price: 10,
        })),
      ),
    );

    const r = await service.getSummary({
      startDate: isoDaysFromNow(1),
      endDate: isoDaysFromNow(30),
    }, CLINIC_ID);
    expect(r.mostUsedTreatments).toHaveLength(10);
    expect(r.mostUsedTreatments[0].count).toBe(12);
    expect(r.mostUsedTreatments[0].treatmentName).toBe('Treatment t12');
    expect(r.mostUsedTreatments[9].count).toBe(3);
  });

  it('calculates dentist occupancy', async () => {
    mockPrisma.appointment.groupBy.mockImplementation((args: any) => {
      if (args.by[0] === 'staffId')
        return Promise.resolve([occupiedGroup('s1', 90)]);
      return Promise.resolve([]);
    });
    const r = await service.getSummary({
      startDate: isoNextDayOfWeek(1, 8, 0),
      endDate: isoNextDayOfWeek(1, 20, 0),
    }, CLINIC_ID);
    expect(r.dentistOccupancy[0].occupiedMinutes).toBe(90);
    expect(r.dentistOccupancy[0].availableMinutes).toBe(600);
    expect(r.dentistOccupancy[0].occupancyPercent).toBe(15);
  });

  it('calculates occupancy from appointment duration even without a treatment', async () => {
    mockPrisma.appointment.groupBy.mockImplementation((args: any) => {
      if (args.by[0] !== 'staffId') return Promise.resolve([]);

      expect(args._sum).toEqual({ durationMinutes: true });
      expect(args.where).not.toHaveProperty('treatmentId');
      return Promise.resolve([occupiedGroup('s1', 75)]);
    });

    const r = await service.getSummary({
      startDate: isoNextDayOfWeek(1, 8, 0),
      endDate: isoNextDayOfWeek(1, 20, 0),
    }, CLINIC_ID);

    expect(r.dentistOccupancy[0].occupiedMinutes).toBe(75);
  });

  it('multiplies available minutes across every business day in the range', async () => {
    const monday = isoNextDayOfWeek(1, 8, 0);
    const end = new Date(
      new Date(monday).getTime() + 5 * 86_400_000 - 1,
    ).toISOString();
    mockPrisma.businessHours.findMany.mockResolvedValue(
      [1, 2, 3, 4, 5].map((dayOfWeek) => ({ ...businessHour, dayOfWeek })),
    );
    mockPrisma.appointment.groupBy.mockImplementation((args: any) => {
      if (args.by[0] === 'staffId')
        return Promise.resolve([occupiedGroup('s1', 600)]);
      return Promise.resolve([]);
    });

    const r = await service.getSummary({
      startDate: monday,
      endDate: end,
    }, CLINIC_ID);
    // Mon..Fri = 5 business days x 600 min
    expect(r.dentistOccupancy[0].availableMinutes).toBe(3000);
    expect(r.dentistOccupancy[0].occupancyPercent).toBe(20);
  });

  it('filters staff to active DENTISTs', async () => {
    await service.getSummary({
      startDate: isoDaysFromNow(1),
      endDate: isoDaysFromNow(30),
    }, CLINIC_ID);
    expect(mockPrisma.staffMember.findMany).toHaveBeenCalledWith({
      where: { clinicId: CLINIC_ID, isActive: true, role: 'DENTIST' },
      include: { user: true },
    });
  });

  it('filters new patients by isActive', async () => {
    await service.getSummary({
      startDate: isoDaysFromNow(1),
      endDate: isoDaysFromNow(30),
    }, CLINIC_ID);
    const calls = mockPrisma.patient.count.mock.calls;
    expect(calls[1][0].where.isActive).toBe(true);
  });

  it('excludes NO_SHOW and CANCELLED from upcoming appointments', async () => {
    await service.getSummary({
      startDate: isoDaysFromNow(1),
      endDate: isoDaysFromNow(30),
    }, CLINIC_ID);
    const where = mockPrisma.appointment.findMany.mock.calls[0][0].where;
    expect(where.status.notIn).toEqual(['CANCELLED', 'COMPLETED', 'NO_SHOW']);
    expect(where.startAt.gte).toBeInstanceOf(Date);
  });

  it('returns the real upcoming appointment count', async () => {
    mockPrisma.appointment.count.mockResolvedValue(5);
    const r = await service.getSummary({
      startDate: isoDaysFromNow(1),
      endDate: isoDaysFromNow(30),
    }, CLINIC_ID);
    expect(r.upcomingAppointmentsCount).toBe(5);
  });

  it('includes patientId in upcoming appointments', async () => {
    mockPrisma.appointment.findMany.mockResolvedValue([
      {
        id: 'a1',
        patientId: 'p1',
        startAt: new Date(),
        endAt: new Date(),
        status: 'SCHEDULED',
        patient: { firstName: 'Ana', lastName: 'Lopez' },
        staff: null,
        treatment: null,
      },
    ]);
    const r = await service.getSummary({
      startDate: isoDaysFromNow(1),
      endDate: isoDaysFromNow(30),
    }, CLINIC_ID);
    expect(r.upcomingAppointments[0].patientId).toBe('p1');
    expect(r.upcomingAppointments[0].patientName).toBe('Ana Lopez');
  });

  it('applies professional filter to today appointments', async () => {
    await service.getSummary({
      startDate: isoDaysFromNow(1),
      endDate: isoDaysFromNow(30),
      professionalId: '550e8400-e29b-41d4-a716-446655440000',
    }, CLINIC_ID);
    const todayCall = mockPrisma.appointment.count.mock.calls[0][0].where;
    expect(todayCall.staffId).toBe('550e8400-e29b-41d4-a716-446655440000');
  });

  it('counts every appointment in the clinic day regardless of status', async () => {
    await service.getSummary({
      startDate: isoDaysFromNow(1),
      endDate: isoDaysFromNow(30),
    }, CLINIC_ID);

    const todayWhere = mockPrisma.appointment.count.mock.calls[0][0].where;
    expect(todayWhere.startAt.gte).toBeInstanceOf(Date);
    expect(todayWhere.startAt.lte).toBeInstanceOf(Date);
    expect(todayWhere).not.toHaveProperty('status');
  });

  it('resolves the clinic timezone for today range', async () => {
    await service.getSummary({
      startDate: isoDaysFromNow(1),
      endDate: isoDaysFromNow(30),
    }, CLINIC_ID);
    expect(mockPrisma.clinic.findFirst).toHaveBeenCalledWith({
      where: { id: CLINIC_ID },
      select: { timezone: true },
    });
  });

  it('computes the today range as midnight in the clinic timezone', async () => {
    const clinicTz = 'Asia/Tokyo';
    mockPrisma.clinic.findFirst.mockResolvedValue({ timezone: clinicTz });

    await service.getSummary({
      startDate: isoDaysFromNow(1),
      endDate: isoDaysFromNow(30),
    }, CLINIC_ID);

    const where = mockPrisma.appointment.count.mock.calls[0][0].where;
    const parts = (d: Date) =>
      new Intl.DateTimeFormat('en-US', {
        timeZone: clinicTz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).formatToParts(d);
    const get = (d: Date, type: string) =>
      parts(d).find((p) => p.type === type)?.value ?? '';
    const hour = (d: Date) =>
      get(d, 'hour') === '24' ? '00' : get(d, 'hour');

    const start = where.startAt.gte;
    const end = where.startAt.lte;
    expect(`${get(start, 'year')}-${get(start, 'month')}-${get(start, 'day')}`).toBe(
      `${get(end, 'year')}-${get(end, 'month')}-${get(end, 'day')}`,
    );
    expect(hour(start)).toBe('00');
    expect(get(start, 'minute')).toBe('00');
    expect(get(start, 'second')).toBe('00');
    expect(`${get(end, 'hour')}${get(end, 'minute')}${get(end, 'second')}`).toBe(
      '235959',
    );
  });

  describe('Edge Cases', () => {
    describe('empty data', () => {
      it('returns zeros and empty arrays when no data exists', async () => {
        mockPrisma.patient.count.mockResolvedValue(0);
        mockPrisma.staffMember.findMany.mockResolvedValue([]);

        const r = await service.getSummary({
          startDate: isoDaysFromNow(1),
          endDate: isoDaysFromNow(30),
        }, CLINIC_ID);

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
        mockPrisma.appointment.groupBy.mockImplementation((args: any) => {
          if (args.by[0] === 'treatmentId') {
            if (args.where.status === 'COMPLETED') return Promise.resolve([]);
            return Promise.resolve([treatmentGroup('t1', 1)]);
          }
          return Promise.resolve([]);
        });
        mockPrisma.treatment.findMany.mockResolvedValue([
          { id: 't1', name: 'Cleaning', price: null },
        ]);

        const r = await service.getSummary({
          startDate: isoDaysFromNow(1),
          endDate: isoDaysFromNow(30),
        }, CLINIC_ID);

        expect(r.estimatedRevenue).toBe(0);
      });

      it('skips appointments without treatment', async () => {
        mockPrisma.appointment.groupBy.mockImplementation((args: any) => {
          if (args.by[0] === 'treatmentId') {
            if (args.where.status === 'COMPLETED') return Promise.resolve([]);
            return Promise.resolve([treatmentGroup('t1', 1)]);
          }
          return Promise.resolve([]);
        });
        mockPrisma.treatment.findMany.mockResolvedValue([
          { id: 't1', name: 'Filling', price: 200 },
        ]);

        const r = await service.getSummary({
          startDate: isoDaysFromNow(1),
          endDate: isoDaysFromNow(30),
        }, CLINIC_ID);

        expect(r.estimatedRevenue).toBe(200);
      });
    });

    describe('occupancy edge cases', () => {
      it('returns 0% occupancy when business is closed', async () => {
        mockPrisma.businessHours.findMany.mockResolvedValue([
          {
            ...businessHour,
            isClosed: true,
          },
        ]);

        const r = await service.getSummary({
          startDate: isoNextDayOfWeek(1, 8, 0),
          endDate: isoNextDayOfWeek(1, 20, 0),
        }, CLINIC_ID);

        expect(r.dentistOccupancy[0].occupancyPercent).toBe(0);
        expect(r.dentistOccupancy[0].availableMinutes).toBe(0);
      });

      it('returns 0% when no matching business hours for day of week', async () => {
        mockPrisma.businessHours.findMany.mockResolvedValue([
          {
            ...businessHour,
            dayOfWeek: 2,
          },
        ]);

        const r = await service.getSummary({
          startDate: isoNextDayOfWeek(1, 8, 0),
          endDate: isoNextDayOfWeek(1, 20, 0),
        }, CLINIC_ID);

        expect(r.dentistOccupancy[0].occupancyPercent).toBe(0);
      });

      it('calculates 100% occupancy when staff fully booked', async () => {
        mockPrisma.appointment.groupBy.mockImplementation((args: any) => {
          if (args.by[0] === 'staffId')
            return Promise.resolve([occupiedGroup('s1', 600)]);
          return Promise.resolve([]);
        });

        const r = await service.getSummary({
          startDate: isoNextDayOfWeek(1, 8, 0),
          endDate: isoNextDayOfWeek(1, 20, 0),
        }, CLINIC_ID);

        expect(r.dentistOccupancy[0].occupancyPercent).toBe(100);
        expect(r.dentistOccupancy[0].availableMinutes).toBe(600);
      });
    });

    describe('date range edge cases', () => {
      it('handles very narrow date range (1 day)', async () => {
        const r = await service.getSummary({
      startDate: isoDaysFromNow(1, 0, 0),
      endDate: isoDaysFromNow(1, 23, 59),
    }, CLINIC_ID);

        expect(r.totalPatients).toBe(50);
      });

      it('handles very wide date range (365 days)', async () => {
        const r = await service.getSummary({
      startDate: isoDaysFromNow(-365),
      endDate: isoDaysFromNow(365),
    }, CLINIC_ID);

        expect(r.totalPatients).toBe(50);
      });
    });
  });
});
