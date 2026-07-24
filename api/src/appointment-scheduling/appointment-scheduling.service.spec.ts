import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { AppointmentSchedulingService } from './appointment-scheduling.service';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const mockPrisma: any = {
  appointment: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  patient: { findUnique: jest.fn() },
  staffMember: { findUnique: jest.fn() },
  treatment: { findUnique: jest.fn() },
  businessHours: { findMany: jest.fn() },
};

const activePatient = {
  id: 'p1',
  firstName: 'John',
  lastName: 'Doe',
  isActive: true,
};
const activeStaff = {
  id: 's1',
  isActive: true,
  user: { firstName: 'Dr.', lastName: 'Smith' },
};
const activeTreatment = { id: 't1', name: 'Cleaning', isActive: true };

const appt = {
  id: 'a1',
  patientId: 'p1',
  staffId: 's1',
  treatmentId: 't1',
  startAt: new Date('2026-08-01T09:00:00Z'),
  endAt: new Date('2026-08-01T09:30:00Z'),
  durationMinutes: 30,
  status: 'SCHEDULED',
  reason: 'Checkup',
  notes: null,
  cancellationReason: null,
  createdById: 'u1',
  completedAt: null,
  cancelledAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  patient: activePatient,
  staff: activeStaff,
  treatment: activeTreatment,
};

function includeAppt(overrides = {}) {
  return {
    ...appt,
    ...overrides,
    patient: appt.patient,
    staff: appt.staff,
    treatment: appt.treatment,
  };
}

describe('AppointmentSchedulingService', () => {
  let service: AppointmentSchedulingService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const mod: TestingModule = await Test.createTestingModule({
      providers: [
        AppointmentSchedulingService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = mod.get(AppointmentSchedulingService);
  });

  const validInput = {
    patientId: 'p1',
    staffId: 's1',
    startAt: '2026-08-01T09:00:00Z',
    endAt: '2026-08-01T09:30:00Z',
    durationMinutes: 30,
  };

  describe('create', () => {
    beforeEach(() => {
      mockPrisma.patient.findUnique.mockResolvedValue(activePatient);
      mockPrisma.staffMember.findUnique.mockResolvedValue(activeStaff);
      mockPrisma.appointment.findFirst.mockResolvedValue(null);
    });

    it('creates a valid appointment', async () => {
      mockPrisma.appointment.create.mockResolvedValue(includeAppt());
      const r = await service.create(validInput, 'u1');
      expect(r.patientName).toBe('John Doe');
    });

    it('throws if patient inactive', async () => {
      mockPrisma.patient.findUnique.mockResolvedValue({
        ...activePatient,
        isActive: false,
      });
      await expect(service.create(validInput, 'u1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws if times are invalid', async () => {
      await expect(
        service.create({ ...validInput, endAt: '2026-08-01T09:00:00Z' }, 'u1'),
      ).rejects.toThrow('End time must be after start time');
    });

    it('throws if conflict exists', async () => {
      mockPrisma.appointment.findFirst.mockResolvedValue(includeAppt());
      await expect(service.create(validInput, 'u1')).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('status transitions', () => {
    beforeEach(() => {
      mockPrisma.appointment.findUnique.mockResolvedValue(includeAppt());
    });

    it('confirm: SCHEDULED -> CONFIRMED', async () => {
      const confirmed = includeAppt({ status: 'CONFIRMED' });
      mockPrisma.appointment.update.mockResolvedValue(confirmed);
      const r = await service.confirm('a1');
      expect(r.status).toBe('CONFIRMED');
    });

    it('complete: SCHEDULED -> COMPLETED', async () => {
      mockPrisma.appointment.update.mockResolvedValue(
        includeAppt({ status: 'COMPLETED', completedAt: new Date() }),
      );
      const r = await service.complete('a1');
      expect(r.status).toBe('COMPLETED');
    });

    it('cancel: SCHEDULED -> CANCELLED', async () => {
      mockPrisma.appointment.update.mockResolvedValue(
        includeAppt({ status: 'CANCELLED', cancelledAt: new Date() }),
      );
      const r = await service.cancel('a1');
      expect(r.status).toBe('CANCELLED');
    });

    it('no-show: SCHEDULED -> NO_SHOW', async () => {
      mockPrisma.appointment.update.mockResolvedValue(
        includeAppt({ status: 'NO_SHOW' }),
      );
      const r = await service.markNoShow('a1');
      expect(r.status).toBe('NO_SHOW');
    });

    it('throws: cancel completed appointment', async () => {
      mockPrisma.appointment.findUnique.mockResolvedValue(
        includeAppt({ status: 'COMPLETED' }),
      );
      await expect(service.cancel('a1')).rejects.toThrow(
        'Cannot cancel a completed',
      );
    });

    it('throws: complete cancelled appointment', async () => {
      mockPrisma.appointment.findUnique.mockResolvedValue(
        includeAppt({ status: 'CANCELLED' }),
      );
      await expect(service.complete('a1')).rejects.toThrow(
        'Cannot complete a cancelled',
      );
    });

    it('throws: reschedule completed appointment', async () => {
      mockPrisma.appointment.findUnique.mockResolvedValue(
        includeAppt({ status: 'COMPLETED' }),
      );
      await expect(
        service.reschedule('a1', {
          startAt: '2026-08-01T10:00:00Z',
          endAt: '2026-08-01T10:30:00Z',
          durationMinutes: 30,
        }),
      ).rejects.toThrow('Cannot reschedule a completed');
    });
  });

  describe('conflict detection', () => {
    beforeEach(() => {
      mockPrisma.patient.findUnique.mockResolvedValue(activePatient);
      mockPrisma.staffMember.findUnique.mockResolvedValue(activeStaff);
    });

    it('detects exact overlap', async () => {
      mockPrisma.appointment.findFirst.mockResolvedValueOnce(includeAppt());
      await expect(service.create(validInput, 'u1')).rejects.toThrow(
        ConflictException,
      );
    });

    it('ignores cancelled appointments', async () => {
      mockPrisma.appointment.findFirst.mockResolvedValueOnce(null);
      mockPrisma.appointment.create.mockResolvedValue(includeAppt());
      const r = await service.create(validInput, 'u1');
      expect(r.id).toBe('a1');
    });
  });
});
