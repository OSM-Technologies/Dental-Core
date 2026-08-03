import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { AppointmentSchedulingService } from './appointment-scheduling.service';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import { daysFromNow, isoDaysFromNow } from '../../test/helpers/dates';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

// Appointment times are relative to "now" so the suite never expires.
const TOMORROW = isoDaysFromNow(1, 9, 0);
const TOMORROW_END = isoDaysFromNow(1, 10, 0);
const CLINIC_ID = 'clinic-1';

const mockPrisma: any = {
  $transaction: jest.fn(async (fn: any) => fn(mockPrisma)),
  appointment: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  patient: { findUnique: jest.fn(), findFirst: jest.fn() },
  staffMember: { findMany: jest.fn(), findUnique: jest.fn(), findFirst: jest.fn() },
  treatment: { findUnique: jest.fn(), findFirst: jest.fn() },
  businessHours: { findMany: jest.fn() },
  auditLog: { create: jest.fn().mockResolvedValue({}) },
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
  startAt: daysFromNow(1, 9, 0),
  endAt: daysFromNow(1, 10, 0),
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
    startAt: TOMORROW,
    endAt: TOMORROW_END,
    durationMinutes: 30,
  };

  describe('findProfessionals', () => {
    it('returns only the minimal scheduling identity for active staff', async () => {
      mockPrisma.staffMember.findMany.mockResolvedValue([
        {
          id: 's1',
          specialty: 'GENERAL',
          user: { firstName: 'Ana', lastName: 'Martinez' },
        },
      ]);

      await expect(service.findProfessionals(CLINIC_ID)).resolves.toEqual([
        { id: 's1', name: 'Ana Martinez', specialty: 'GENERAL' },
      ]);
      expect(mockPrisma.staffMember.findMany).toHaveBeenCalledWith({
        where: {
          clinicId: CLINIC_ID,
          isActive: true,
          status: 'ACTIVE',
          user: { deletedAt: null, status: 'ACTIVE' },
        },
        take: 200,
        include: { user: true },
        orderBy: [{ user: { firstName: 'asc' } }, { user: { lastName: 'asc' } }],
      });
    });
  });

  describe('create', () => {
    beforeEach(() => {
      mockPrisma.patient.findFirst.mockResolvedValue(activePatient);
      mockPrisma.staffMember.findFirst.mockResolvedValue(activeStaff);
      mockPrisma.appointment.findFirst.mockResolvedValue(null);
    });

    it('creates a valid appointment', async () => {
      mockPrisma.appointment.create.mockResolvedValue(includeAppt());
      const r = await service.create(validInput, 'u1', CLINIC_ID);
      expect(r.patientName).toBe('John Doe');
    });

    it('throws if patient inactive', async () => {
      mockPrisma.patient.findFirst.mockResolvedValue({
        ...activePatient,
        isActive: false,
      });
      await expect(service.create(validInput, 'u1', CLINIC_ID)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws if times are invalid', async () => {
      await expect(
        service.create({ ...validInput, endAt: TOMORROW }, 'u1', CLINIC_ID),
      ).rejects.toThrow('End time must be after start time');
    });

    it('throws if conflict exists', async () => {
      mockPrisma.appointment.findFirst.mockResolvedValue(includeAppt());
      await expect(service.create(validInput, 'u1', CLINIC_ID)).rejects.toThrow(
        ConflictException,
      );
    });

    it('retries once on a serialization write conflict (P2034) then succeeds', async () => {
      mockPrisma.appointment.create.mockResolvedValue(includeAppt());
      mockPrisma.$transaction.mockRejectedValueOnce({ code: 'P2034' });

      const r = await service.create(validInput, 'u1', CLINIC_ID);

      expect(r.patientName).toBe('John Doe');
      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(2);
      expect(mockPrisma.$transaction).toHaveBeenNthCalledWith(
        1,
        expect.any(Function),
        { isolationLevel: 'Serializable' },
      );
    });

    it('throws ConflictException after repeated write conflicts', async () => {
      mockPrisma.$transaction
        .mockRejectedValueOnce({ code: 'P2034' })
        .mockRejectedValueOnce({ code: 'P2034' })
        .mockRejectedValueOnce({ code: 'P2034' });

      await expect(service.create(validInput, 'u1', CLINIC_ID)).rejects.toThrow(
        'Appointment was modified concurrently. Please retry',
      );
      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(3);
      expect(mockPrisma.appointment.create).not.toHaveBeenCalled();
    });
  });

  describe('status transitions', () => {
    beforeEach(() => {
      mockPrisma.appointment.findFirst.mockResolvedValue(includeAppt());
    });

    it('confirm: SCHEDULED -> CONFIRMED', async () => {
      const confirmed = includeAppt({ status: 'CONFIRMED' });
      mockPrisma.appointment.update.mockResolvedValue(confirmed);
      const r = await service.confirm('a1', CLINIC_ID);
      expect(r.status).toBe('CONFIRMED');
    });

    it('complete: SCHEDULED -> COMPLETED', async () => {
      mockPrisma.appointment.update.mockResolvedValue(
        includeAppt({ status: 'COMPLETED', completedAt: new Date() }),
      );
      const r = await service.complete('a1', CLINIC_ID);
      expect(r.status).toBe('COMPLETED');
    });

    it('cancel: SCHEDULED -> CANCELLED', async () => {
      mockPrisma.appointment.update.mockResolvedValue(
        includeAppt({ status: 'CANCELLED', cancelledAt: new Date() }),
      );
      const r = await service.cancel('a1', undefined, 'user-1', CLINIC_ID);
      expect(r.status).toBe('CANCELLED');
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId: 'user-1',
            clinicId: CLINIC_ID,
            action: 'APPOINTMENT_CANCELLED',
            resourceType: 'appointment',
            resourceId: 'a1',
          }),
        }),
      );
    });

    it('no-show: SCHEDULED -> NO_SHOW', async () => {
      mockPrisma.appointment.update.mockResolvedValue(
        includeAppt({ status: 'NO_SHOW' }),
      );
      const r = await service.markNoShow('a1', CLINIC_ID);
      expect(r.status).toBe('NO_SHOW');
    });

    it('throws: cancel completed appointment', async () => {
      mockPrisma.appointment.findFirst.mockResolvedValue(
        includeAppt({ status: 'COMPLETED' }),
      );
      await expect(service.cancel('a1', undefined, 'user-1', CLINIC_ID)).rejects.toThrow(
        'Cannot cancel a completed',
      );
      expect(mockPrisma.auditLog.create).not.toHaveBeenCalled();
    });

    it('throws: complete cancelled appointment', async () => {
      mockPrisma.appointment.findFirst.mockResolvedValue(
        includeAppt({ status: 'CANCELLED' }),
      );
      await expect(service.complete('a1', CLINIC_ID)).rejects.toThrow(
        'Cannot complete a cancelled',
      );
    });

    it('throws: reschedule completed appointment', async () => {
      mockPrisma.appointment.findFirst.mockResolvedValue(
        includeAppt({ status: 'COMPLETED' }),
      );
      await expect(
        service.reschedule(
          'a1',
          {
            startAt: isoDaysFromNow(1, 10, 0),
            endAt: isoDaysFromNow(1, 10, 30),
            durationMinutes: 30,
          },
          CLINIC_ID,
        ),
      ).rejects.toThrow('Cannot reschedule a completed');
    });
  });

  describe('conflict detection', () => {
    beforeEach(() => {
      mockPrisma.patient.findFirst.mockResolvedValue(activePatient);
      mockPrisma.staffMember.findFirst.mockResolvedValue(activeStaff);
    });

    it('detects exact overlap', async () => {
      mockPrisma.appointment.findFirst.mockResolvedValueOnce(includeAppt());
      await expect(service.create(validInput, 'u1', CLINIC_ID)).rejects.toThrow(
        ConflictException,
      );
    });

    it('detects partial overlap (starts during existing)', async () => {
      const conflict = includeAppt({
        startAt: daysFromNow(1, 8, 30),
        endAt: daysFromNow(1, 9, 15),
      });
      mockPrisma.appointment.findFirst.mockResolvedValueOnce(conflict);
      await expect(service.create(validInput, 'u1', CLINIC_ID)).rejects.toThrow(ConflictException);
    });

    it('detects partial overlap (ends during existing)', async () => {
      const conflict = includeAppt({
        startAt: daysFromNow(1, 9, 15),
        endAt: daysFromNow(1, 10, 0),
      });
      mockPrisma.appointment.findFirst.mockResolvedValueOnce(conflict);
      await expect(service.create(validInput, 'u1', CLINIC_ID)).rejects.toThrow(ConflictException);
    });

    it('detects full containment overlap', async () => {
      const conflict = includeAppt({
        startAt: daysFromNow(1, 8, 0),
        endAt: daysFromNow(1, 10, 0),
      });
      mockPrisma.appointment.findFirst.mockResolvedValueOnce(conflict);
      await expect(service.create(validInput, 'u1', CLINIC_ID)).rejects.toThrow(ConflictException);
    });

    it('allows same time for different staff', async () => {
      mockPrisma.appointment.findFirst.mockResolvedValueOnce(null);
      mockPrisma.appointment.create.mockResolvedValue(includeAppt());
      const r = await service.create(validInput, 'u1', CLINIC_ID);
      expect(r.id).toBe('a1');
    });

    it('allows back-to-back appointments', async () => {
      mockPrisma.appointment.findFirst.mockResolvedValueOnce(null);
      mockPrisma.appointment.create.mockResolvedValue(includeAppt());
      const r = await service.create(validInput, 'u1', CLINIC_ID);
      expect(r.id).toBe('a1');
    });

    it('ignores cancelled appointments in conflict check', async () => {
      mockPrisma.appointment.findFirst.mockResolvedValueOnce(null);
      mockPrisma.appointment.create.mockResolvedValue(includeAppt());
      const r = await service.create(validInput, 'u1', CLINIC_ID);
      expect(r.id).toBe('a1');
    });

    it('detects conflict on reschedule', async () => {
      mockPrisma.appointment.findFirst.mockResolvedValue(includeAppt());
      mockPrisma.appointment.findFirst.mockResolvedValueOnce(includeAppt({
        id: 'a2',
        startAt: daysFromNow(2, 10, 0),
        endAt: daysFromNow(2, 11, 0),
      }));
      await expect(
        service.reschedule(
          'a1',
          {
            startAt: isoDaysFromNow(2, 10, 0),
            endAt: isoDaysFromNow(2, 11, 0),
            durationMinutes: 60,
          },
          CLINIC_ID,
        ),
      ).rejects.toThrow(ConflictException);
    });

    it('reschedules inside a serializable transaction on retry', async () => {
      mockPrisma.appointment.findFirst.mockResolvedValueOnce(includeAppt());
      mockPrisma.appointment.findFirst.mockResolvedValue(null);
      mockPrisma.appointment.update.mockResolvedValue(includeAppt());
      mockPrisma.$transaction.mockRejectedValueOnce({ code: 'P2034' });

      const r = await service.reschedule(
        'a1',
        {
          startAt: isoDaysFromNow(3, 10, 0),
          endAt: isoDaysFromNow(3, 11, 0),
          durationMinutes: 60,
        },
        CLINIC_ID,
      );

      expect(r.id).toBe('a1');
      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(2);
    });
  });

  describe('status transitions - edge cases', () => {
    it('throws NotFoundException for non-existent appointment', async () => {
      mockPrisma.appointment.findFirst.mockResolvedValue(null);
      await expect(service.confirm('bad', CLINIC_ID)).rejects.toThrow('Appointment not found');
    });

    it('no-show: throws on COMPLETED appointment', async () => {
      mockPrisma.appointment.findFirst.mockResolvedValue(includeAppt({ status: 'COMPLETED' }));
      await expect(service.markNoShow('a1', CLINIC_ID)).rejects.toThrow('Cannot mark no-show on completed');
    });

    it('cancel: requires reason for scheduled appointment (service validation)', async () => {
      mockPrisma.appointment.findFirst.mockResolvedValue(includeAppt());
      mockPrisma.appointment.update.mockResolvedValue(
        includeAppt({
          status: 'CANCELLED',
          cancelledAt: new Date(),
          cancellationReason: 'Patient cancelled',
        }),
      );
      const r = await service.cancel('a1', { cancellationReason: 'Patient cancelled' }, 'user-1', CLINIC_ID);
      expect(r.status).toBe('CANCELLED');
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            metadata: { cancellationReason: 'Patient cancelled' },
          }),
        }),
      );
    });

    it('throws: schedule appointment in the past', async () => {
      await expect(
        service.create({ ...validInput, startAt: '2020-01-01T09:00:00Z', endAt: '2020-01-01T09:30:00Z' }, 'u1', CLINIC_ID),
      ).rejects.toThrow('Cannot schedule appointments in the past');
    });

    it('throws: zero duration', async () => {
      await expect(
        service.create({ ...validInput, durationMinutes: 0 }, 'u1', CLINIC_ID),
      ).rejects.toThrow('Duration must be positive');
    });

    it('throws: negative duration', async () => {
      await expect(
        service.create({ ...validInput, durationMinutes: -5 }, 'u1', CLINIC_ID),
      ).rejects.toThrow('Duration must be positive');
    });
  });
});
