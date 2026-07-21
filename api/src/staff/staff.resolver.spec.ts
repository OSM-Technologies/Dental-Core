import { Test, TestingModule } from '@nestjs/testing';
import { StaffResolver } from './staff.resolver';
import { StaffService } from './staff.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  CreateStaffInput,
  UpdateStaffInput,
  StaffStatus,
} from './dto/staff.input';
import { StaffPayload } from './dto/staff.payload';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const mockMember: StaffPayload = {
  id: 's1',
  userId: 'u1',
  userName: 'Marcus Chen',
  userEmail: 'marcus@dc.com',
  role: 'SENIOR_DENTIST',
  specialty: 'ORTHODONTIST',
  status: 'ACTIVE',
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockService = {
  findAll: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};

describe('StaffResolver', () => {
  let resolver: StaffResolver;
  let service: typeof mockService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StaffResolver,
        { provide: StaffService, useValue: mockService },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: jest.fn().mockReturnValue(true) })
      .compile();

    resolver = module.get<StaffResolver>(StaffResolver);
    service = module.get(StaffService);
  });

  describe('staff', () => {
    it('returns all staff', async () => {
      service.findAll.mockResolvedValue([mockMember]);
      const result = await resolver.staff();
      expect(result).toHaveLength(1);
      expect(result[0].userName).toBe('Marcus Chen');
    });

    it('passes filters to service', async () => {
      service.findAll.mockResolvedValue([]);
      await resolver.staff('ACTIVE', 'DENTIST', 'Marcus');
      expect(service.findAll).toHaveBeenCalledWith({
        status: 'ACTIVE',
        role: 'DENTIST',
        search: 'Marcus',
      });
    });

    it('returns empty array when no staff', async () => {
      service.findAll.mockResolvedValue([]);
      const result = await resolver.staff();
      expect(result).toHaveLength(0);
    });
  });

  describe('staffMember', () => {
    it('returns a single member', async () => {
      service.findOne.mockResolvedValue(mockMember);
      const result = await resolver.staffMember('s1');
      expect(result.id).toBe('s1');
    });

    it('propagates not found', async () => {
      service.findOne.mockRejectedValue(new Error('Staff member not found'));
      await expect(resolver.staffMember('bad-id')).rejects.toThrow(
        'Staff member not found',
      );
    });
  });

  describe('createStaffMember', () => {
    it('creates a staff member', async () => {
      const input: CreateStaffInput = {
        userId: 'u1',
        role: 'DENTIST',
        specialty: 'ORTHODONTIST',
      };
      service.create.mockResolvedValue(mockMember);
      const result = await resolver.createStaffMember(input);
      expect(result.specialty).toBe('ORTHODONTIST');
    });

    it('propagates conflict on duplicate', async () => {
      service.create.mockRejectedValue(
        new Error('User is already a staff member'),
      );
      await expect(
        resolver.createStaffMember({ userId: 'u1', role: 'X' }),
      ).rejects.toThrow('User is already a staff member');
    });
  });

  describe('updateStaffMember', () => {
    it('updates role and status', async () => {
      const input: UpdateStaffInput = {
        role: 'HYGIENIST',
        status: StaffStatus.ON_LEAVE,
      };
      service.update.mockResolvedValue({
        ...mockMember,
        role: 'HYGIENIST',
        status: 'ON_LEAVE',
      });
      const result = await resolver.updateStaffMember('s1', input);
      expect(result.role).toBe('HYGIENIST');
      expect(result.status).toBe('ON_LEAVE');
    });
  });

  describe('removeStaffMember', () => {
    it('deactivates and returns true', async () => {
      service.remove.mockResolvedValue(true);
      const result = await resolver.removeStaffMember('s1');
      expect(result).toBe(true);
    });
  });
});
