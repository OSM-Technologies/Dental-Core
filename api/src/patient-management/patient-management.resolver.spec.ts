import { Test, TestingModule } from '@nestjs/testing';
import { PatientManagementResolver } from './patient-management.resolver';
import { PatientManagementService } from './patient-management.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  CreatePatientInput,
  UpdatePatientInput,
  PatientFilterInput,
} from './dto/patient.input';
import { PatientPayload, PatientPagePayload } from './dto/patient.payload';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const mockPatient: PatientPayload = {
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
};

const mockPage: PatientPagePayload = {
  items: [mockPatient],
  total: 1,
  skip: 0,
  take: 20,
};

const mockService = {
  findAll: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  deactivate: jest.fn(),
  reactivate: jest.fn(),
};

const mockUser = {
  sub: 'user-1',
  email: 'user@test.com',
  roles: ['RECEPTIONIST'],
  permissions: ['patient.read'],
  clinicId: 'clinic-1',
};

describe('PatientManagementResolver', () => {
  let resolver: PatientManagementResolver;
  let service: typeof mockService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PatientManagementResolver,
        { provide: PatientManagementService, useValue: mockService },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: jest.fn().mockReturnValue(true) })
      .compile();

    resolver = module.get<PatientManagementResolver>(PatientManagementResolver);
    service = module.get(PatientManagementService);
  });

  describe('patients', () => {
    it('returns paginated patients', async () => {
      service.findAll.mockResolvedValue(mockPage);
      const result = await resolver.patients(mockUser);
      expect(result.items).toHaveLength(1);
      expect(result.total).toBe(1);
    });

    it('passes filter and pagination to service', async () => {
      service.findAll.mockResolvedValue({ ...mockPage, items: [] });
      const filter: PatientFilterInput = { search: 'Elena', isActive: true };
      await resolver.patients(mockUser, filter, 10, 50);
      expect(service.findAll).toHaveBeenCalledWith('clinic-1', filter, 10, 50);
    });

    it('returns empty page when no results', async () => {
      service.findAll.mockResolvedValue({
        items: [],
        total: 0,
        skip: 0,
        take: 20,
      });
      const result = await resolver.patients(mockUser);
      expect(result.items).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  describe('patientById', () => {
    it('returns a single patient', async () => {
      service.findOne.mockResolvedValue(mockPatient);
      const result = await resolver.patientById(mockUser, 'p1');
      expect(result.id).toBe('p1');
    });

    it('propagates not found error', async () => {
      service.findOne.mockRejectedValue(new Error('Patient not found'));
      await expect(resolver.patientById(mockUser, 'bad')).rejects.toThrow(
        'Patient not found',
      );
    });
  });

  describe('createPatient', () => {
    it('creates a patient', async () => {
      const input: CreatePatientInput = {
        firstName: 'Elena',
        lastName: 'Rodriguez',
        phone: '+525551234567',
        dateOfBirth: '1990-05-15',
        emergencyContactName: 'Carlos',
        emergencyContactPhone: '+525559876543',
      };
      service.create.mockResolvedValue(mockPatient);
      const result = await resolver.createPatient(mockUser, input);
      expect(result.firstName).toBe('Elena');
    });

    it('propagates duplicate email error', async () => {
      service.create.mockRejectedValue(
        new Error('A patient with this email already exists'),
      );
      const input: CreatePatientInput = {
        firstName: 'Elena',
        lastName: 'Rodriguez',
        email: 'elena@test.com',
        phone: '+525551234567',
        dateOfBirth: '1990-05-15',
        emergencyContactName: 'Carlos',
        emergencyContactPhone: '+525559876543',
      };
      await expect(resolver.createPatient(mockUser, input)).rejects.toThrow(
        'A patient with this email already exists',
      );
    });
  });

  describe('updatePatient', () => {
    it('updates a patient', async () => {
      const input: UpdatePatientInput = { firstName: 'Elena Maria' };
      service.update.mockResolvedValue({
        ...mockPatient,
        firstName: 'Elena Maria',
      });
      const result = await resolver.updatePatient(mockUser, 'p1', input);
      expect(result.firstName).toBe('Elena Maria');
    });

    it('propagates deactivated patient error', async () => {
      service.update.mockRejectedValue(
        new Error('Cannot update a deactivated patient'),
      );
      await expect(resolver.updatePatient(mockUser, 'p1', {})).rejects.toThrow(
        'Cannot update a deactivated patient',
      );
    });
  });

  describe('deactivatePatient', () => {
    it('deactivates a patient', async () => {
      service.deactivate.mockResolvedValue({ ...mockPatient, isActive: false });
      const result = await resolver.deactivatePatient(mockUser, 'p1');
      expect(result.isActive).toBe(false);
    });

    it('propagates not found error', async () => {
      service.deactivate.mockRejectedValue(new Error('Patient not found'));
      await expect(resolver.deactivatePatient(mockUser, 'bad')).rejects.toThrow(
        'Patient not found',
      );
    });
  });

  describe('reactivatePatient', () => {
    it('reactivates a patient', async () => {
      service.reactivate.mockResolvedValue({ ...mockPatient, isActive: true });
      const result = await resolver.reactivatePatient(mockUser, 'p1');
      expect(result.isActive).toBe(true);
    });

    it('propagates not found error', async () => {
      service.reactivate.mockRejectedValue(new Error('Patient not found'));
      await expect(resolver.reactivatePatient(mockUser, 'bad')).rejects.toThrow(
        'Patient not found',
      );
    });
  });
});
