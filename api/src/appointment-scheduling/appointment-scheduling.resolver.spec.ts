import { Test, TestingModule } from '@nestjs/testing';
import { AppointmentSchedulingResolver } from './appointment-scheduling.resolver';
import { daysFromNow, isoDaysFromNow } from '../../test/helpers/dates';
import { AppointmentSchedulingService } from './appointment-scheduling.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  CreateAppointmentInput,
  UpdateAppointmentInput,
  RescheduleAppointmentInput,
  CancelAppointmentInput,
  AppointmentFilterInput,
} from './dto/appointment.input';
import { AppointmentPayload, AvailabilitySlot } from './dto/appointment.payload';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const mockAppointment: AppointmentPayload = {
  id: 'a1',
  patientId: 'p1',
  staffId: 's1',
  treatmentId: 't1',
  startAt: daysFromNow(1, 9, 0),
  endAt: daysFromNow(1, 9, 30),
  durationMinutes: 30,
  status: 'SCHEDULED',
  reason: 'Checkup',
  notes: undefined,
  cancellationReason: undefined,
  createdAt: new Date(),
  updatedAt: new Date(),
  cancelledAt: undefined,
  completedAt: undefined,
  patientName: 'John Doe',
  staffName: 'Dr. Smith',
  treatmentName: 'Cleaning',
};

const mockAvailability: AvailabilitySlot[] = [
  { startAt: isoDaysFromNow(1, 8, 0), endAt: isoDaysFromNow(1, 9, 0) },
  { startAt: isoDaysFromNow(1, 10, 0), endAt: isoDaysFromNow(1, 14, 0) },
];

const mockService = {
  findAll: jest.fn(),
  findOne: jest.fn(),
  findProfessionals: jest.fn(),
  getAvailability: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  reschedule: jest.fn(),
  confirm: jest.fn(),
  complete: jest.fn(),
  cancel: jest.fn(),
  markNoShow: jest.fn(),
};

const mockUser = {
  sub: 'user-1',
  email: 'user@test.com',
  roles: ['DENTIST'],
  permissions: ['appointment.read'],
  clinicId: 'clinic-1',
};

