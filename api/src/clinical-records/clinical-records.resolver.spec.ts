import { Test, TestingModule } from '@nestjs/testing';
import { ClinicalRecordsResolver } from './clinical-records.resolver';
import { ClinicalRecordsService } from './clinical-records.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import {
  CreateClinicalRecordInput,
  MedicalHistoryInput,
  AllergyInput,
  MedicationInput,
  UpdateToothInput,
} from './dto/clinical-record.input';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const mockSvc = () => ({
  findByPatientId: jest.fn(),
  getPatientSummary: jest.fn(),
  create: jest.fn(),
  updateRecord: jest.fn(),
  listHistory: jest.fn(),
  addHistory: jest.fn(),
  updateHistory: jest.fn(),
  archiveHistory: jest.fn(),
  listAllergies: jest.fn(),
  addAllergy: jest.fn(),
  updateAllergy: jest.fn(),
  archiveAllergy: jest.fn(),
  listMedications: jest.fn(),
  addMedication: jest.fn(),
  updateMedication: jest.fn(),
  endMedication: jest.fn(),
  archiveMedication: jest.fn(),
  getOdontogram: jest.fn(),
  updateTooth: jest.fn(),
  listDiagnoses: jest.fn(),
  createDiagnosis: jest.fn(),
  updateDiagnosis: jest.fn(),
  archiveDiagnosis: jest.fn(),
  listNotes: jest.fn(),
  createNote: jest.fn(),
  updateNote: jest.fn(),
  finalizeNote: jest.fn(),
  amendNote: jest.fn(),
  archiveNote: jest.fn(),
  findNoteById: jest.fn(),
  getTimeline: jest.fn(),
});

describe('ClinicalRecordsResolver', () => {
  let resolver: ClinicalRecordsResolver;
  let s: ReturnType<typeof mockSvc>;

  beforeEach(async () => {
    jest.clearAllMocks();
    const mod: TestingModule = await Test.createTestingModule({
      providers: [
        ClinicalRecordsResolver,
        { provide: ClinicalRecordsService, useFactory: mockSvc },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();
    resolver = mod.get(ClinicalRecordsResolver);
    s = mod.get(ClinicalRecordsService);
  });

  it('clinicalRecordByPatientId delegates', async () => {
    s.findByPatientId.mockResolvedValue({
      id: 'cr1',
      patientId: 'p1',
      status: 'ACTIVE',
      createdById: 'u1',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const r = await resolver.clinicalRecordByPatientId('p1');
    expect(s.findByPatientId).toHaveBeenCalledWith('p1');
    expect(r.id).toBe('cr1');
  });

  it('returns null when the patient does not have a clinical record', async () => {
    s.findByPatientId.mockResolvedValue(null);

    await expect(
      resolver.clinicalRecordByPatientId('p1'),
    ).resolves.toBeNull();
  });

  it('patientClinicalSummary delegates', async () => {
    s.getPatientSummary.mockResolvedValue({
      patientId: 'p1',
      patientName: 'Test',
    });
    const r = await resolver.patientClinicalSummary('p1');
    expect(s.getPatientSummary).toHaveBeenCalledWith('p1');
    expect(r.patientName).toBe('Test');
  });

  it('createClinicalRecord delegates with current user', async () => {
    s.create.mockResolvedValue({} as any);
    const input: CreateClinicalRecordInput = { patientId: 'p1' };
    resolver.createClinicalRecord(input, {
      sub: 'u1',
      email: 'a@b.com',
      roles: [],
      permissions: [],
    });
    expect(s.create).toHaveBeenCalledWith(input, 'u1');
  });

  it('addAllergy delegates with current user', async () => {
    s.addAllergy.mockResolvedValue({} as any);
    const input: AllergyInput = {
      clinicalRecordId: 'cr1',
      allergen: 'Penicillin',
    };
    resolver.addPatientAllergy(input, {
      sub: 'u1',
      email: '',
      roles: [],
      permissions: [],
    });
    expect(s.addAllergy).toHaveBeenCalledWith(input, 'u1');
  });

  it('addMedication delegates with current user', async () => {
    s.addMedication.mockResolvedValue({} as any);
    const input: MedicationInput = { clinicalRecordId: 'cr1', name: 'Test' };
    resolver.addPatientMedication(input, {
      sub: 'u1',
      email: '',
      roles: [],
      permissions: [],
    });
    expect(s.addMedication).toHaveBeenCalledWith(input, 'u1');
  });

  it('addHistory delegates with current user', async () => {
    s.addHistory.mockResolvedValue({} as any);
    const input: MedicalHistoryInput = {
      clinicalRecordId: 'cr1',
      condition: 'Test',
    };
    resolver.addMedicalHistoryEntry(input, {
      sub: 'u1',
      email: '',
      roles: [],
      permissions: [],
    });
    expect(s.addHistory).toHaveBeenCalledWith(input, 'u1');
  });

  it('listAllergies delegates', async () => {
    s.listAllergies.mockResolvedValue([
      {
        id: 'a1',
        clinicalRecordId: 'cr1',
        allergen: 'P',
        severity: 'MILD',
        isActive: true,
        createdById: 'u1',
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any,
    ]);
    const r = await resolver.allergiesByPatient('cr1');
    expect(r).toHaveLength(1);
  });

  it('listMedications delegates', async () => {
    s.listMedications.mockResolvedValue([
      {
        id: 'm1',
        clinicalRecordId: 'cr1',
        name: 'T',
        isActive: true,
        createdById: 'u1',
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any,
    ]);
    const r = await resolver.medicationsByPatient('cr1');
    expect(r).toHaveLength(1);
  });
});
