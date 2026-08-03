import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, BadRequestException } from '@nestjs/common';
import { PatientManagementService } from './patient-management.service';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const mockPatient = {
  id: 'p1',
  firstName: 'Elena',
  lastName: 'Rodriguez',
  email: 'elena@test.com',
  phone: '+525551234567',
  dateOfBirth: new Date('1990-05-15'),
  gender: 'Female',
  address: 'Calle 123',
  allergies: 'Penicillin',
  emergencyContactName: 'Carlos Rodriguez',
  emergencyContactPhone: '+525559876543',
  emergencyContactRelationship: 'Spouse',
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null,
};

const CLINIC_ID = 'clinic-1';
const USER_ID = 'user-1';

const mockPrisma = {
  patient: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    count: jest.fn(),
  },
  auditLog: {
    create: jest.fn().mockResolvedValue({}),
  },
};

describe('PatientManagementService', () => {
  let service: PatientManagementService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PatientManagementService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get(PatientManagementService);
  });

  describe('findAll', () => {
    it('returns paginated patients', async () => {
      mockPrisma.patient.findMany.mockResolvedValue([mockPatient]);
      mockPrisma.patient.count.mockResolvedValue(1);
      const result = await service.findAll(CLINIC_ID, {}, 0, 10);
      expect(result.items).toHaveLength(1);
      expect(result.total).toBe(1);
    });
  });

  describe('findOne', () => {
    it('returns a patient', async () => {
      mockPrisma.patient.findFirst.mockResolvedValue(mockPatient);
      const result = await service.findOne('p1', CLINIC_ID);
      expect(result.firstName).toBe('Elena');
    });

    it('throws if not found', async () => {
      mockPrisma.patient.findFirst.mockResolvedValue(null);
      await expect(service.findOne('x', CLINIC_ID)).rejects.toThrow('Patient not found');
    });
  });

  describe('create', () => {
    const input = {
      firstName: 'Elena',
      lastName: 'Rodriguez',
      phone: '+525551234567',
      dateOfBirth: '1990-05-15',
      emergencyContactName: 'C',
      emergencyContactPhone: '+525559876543',
    };

    it('creates a patient and writes an audit log', async () => {
      mockPrisma.patient.findFirst.mockResolvedValue(null);
      mockPrisma.patient.create.mockResolvedValue(mockPatient);
      const result = await service.create(input, USER_ID, CLINIC_ID);
      expect(result.firstName).toBe('Elena');
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId: USER_ID,
            clinicId: CLINIC_ID,
            action: 'PATIENT_CREATED',
            resourceType: 'patient',
            resourceId: 'p1',
          }),
        }),
      );
    });

    it('throws on duplicate email', async () => {
      mockPrisma.patient.findFirst.mockResolvedValueOnce(mockPatient);
      await expect(
        service.create({ ...input, email: 'elena@test.com' }, USER_ID, CLINIC_ID),
      ).rejects.toThrow(ConflictException);
      expect(mockPrisma.auditLog.create).not.toHaveBeenCalled();
    });

    it('throws on future date of birth', async () => {
      await expect(
        service.create({ ...input, dateOfBirth: '2099-01-01' }, USER_ID, CLINIC_ID),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('update', () => {
    it('updates a patient and writes an audit log with changes', async () => {
      mockPrisma.patient.findFirst.mockResolvedValueOnce(mockPatient);
      mockPrisma.patient.findFirst.mockResolvedValue(null);
      const updated = { ...mockPatient, firstName: 'Elena Maria' };
      mockPrisma.patient.update.mockResolvedValue(updated);
      const result = await service.update('p1', { firstName: 'Elena Maria' }, USER_ID, CLINIC_ID);
      expect(result.firstName).toBe('Elena Maria');
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId: USER_ID,
            clinicId: CLINIC_ID,
            action: 'PATIENT_UPDATED',
            resourceType: 'patient',
            resourceId: 'p1',
            metadata: expect.objectContaining({
              changes: expect.objectContaining({
                before: expect.objectContaining({ firstName: 'Elena' }),
                after: expect.objectContaining({ firstName: 'Elena Maria' }),
              }),
            }),
          }),
        }),
      );
    });

    it('throws if patient is deactivated', async () => {
      const inactive = { ...mockPatient, isActive: false };
      mockPrisma.patient.findFirst.mockResolvedValue(inactive);
      await expect(service.update('p1', { firstName: 'Test' }, USER_ID, CLINIC_ID)).rejects.toThrow(
        'Cannot update a deactivated patient',
      );
      expect(mockPrisma.auditLog.create).not.toHaveBeenCalled();
    });
  });

  describe('deactivate', () => {
    it('sets isActive to false and writes an audit log', async () => {
      mockPrisma.patient.findFirst.mockResolvedValue(mockPatient);
      const deactivated = { ...mockPatient, isActive: false };
      mockPrisma.patient.update.mockResolvedValue(deactivated);
      const result = await service.deactivate('p1', USER_ID, CLINIC_ID);
      expect(result.isActive).toBe(false);
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId: USER_ID,
            clinicId: CLINIC_ID,
            action: 'PATIENT_DEACTIVATED',
            resourceType: 'patient',
            resourceId: 'p1',
            metadata: { isActive: false },
          }),
        }),
      );
    });
  });

  describe('reactivate', () => {
    it('sets isActive to true and writes an audit log', async () => {
      const inactive = { ...mockPatient, isActive: false };
      mockPrisma.patient.findFirst.mockResolvedValue(inactive);
      const reactivated = { ...mockPatient, isActive: true };
      mockPrisma.patient.update.mockResolvedValue(reactivated);
      const result = await service.reactivate('p1', USER_ID, CLINIC_ID);
      expect(result.isActive).toBe(true);
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId: USER_ID,
            clinicId: CLINIC_ID,
            action: 'PATIENT_REACTIVATED',
            resourceType: 'patient',
            resourceId: 'p1',
            metadata: { isActive: true },
          }),
        }),
      );
    });
  });
});