describe('AppointmentSchedulingResolver', () => {
  let resolver: AppointmentSchedulingResolver;

  beforeEach(async () => {
    jest.clearAllMocks();
    const mod: TestingModule = await Test.createTestingModule({
      providers: [
        AppointmentSchedulingResolver,
        { provide: AppointmentSchedulingService, useValue: mockService },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();
    resolver = mod.get(AppointmentSchedulingResolver);
  });

  describe('appointments query', () => {
    it('delegates to service with filter, skip, take', async () => {
      mockService.findAll.mockResolvedValue([mockAppointment]);
      const filter: AppointmentFilterInput = { status: 'SCHEDULED' };
      const result = await resolver.appointments(mockUser, filter, 0, 20);
      expect(mockService.findAll).toHaveBeenCalledWith('clinic-1', filter, 0, 20);
      expect(result).toEqual([mockAppointment]);
    });

    it('delegates with no filter', async () => {
      mockService.findAll.mockResolvedValue([]);
      const result = await resolver.appointments(mockUser);
      expect(mockService.findAll).toHaveBeenCalledWith('clinic-1', undefined, undefined, undefined);
      expect(result).toEqual([]);
    });
  });

  describe('appointmentById query', () => {
    it('delegates to service', async () => {
      mockService.findOne.mockResolvedValue(mockAppointment);
      const result = await resolver.appointmentById(mockUser, 'a1');
      expect(mockService.findOne).toHaveBeenCalledWith('a1', 'clinic-1');
      expect(result).toEqual(mockAppointment);
    });

    it('propagates NotFoundException from service', async () => {
      mockService.findOne.mockRejectedValue(new Error('Appointment not found'));
      await expect(resolver.appointmentById(mockUser, 'bad')).rejects.toThrow('Appointment not found');
    });
  });

  describe('professionalAvailability query', () => {
    it('delegates to service with staffId and date', async () => {
      mockService.getAvailability.mockResolvedValue(mockAvailability);
      const result = await resolver.professionalAvailability(mockUser, 's1', '2026-01-01');
      expect(mockService.getAvailability).toHaveBeenCalledWith('s1', '2026-01-01', 'clinic-1');
      expect(result).toEqual(mockAvailability);
    });
  });

  describe('appointmentProfessionals query', () => {
    it('returns the active professionals exposed by the scheduling service', async () => {
      const professionals = [
        { id: 's1', name: 'Dr. Smith', specialty: 'GENERAL' },
      ];
      mockService.findProfessionals.mockResolvedValue(professionals);

      const result = await resolver.appointmentProfessionals(mockUser);

      expect(mockService.findProfessionals).toHaveBeenCalledWith('clinic-1');
      expect(result).toEqual(professionals);
    });
  });

  describe('createAppointment mutation', () => {
    it('delegates to service with input and userId', async () => {
      mockService.create.mockResolvedValue(mockAppointment);
      const input: CreateAppointmentInput = {
        patientId: 'p1',
        staffId: 's1',
        startAt: isoDaysFromNow(1, 9, 0),
        endAt: isoDaysFromNow(1, 9, 30),
        durationMinutes: 30,
      };
      const result = await resolver.createAppointment(input, mockUser);
      expect(mockService.create).toHaveBeenCalledWith(input, 'user-1', 'clinic-1');
      expect(result).toEqual(mockAppointment);
    });
  });

  describe('updateAppointment mutation', () => {
    it('delegates to service with id and input', async () => {
      mockService.update.mockResolvedValue({ ...mockAppointment, reason: 'Updated' });
      const input: UpdateAppointmentInput = { reason: 'Updated' };
      const result = await resolver.updateAppointment(mockUser, 'a1', input);
      expect(mockService.update).toHaveBeenCalledWith('a1', input, 'clinic-1');
      expect(result.reason).toBe('Updated');
    });
  });

  describe('rescheduleAppointment mutation', () => {
    it('delegates to service with id and new times', async () => {
      const rescheduled = { ...mockAppointment, startAt: daysFromNow(2, 10, 0) };
      mockService.reschedule.mockResolvedValue(rescheduled);
      const input: RescheduleAppointmentInput = {
        startAt: isoDaysFromNow(2, 10, 0),
        endAt: isoDaysFromNow(2, 10, 30),
        durationMinutes: 30,
      };
      const result = await resolver.rescheduleAppointment(mockUser, 'a1', input);
      expect(mockService.reschedule).toHaveBeenCalledWith('a1', input, 'clinic-1');
      expect(result).toEqual(rescheduled);
    });
  });

  describe('confirmAppointment mutation', () => {
    it('delegates to service', async () => {
      mockService.confirm.mockResolvedValue({ ...mockAppointment, status: 'CONFIRMED' });
      const result = await resolver.confirmAppointment(mockUser, 'a1');
      expect(mockService.confirm).toHaveBeenCalledWith('a1', 'clinic-1');
      expect(result.status).toBe('CONFIRMED');
    });
  });

  describe('completeAppointment mutation', () => {
    it('delegates to service', async () => {
      mockService.complete.mockResolvedValue({ ...mockAppointment, status: 'COMPLETED' });
      const result = await resolver.completeAppointment(mockUser, 'a1');
      expect(mockService.complete).toHaveBeenCalledWith('a1', 'clinic-1');
      expect(result.status).toBe('COMPLETED');
    });
  });

  describe('cancelAppointment mutation', () => {
    it('delegates to service with optional reason', async () => {
      mockService.cancel.mockResolvedValue({ ...mockAppointment, status: 'CANCELLED', cancellationReason: 'Patient request' });
      const input: CancelAppointmentInput = { cancellationReason: 'Patient request' };
      const result = await resolver.cancelAppointment(mockUser, 'a1', input);
      expect(mockService.cancel).toHaveBeenCalledWith('a1', input, 'user-1', 'clinic-1');
      expect(result.status).toBe('CANCELLED');
    });

    it('delegates without reason', async () => {
      mockService.cancel.mockResolvedValue({ ...mockAppointment, status: 'CANCELLED' });
      const result = await resolver.cancelAppointment(mockUser, 'a1');
      expect(mockService.cancel).toHaveBeenCalledWith('a1', undefined, 'user-1', 'clinic-1');
      expect(result.status).toBe('CANCELLED');
    });
  });

  describe('markAppointmentNoShow mutation', () => {
    it('delegates to service', async () => {
      mockService.markNoShow.mockResolvedValue({ ...mockAppointment, status: 'NO_SHOW' });
      const result = await resolver.markAppointmentNoShow(mockUser, 'a1');
      expect(mockService.markNoShow).toHaveBeenCalledWith('a1', 'clinic-1');
      expect(result.status).toBe('NO_SHOW');
    });
  });
});
