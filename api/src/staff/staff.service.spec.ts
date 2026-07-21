import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException } from '@nestjs/common';
import { StaffService } from './staff.service';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const mockPrisma = {
  clinic: { findFirst: jest.fn() },
  staffMember: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
};

const userMarcus = { id: 'u1', firstName: 'Marcus', lastName: 'Chen', email: 'marcus@dc.com' };
const memberMarcus = {
  id: 's1', userId: 'u1', clinicId: 'c1', role: 'SENIOR_DENTIST',
  specialty: 'ORTHODONTIST', status: 'ACTIVE', isActive: true,
  createdAt: new Date(), updatedAt: new Date(), user: userMarcus,
};

describe('StaffService', () => {
  let service: StaffService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [StaffService, { provide: PrismaService, useValue: mockPrisma }],
    }).compile();
    service = module.get(StaffService);
  });

  describe('findAll', () => {
    it('returns all staff with user data', async () => {
      mockPrisma.staffMember.findMany.mockResolvedValue([memberMarcus]);
      const result = await service.findAll();
      expect(result).toHaveLength(1);
      expect(result[0].userName).toBe('Marcus Chen');
      expect(result[0].specialty).toBe('ORTHODONTIST');
    });
  });

  describe('findOne', () => {
    it('returns a staff member', async () => {
      mockPrisma.staffMember.findUnique.mockResolvedValue(memberMarcus);
      const result = await service.findOne('s1');
      expect(result.role).toBe('SENIOR_DENTIST');
    });

    it('throws if not found', async () => {
      mockPrisma.staffMember.findUnique.mockResolvedValue(null);
      await expect(service.findOne('x')).rejects.toThrow('Staff member not found');
    });
  });

  describe('create', () => {
    it('creates a staff member', async () => {
      mockPrisma.staffMember.findUnique.mockResolvedValue(null);
      mockPrisma.clinic.findFirst.mockResolvedValue({ id: 'c1' });
      mockPrisma.staffMember.create.mockResolvedValue(memberMarcus);
      const result = await service.create({ userId: 'u1', role: 'DENTIST', specialty: 'ORTHODONTIST' });
      expect(result.role).toBe('SENIOR_DENTIST');
    });

    it('throws if user is already staff', async () => {
      mockPrisma.staffMember.findUnique.mockResolvedValue(memberMarcus);
      await expect(service.create({ userId: 'u1', role: 'DENTIST' })).rejects.toThrow(ConflictException);
    });
  });

  describe('update', () => {
    it('updates role and status', async () => {
      mockPrisma.staffMember.findUnique.mockResolvedValue(memberMarcus);
      const updated = { ...memberMarcus, role: 'HYGIENIST', status: 'ON_LEAVE', isActive: false };
      mockPrisma.staffMember.update.mockResolvedValue(updated);
      const result = await service.update('s1', { role: 'HYGIENIST', status: 'ON_LEAVE' });
      expect(result.role).toBe('HYGIENIST');
      expect(result.status).toBe('ON_LEAVE');
    });
  });

  describe('remove', () => {
    it('soft-deletes (sets INACTIVE)', async () => {
      await service.remove('s1');
      expect(mockPrisma.staffMember.update).toHaveBeenCalledWith({
        where: { id: 's1' },
        data: { status: 'INACTIVE', isActive: false },
      });
    });
  });
});
