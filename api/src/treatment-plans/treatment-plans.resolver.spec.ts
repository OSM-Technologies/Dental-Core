import { Test, TestingModule } from '@nestjs/testing';
import { TreatmentPlansResolver } from './treatment-plans.resolver';
import { TreatmentPlansService } from './treatment-plans.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const mockSvc = () => ({
  findByPatient: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  addItem: jest.fn(),
  updateItem: jest.fn(),
  archiveItem: jest.fn(),
  approve: jest.fn(),
  start: jest.fn(),
  complete: jest.fn(),
  cancel: jest.fn(),
  completeSession: jest.fn(),
  createSessions: jest.fn(),
});

describe('TreatmentPlansResolver', () => {
  let resolver: TreatmentPlansResolver;
  let s: ReturnType<typeof mockSvc>;

  beforeEach(async () => {
    jest.clearAllMocks();
    const mod: TestingModule = await Test.createTestingModule({
      providers: [
        TreatmentPlansResolver,
        { provide: TreatmentPlansService, useFactory: mockSvc },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();
    resolver = mod.get(TreatmentPlansResolver);
    s = mod.get(TreatmentPlansService);
  });

  it('treatmentPlansByPatient delegates', async () => {
    s.findByPatient.mockResolvedValue({
      items: [],
      total: 0,
      skip: 0,
      take: 20,
    });
    const r = await resolver.treatmentPlansByPatient(
      'p1',
      undefined,
      0,
      20,
      { sub: 'u1', email: '', roles: [], permissions: [], clinicId: 'clinic-1' },
    );
    expect(s.findByPatient).toHaveBeenCalledWith('clinic-1', 'p1', undefined, 0, 20);
    expect(r.total).toBe(0);
  });

  it('createTreatmentPlan delegates with user', async () => {
    s.create.mockResolvedValue({} as any);
    resolver.createTreatmentPlan(
      { patientId: 'p1', title: 'Plan' },
      { sub: 'u1', email: '', roles: [], permissions: [], clinicId: 'clinic-1' },
    );
    expect(s.create).toHaveBeenCalledWith(
      { patientId: 'p1', title: 'Plan' },
      'u1',
      'clinic-1',
    );
  });

  it('findById delegates', async () => {
    s.findById.mockResolvedValue({
      id: 'tp1',
      patientId: 'p1',
      title: 'Test',
      status: 'DRAFT',
      items: [],
      sessions: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      totalAmount: 0,
      subtotal: 0,
      discountAmount: 0,
      progressPercentage: 0,
      createdById: 'u1',
      clinicalRecordId: null,
      description: null,
      archivedAt: null,
      updatedById: null,
    } as any);
    const r = await resolver.treatmentPlanById('tp1', { sub: 'u1', email: '', roles: [], permissions: [], clinicId: 'clinic-1' });
    expect(r.id).toBe('tp1');
  });
});
