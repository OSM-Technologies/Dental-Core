import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException } from '@nestjs/common';
import { StaffService } from './staff.service';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import { StaffStatus } from './dto/staff.input';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const mockPrisma = {
  clinic: { findFirst: jest.fn() },
  role: { findUnique: jest.fn() },
  user: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
  staffMember: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  credential: { upsert: jest.fn() },
  session: { updateMany: jest.fn() },
  auditLog: {
    create: jest.fn().mockResolvedValue({}),
    createMany: jest.fn().mockResolvedValue({}),
  },
  $transaction: jest.fn((callback) => callback(mockPrisma)),
};

const userMarcus = {
  id: 'u1',
  firstName: 'Marcus',
  lastName: 'Chen',
  email: 'marcus@dc.com',
};
const memberMarcus = {
  id: 's1',
  userId: 'u1',
  clinicId: 'c1',
  role: 'SENIOR_DENTIST',
  specialty: 'ORTHODONTIST',
  status: 'ACTIVE',
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  user: userMarcus,
};

describe('StaffService', () => {
  let service: StaffService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StaffService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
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
      await expect(service.findOne('x')).rejects.toThrow(
        'Staff member not found',
      );
    });
  });

  describe('create', () => {
    it('creates a staff member', async () => {
      mockPrisma.staffMember.findUnique.mockResolvedValue(null);
      mockPrisma.clinic.findFirst.mockResolvedValue({ id: 'c1' });
      mockPrisma.staffMember.create.mockResolvedValue(memberMarcus);
      const result = await service.create({
        userId: 'u1',
        role: 'DENTIST',
        specialty: 'ORTHODONTIST',
      });
      expect(result.role).toBe('SENIOR_DENTIST');
    });

    it('throws if user is already staff', async () => {
      mockPrisma.staffMember.findUnique.mockResolvedValue(memberMarcus);
      await expect(
        service.create({ userId: 'u1', role: 'DENTIST' }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('update', () => {
    it('updates role and status', async () => {
      mockPrisma.staffMember.findUnique.mockResolvedValue(memberMarcus);
      const updated = {
        ...memberMarcus,
        role: 'HYGIENIST',
        status: 'ON_LEAVE',
        isActive: false,
      };
      mockPrisma.staffMember.update.mockResolvedValue(updated);
      const result = await service.update('s1', {
        role: 'HYGIENIST',
        status: StaffStatus.ON_LEAVE,
      });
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

  describe('findAll with filters', () => {
    it('filters by status', async () => {
      mockPrisma.staffMember.findMany.mockResolvedValue([]);
      await service.findAll({ status: 'ACTIVE' });
      expect(mockPrisma.staffMember.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: 'ACTIVE' }),
        }),
      );
    });

    it('filters by role', async () => {
      mockPrisma.staffMember.findMany.mockResolvedValue([]);
      await service.findAll({ role: 'DENTIST' });
      expect(mockPrisma.staffMember.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            role: { contains: 'DENTIST', mode: 'insensitive' },
          }),
        }),
      );
    });

    it('filters by search term', async () => {
      mockPrisma.staffMember.findMany.mockResolvedValue([]);
      await service.findAll({ search: 'Marcus' });
      expect(mockPrisma.staffMember.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            user: expect.objectContaining({
              OR: expect.arrayContaining([
                { firstName: { contains: 'Marcus', mode: 'insensitive' } },
                { lastName: { contains: 'Marcus', mode: 'insensitive' } },
                { email: { contains: 'Marcus', mode: 'insensitive' } },
              ]),
            }),
          }),
        }),
      );
    });

    it('returns empty array when no staff match filters', async () => {
      mockPrisma.staffMember.findMany.mockResolvedValue([]);
      const result = await service.findAll({ status: 'ON_LEAVE' });
      expect(result).toHaveLength(0);
    });
  });

  describe('create edge cases', () => {
    it('throws if clinic not configured', async () => {
      mockPrisma.staffMember.findUnique.mockResolvedValue(null);
      mockPrisma.clinic.findFirst.mockResolvedValue(null);
      await expect(
        service.create({ userId: 'u1', role: 'DENTIST' }),
      ).rejects.toThrow('Clinic not configured');
    });
  });

  describe('deactivation and reactivation', () => {
    it('sets INACTIVE status and isActive false', async () => {
      await service.remove('s1');
      expect(mockPrisma.staffMember.update).toHaveBeenCalledWith({
        where: { id: 's1' },
        data: { status: 'INACTIVE', isActive: false },
      });
    });

    it('update can reactivate with ACTIVE status', async () => {
      mockPrisma.staffMember.findUnique.mockResolvedValue({
        ...memberMarcus,
        status: 'INACTIVE',
        isActive: false,
      });
      mockPrisma.staffMember.update.mockResolvedValue(memberMarcus);
      const result = await service.update('s1', { status: StaffStatus.ACTIVE });
      expect(result.isActive).toBe(true);
    });
  });

  describe('createStaffUser', () => {
    beforeEach(() => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.role.findUnique.mockResolvedValue({ id: 'r1', code: 'DENTIST' });
      mockPrisma.clinic.findFirst.mockResolvedValue({ id: 'c1' });
      mockPrisma.staffMember.create.mockResolvedValue({ id: 's1' });
      mockPrisma.staffMember.findUnique.mockResolvedValue(memberMarcus);
      mockPrisma.user.create.mockResolvedValue({ id: 'u-new' });
    });

    it('creates user, credential, role assignment and staff member', async () => {
      await service.createStaffUser('actor-1', {
        firstName: 'Marcus',
        lastName: 'Chen',
        email: 'marcus@dc.com',
        roleCode: 'DENTIST',
      });

      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'marcus@dc.com' },
      });
      expect(mockPrisma.$transaction).toHaveBeenCalled();
      const txData = mockPrisma.user.create.mock.calls[0][0].data;
      expect(txData.firstName).toBe('Marcus');
      expect(txData.credential.create.mustChangePassword).toBe(true);
      expect(txData.userRoles.create.roleId).toBe('r1');
      expect(txData.userRoles.create.assignedById).toBe('actor-1');
    });

    it('returns a generated temporary password when none is provided', async () => {
      const result = await service.createStaffUser('actor-1', {
        firstName: 'Marcus',
        lastName: 'Chen',
        email: 'marcus@dc.com',
        roleCode: 'DENTIST',
      });
      expect(result.temporaryPassword).toBeDefined();
      expect(result.temporaryPassword).toHaveLength(15);
      expect(result.staff.role).toBe('SENIOR_DENTIST');
    });

    it('does not return a temporary password when one is provided', async () => {
      const result = await service.createStaffUser('actor-1', {
        firstName: 'Marcus',
        lastName: 'Chen',
        email: 'marcus@dc.com',
        roleCode: 'DENTIST',
        password: 'CustomPass1!',
      });
      expect(result.temporaryPassword).toBeUndefined();
    });

    it('throws if the email is already registered', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'u1' });
      await expect(
        service.createStaffUser('actor-1', {
          firstName: 'Marcus',
          lastName: 'Chen',
          email: 'marcus@dc.com',
          roleCode: 'DENTIST',
        }),
      ).rejects.toThrow('Email is already registered');
    });

    it('throws if the role does not exist', async () => {
      mockPrisma.role.findUnique.mockResolvedValue(null);
      await expect(
        service.createStaffUser('actor-1', {
          firstName: 'Marcus',
          lastName: 'Chen',
          email: 'marcus@dc.com',
          roleCode: 'NOPE',
        }),
      ).rejects.toThrow('Role "NOPE" not found');
    });
  });

  describe('updateStaffPassword', () => {
    beforeEach(() => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'u1',
        credential: { passwordHash: 'old-hash' },
      });
    });

    it('updates the credential hash and revokes active sessions', async () => {
      const result = await service.updateStaffPassword('actor-1', 'u1', 'NewPass123!');

      expect(result).toBe(true);
      expect(mockPrisma.$transaction).toHaveBeenCalled();
      const updateData = mockPrisma.credential.upsert.mock.calls[0][0];
      expect(updateData.where.userId).toBe('u1');
      expect(updateData.update.mustChangePassword).toBe(false);
      expect(mockPrisma.session.updateMany).toHaveBeenCalledWith({
        where: { userId: 'u1', status: 'ACTIVE' },
        data: expect.objectContaining({ status: 'REVOKED' }),
      });
    });

    it('throws if the user does not exist', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      await expect(
        service.updateStaffPassword('actor-1', 'missing', 'NewPass123!'),
      ).rejects.toThrow('User not found');
    });
  });
});
