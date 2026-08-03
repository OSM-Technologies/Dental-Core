import { Test, TestingModule } from '@nestjs/testing';
import {
  ConflictException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { daysFromNow } from '../../test/helpers/dates';
import { ClinicalRecordsService } from './clinical-records.service';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import { AppLogger } from '../shared/logger.service';

const mockLogger = { error: jest.fn(), log: jest.fn(), warn: jest.fn() };

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const CLINIC_ID = 'clinic-1';

const mockPrisma: any = {
  $transaction: jest.fn((operation: (tx: typeof mockPrisma) => unknown) =>
    operation(mockPrisma),
  ),
  clinicalRecord: {
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  patient: { findFirst: jest.fn() },
  medicalHistoryEntry: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  patientAllergy: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  patientMedication: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  odontogram: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
  },
  toothRecord: {
    findMany: jest.fn(),
    create: jest.fn(),
    updateMany: jest.fn(),
  },
  diagnosis: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  clinicalNote: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  appointment: { findUnique: jest.fn(), findMany: jest.fn() },
  auditLog: { create: jest.fn() },
};

describe('ClinicalRecordsService', () => {
  let service: ClinicalRecordsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockPrisma.auditLog.create.mockResolvedValue({});
    const mod: TestingModule = await Test.createTestingModule({
      providers: [
        ClinicalRecordsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: AppLogger, useValue: mockLogger },
      ],
    }).compile();
    service = mod.get(ClinicalRecordsService);
  });

  describe('findByPatientId', () => {
    it('returns clinical record', async () => {
      const mock = {
        id: 'cr1',
        patientId: 'p1',
        status: 'ACTIVE',
        bloodType: 'O+',
        generalNotes: null,
        createdById: 'u1',
        updatedById: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockPrisma.clinicalRecord.findFirst.mockResolvedValue(mock);
      const r = await service.findByPatientId('p1', CLINIC_ID);
      expect(r?.id).toBe('cr1');
    });

    it('returns null if the patient does not have a clinical record', async () => {
      mockPrisma.clinicalRecord.findFirst.mockResolvedValue(null);
      await expect(service.findByPatientId('p1', CLINIC_ID)).resolves.toBeNull();
    });
  });

  describe('create', () => {
    it('creates a clinical record', async () => {
      const patient = { id: 'p1', isActive: true, deletedAt: null };
      mockPrisma.patient.findFirst.mockResolvedValue(patient);
      mockPrisma.clinicalRecord.findFirst.mockResolvedValue(null);
      const record = {
        id: 'cr1',
        patientId: 'p1',
        status: 'ACTIVE',
        bloodType: 'A+',
        generalNotes: null,
        createdById: 'u1',
        updatedById: 'u1',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockPrisma.clinicalRecord.create.mockResolvedValue(record);
      const r = await service.create(
        { patientId: 'p1', bloodType: 'A+', generalNotes: '' },
        'u1',
        CLINIC_ID,
      );
      expect(r.id).toBe('cr1');
    });

    it('throws if patient already has clinical record', async () => {
      mockPrisma.patient.findFirst.mockResolvedValue({
        id: 'p1',
        isActive: true,
        deletedAt: null,
      });
      mockPrisma.clinicalRecord.findFirst.mockResolvedValue({ id: 'cr1' });
      await expect(service.create({ patientId: 'p1' }, 'u1', CLINIC_ID)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('addAllergy', () => {
    it('creates an allergy', async () => {
      mockPrisma.clinicalRecord.findFirst.mockResolvedValue({ id: 'cr1' });
      mockPrisma.patientAllergy.findFirst.mockResolvedValue(null);
      const allergy = {
        id: 'a1',
        clinicalRecordId: 'cr1',
        allergen: 'Penicillin',
        reaction: 'Rash',
        severity: 'SEVERE',
        notes: null,
        isActive: true,
        createdById: 'u1',
        updatedById: 'u1',
        archivedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockPrisma.patientAllergy.create.mockResolvedValue(allergy);
      const r = await service.addAllergy(
        {
          clinicalRecordId: 'cr1',
          allergen: 'Penicillin',
          reaction: 'Rash',
          severity: 'SEVERE',
          notes: '',
        },
        'u1',
        CLINIC_ID,
      );
      expect(r.allergen).toBe('Penicillin');
    });

    it('throws on duplicate active allergy', async () => {
      mockPrisma.clinicalRecord.findFirst.mockResolvedValue({ id: 'cr1' });
      mockPrisma.patientAllergy.findFirst.mockResolvedValue({ id: 'a1' });
      await expect(
        service.addAllergy(
          { clinicalRecordId: 'cr1', allergen: 'Penicillin' },
          'u1',
          CLINIC_ID,
        ),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('addMedication', () => {
    it('creates a medication', async () => {
      mockPrisma.clinicalRecord.findFirst.mockResolvedValue({ id: 'cr1' });
      mockPrisma.patientMedication.findFirst.mockResolvedValue(null);
      const med = {
        id: 'm1',
        clinicalRecordId: 'cr1',
        name: 'Amoxicillin',
        dosage: '500mg',
        frequency: 'TID',
        route: 'Oral',
        startedAt: null,
        endedAt: null,
        prescribedBy: 'Dr. Smith',
        notes: null,
        isActive: true,
        createdById: 'u1',
        updatedById: 'u1',
        archivedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockPrisma.patientMedication.create.mockResolvedValue(med);
      const r = await service.addMedication(
        {
          clinicalRecordId: 'cr1',
          name: 'Amoxicillin',
          dosage: '500mg',
          frequency: 'TID',
          route: 'Oral',
          prescribedBy: 'Dr. Smith',
          notes: '',
        },
        'u1',
        CLINIC_ID,
      );
      expect(r.name).toBe('Amoxicillin');
    });

    it('throws on duplicate active medication', async () => {
      mockPrisma.clinicalRecord.findFirst.mockResolvedValue({ id: 'cr1' });
      mockPrisma.patientMedication.findFirst.mockResolvedValue({ id: 'm1' });
      await expect(
        service.addMedication(
          { clinicalRecordId: 'cr1', name: 'Amoxicillin' },
          'u1',
          CLINIC_ID,
        ),
      ).rejects.toThrow(ConflictException);
    });

    it('throws if endDate before startDate', async () => {
      mockPrisma.clinicalRecord.findFirst.mockResolvedValue({ id: 'cr1' });
      mockPrisma.patientMedication.findFirst.mockResolvedValue(null);
      await expect(
        service.addMedication(
          {
            clinicalRecordId: 'cr1',
            name: 'Test',
            startedAt: daysFromNow(2, 9, 0),
            endedAt: daysFromNow(1, 9, 0),
          },
          'u1',
          CLINIC_ID,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects a medication start date in the future', async () => {
      mockPrisma.clinicalRecord.findFirst.mockResolvedValue({ id: 'cr1' });
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      await expect(
        service.addMedication(
          {
            clinicalRecordId: 'cr1',
            name: 'Amoxicillin',
            startedAt: tomorrow,
          },
          'u1',
          CLINIC_ID,
        ),
      ).rejects.toThrow('Medication start date cannot be in the future');
    });
  });

  describe('archiveAllergy', () => {
    it('archives an allergy', async () => {
      const allergy = {
        id: 'a1',
        clinicalRecordId: 'cr1',
        allergen: 'Penicillin',
        reaction: null,
        severity: 'MILD',
        notes: null,
        isActive: true,
        createdById: 'u1',
        updatedById: null,
        archivedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockPrisma.patientAllergy.findFirst.mockResolvedValue(allergy);
      mockPrisma.patientAllergy.update.mockResolvedValue({
        ...allergy,
        isActive: false,
        archivedAt: new Date(),
        updatedById: 'u1',
      });
      const r = await service.archiveAllergy('a1', 'u1', CLINIC_ID);
      expect(r.isActive).toBe(false);
    });

    it('throws if allergy not found', async () => {
      mockPrisma.patientAllergy.findFirst.mockResolvedValue(null);
      await expect(service.archiveAllergy('bad', 'u1', CLINIC_ID)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('addHistory', () => {
    it('creates history entry', async () => {
      mockPrisma.clinicalRecord.findFirst.mockResolvedValue({ id: 'cr1' });
      const entry = {
        id: 'h1',
        clinicalRecordId: 'cr1',
        condition: 'Diabetes',
        description: null,
        diagnosedAt: null,
        isActive: true,
        createdById: 'u1',
        updatedById: 'u1',
        archivedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockPrisma.medicalHistoryEntry.create.mockResolvedValue(entry);
      const r = await service.addHistory(
        {
          clinicalRecordId: 'cr1',
          condition: 'Diabetes',
          description: '',
          diagnosedAt: undefined,
        },
        'u1',
        CLINIC_ID,
      );
      expect(r.condition).toBe('Diabetes');
    });

    it('rejects a diagnosis date in the future', async () => {
      mockPrisma.clinicalRecord.findFirst.mockResolvedValue({ id: 'cr1' });
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      await expect(
        service.addHistory(
          {
            clinicalRecordId: 'cr1',
            condition: 'Diabetes',
            diagnosedAt: tomorrow,
          },
          'u1',
          CLINIC_ID,
        ),
      ).rejects.toThrow('Diagnosed date cannot be in the future');
    });
  });

  describe('updateRecord', () => {
    it('updates clinical record', async () => {
      mockPrisma.clinicalRecord.findFirst.mockResolvedValue({
        id: 'cr1',
        patientId: 'p1',
        status: 'ACTIVE',
        bloodType: null,
        generalNotes: null,
        createdById: 'u1',
        updatedById: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      mockPrisma.clinicalRecord.update.mockResolvedValue({
        id: 'cr1',
        patientId: 'p1',
        status: 'ACTIVE',
        bloodType: 'O+',
        generalNotes: null,
        createdById: 'u1',
        updatedById: 'u2',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      const r = await service.updateRecord(
        'cr1',
        { bloodType: 'O+', generalNotes: '' },
        'u2',
        CLINIC_ID,
      );
      expect(r.bloodType).toBe('O+');
    });
  });

  describe('updateTooth', () => {
    it('supersedes and creates the current tooth record in one transaction', async () => {
      mockPrisma.clinicalRecord.findFirst.mockResolvedValue({ id: 'cr1' });
      mockPrisma.odontogram.findFirst.mockResolvedValue({ id: 'odontogram-1' });
      mockPrisma.toothRecord.updateMany.mockResolvedValue({ count: 1 });
      mockPrisma.toothRecord.create.mockResolvedValue({
        id: 'tooth-2',
        odontogramId: 'odontogram-1',
        toothNumber: 16,
        condition: 'FILLED',
        notes: null,
        isCurrent: true,
        createdById: 'u1',
        createdAt: new Date(),
      });

      await service.updateTooth(
        'cr1',
        { toothNumber: 16, condition: 'FILLED' },
        'u1',
        CLINIC_ID,
      );

      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
      expect(mockPrisma.toothRecord.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            odontogramId: 'odontogram-1',
            toothNumber: 16,
            isCurrent: true,
          }),
        }),
      );
      expect(mockPrisma.toothRecord.create).toHaveBeenCalledTimes(1);
    });
  });

  describe('listNotes', () => {
    it('excludes archived notes from the patient record', async () => {
      mockPrisma.clinicalNote.findMany.mockResolvedValue([]);

      await service.listNotes('cr1', CLINIC_ID);

      expect(mockPrisma.clinicalNote.findMany).toHaveBeenCalledWith({
        where: {
          clinicalRecordId: 'cr1',
          clinicalRecord: { clinicId: CLINIC_ID },
          status: { not: 'ARCHIVED' },
        },
        orderBy: { createdAt: 'desc' },
      });
    });
  });
});
