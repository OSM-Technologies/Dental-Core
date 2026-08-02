import { Test, TestingModule } from '@nestjs/testing';
import { DashboardResolver } from './dashboard.resolver';
import { isoDaysFromNow } from '../../test/helpers/dates';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { DashboardFilterInput } from './dto/dashboard.input';
import { DashboardSummary } from './dto/dashboard.payload';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const mockSummary: DashboardSummary = {
  totalPatients: 50,
  newPatients: 5,
  todayAppointments: 8,
  upcomingAppointmentsCount: 3,
  completedAppointments: 20,
  cancelledAppointments: 2,
  estimatedRevenue: 5000,
  confirmedRevenue: 4200,
  dentistOccupancy: [
    {
      staffId: 's1',
      staffName: 'Dr. Smith',
      occupancyPercent: 75,
      occupiedMinutes: 450,
      availableMinutes: 600,
    },
  ],
  mostUsedTreatments: [
    { treatmentId: 't1', treatmentName: 'Cleaning', count: 10, revenue: 1200 },
  ],
  upcomingAppointments: [
    {
      id: 'a1',
      patientId: 'p1',
      patientName: 'Elena',
      staffName: 'Dr. Smith',
      startAt: new Date(),
      endAt: new Date(),
      status: 'SCHEDULED',
    },
  ],
};

const mockService = {
  getSummary: jest.fn(),
};

const mockUser = {
  sub: 'u1',
  email: 'user@test.com',
  roles: ['ADMIN'],
  permissions: ['dashboard.read', 'dashboard.revenue.read'],
  clinicId: 'clinic-1',
};

describe('DashboardResolver', () => {
  let resolver: DashboardResolver;
  let service: typeof mockService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardResolver,
        { provide: DashboardService, useValue: mockService },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: jest.fn().mockReturnValue(true) })
      .compile();

    resolver = module.get<DashboardResolver>(DashboardResolver);
    service = module.get(DashboardService);
  });

  describe('dashboardSummary', () => {
    it('returns dashboard summary', async () => {
      service.getSummary.mockResolvedValue(mockSummary);
      const input: DashboardFilterInput = {
        startDate: isoDaysFromNow(1),
        endDate: isoDaysFromNow(30),
      };
      const result = await resolver.dashboardSummary(input, mockUser);
      expect(result.totalPatients).toBe(50);
      expect(result.estimatedRevenue).toBe(5000);
    });

    it('passes filter input to service', async () => {
      service.getSummary.mockResolvedValue(mockSummary);
      const input: DashboardFilterInput = {
        startDate: isoDaysFromNow(1),
        endDate: isoDaysFromNow(30),
        professionalId: 'prof-1',
      };
      await resolver.dashboardSummary(input, mockUser);
      expect(service.getSummary).toHaveBeenCalledWith(input, 'clinic-1');
    });

    it('returns empty summary', async () => {
      const emptySummary: DashboardSummary = {
        ...mockSummary,
        totalPatients: 0,
        newPatients: 0,
        estimatedRevenue: 0,
        dentistOccupancy: [],
        mostUsedTreatments: [],
        upcomingAppointments: [],
      };
      service.getSummary.mockResolvedValue(emptySummary);
      const result = await resolver.dashboardSummary({
        startDate: isoDaysFromNow(1),
        endDate: isoDaysFromNow(30),
      }, mockUser);
      expect(result.totalPatients).toBe(0);
    });
  });
});
