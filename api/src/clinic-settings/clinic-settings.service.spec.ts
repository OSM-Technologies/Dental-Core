import { Test, TestingModule } from '@nestjs/testing';
import { ClinicSettingsService } from './clinic-settings.service';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import { ConfigService } from '../config/config.service';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const mockConfigService = {
  get: jest.fn((key: string) => {
    if (key === 'clinic')
      return {
        defaultTimezone: 'America/Mexico_City',
        defaultName: 'DentalCore Clinic',
      };
    return {};
  }),
};

const mockClinic = {
  id: 'clinic-1',
  name: 'DentalCore',
  address: '742 Evergreen Terrace',
  city: 'Springfield',
  state: null,
  zipCode: null,
  phone: '+52 449 123 4567',
  email: 'contacto@dentalcore.com',
  website: null,
  logoUrl: null,
  timezone: 'America/Mexico_City',
  smsEnabled: false,
  autoSyncEnabled: false,
  theme: 'light',
  isActive: true,
  businessHours: [
    {
      id: 'h1',
      dayOfWeek: 1,
      openTime: '08:00',
      closeTime: '18:00',
      isClosed: false,
    },
    {
      id: 'h7',
      dayOfWeek: 0,
      openTime: '00:00',
      closeTime: '00:00',
      isClosed: true,
    },
  ],
  staffMembers: [
    {
      id: 's1',
      role: 'CHIEF ADMINISTRATOR',
      isActive: true,
      userId: 'u1',
      user: {
        firstName: 'Admin',
        lastName: 'DentalCore',
        email: 'admin@dentalcore.com',
      },
    },
  ],
};

const mockPrisma = {
  clinic: {
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  businessHours: {
    findMany: jest.fn(),
    deleteMany: jest.fn(),
    createMany: jest.fn(),
  },
  staffMember: {
    create: jest.fn(),
    delete: jest.fn(),
  },
};

describe('ClinicSettingsService', () => {
  let service: ClinicSettingsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClinicSettingsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();
    service = module.get(ClinicSettingsService);
  });

  describe('getClinic', () => {
    it('returns clinic with hours and staff', async () => {
      mockPrisma.clinic.findFirst.mockResolvedValue(mockClinic);
      const result = await service.getClinic();
      expect(result.name).toBe('DentalCore');
      expect(result.businessHours).toHaveLength(2);
      expect(result.staffMembers[0].role).toBe('CHIEF ADMINISTRATOR');
    });

    it('throws if no clinic configured', async () => {
      mockPrisma.clinic.findFirst.mockResolvedValue(null);
      await expect(service.getClinic()).rejects.toThrow(
        'Clinic not configured',
      );
    });
  });

  describe('updateClinic', () => {
    it('creates clinic if none exists', async () => {
      mockPrisma.clinic.findFirst.mockResolvedValue(null);
      mockPrisma.clinic.create.mockResolvedValue(mockClinic);
      const result = await service.updateClinic({ name: 'New Clinic' });
      expect(mockPrisma.clinic.create).toHaveBeenCalled();
      expect(result.name).toBe('DentalCore');
    });

    it('updates existing clinic', async () => {
      mockPrisma.clinic.findFirst.mockResolvedValue(mockClinic);
      const updated = { ...mockClinic, name: 'Updated' };
      mockPrisma.clinic.update.mockResolvedValue(updated);
      const result = await service.updateClinic({ name: 'Updated' });
      expect(result.name).toBe('Updated');
    });
  });

  describe('deactivateClinic', () => {
    it('sets isActive to false', async () => {
      mockPrisma.clinic.findFirst.mockResolvedValue(mockClinic);
      const deactivated = { ...mockClinic, isActive: false };
      mockPrisma.clinic.update.mockResolvedValue(deactivated);
      const result = await service.deactivateClinic();
      expect(result.isActive).toBe(false);
    });
  });

  describe('addStaffMember', () => {
    it('creates staff and returns payload', async () => {
      mockPrisma.clinic.findFirst.mockResolvedValue(mockClinic);
      mockPrisma.staffMember.create.mockResolvedValue({
        id: 's2',
        role: 'HYGIENIST',
        isActive: true,
        userId: 'u2',
        user: {
          firstName: 'Elena',
          lastName: 'Rodriguez',
          email: 'elena@dc.com',
        },
      });
      const result = await service.addStaffMember({
        userId: 'u2',
        role: 'HYGIENIST',
      });
      expect(result.role).toBe('HYGIENIST');
      expect(result.userName).toBe('Elena Rodriguez');
    });
  });

  describe('updateBusinessHours', () => {
    it('replaces all hours', async () => {
      mockPrisma.clinic.findFirst.mockResolvedValue(mockClinic);
      mockPrisma.businessHours.findMany.mockResolvedValue([
        {
          id: 'h1',
          dayOfWeek: 1,
          openTime: '09:00',
          closeTime: '17:00',
          isClosed: false,
        },
      ]);
      const result = await service.updateBusinessHours([
        {
          dayOfWeek: 1,
          openTime: '09:00',
          closeTime: '17:00',
          isClosed: false,
        },
      ]);
      expect(result).toHaveLength(1);
      expect(mockPrisma.businessHours.deleteMany).toHaveBeenCalled();
      expect(mockPrisma.businessHours.createMany).toHaveBeenCalled();
    });
  });

  describe('updateAppPreferences', () => {
    it('toggles SMS and theme', async () => {
      mockPrisma.clinic.findFirst.mockResolvedValue(mockClinic);
      const prefs = { ...mockClinic, smsEnabled: true, theme: 'dark' };
      mockPrisma.clinic.update.mockResolvedValue(prefs);
      const result = await service.updateAppPreferences({
        smsEnabled: true,
        theme: 'dark',
      });
      expect(result.smsEnabled).toBe(true);
      expect(result.theme).toBe('dark');
    });

    it('throws if no clinic exists', async () => {
      mockPrisma.clinic.findFirst.mockResolvedValue(null);
      await expect(
        service.updateAppPreferences({ theme: 'dark' }),
      ).rejects.toThrow('Clinic not configured');
    });
  });

  describe('removeStaffMember', () => {
    it('deletes staff member from clinic settings', async () => {
      mockPrisma.staffMember.delete.mockResolvedValue({});
      const result = await service.removeStaffMember('s1');
      expect(result).toBe(true);
      expect(mockPrisma.staffMember.delete).toHaveBeenCalledWith({
        where: { id: 's1' },
      });
    });
  });

  describe('deactivateClinic', () => {
    it('throws if clinic not configured', async () => {
      mockPrisma.clinic.findFirst.mockResolvedValue(null);
      await expect(service.deactivateClinic()).rejects.toThrow(
        'Clinic not configured',
      );
    });
  });

  describe('addStaffMember edge cases', () => {
    it('throws if clinic not configured', async () => {
      mockPrisma.clinic.findFirst.mockResolvedValue(null);
      await expect(
        service.addStaffMember({ userId: 'u2', role: 'HYGIENIST' }),
      ).rejects.toThrow('Clinic not configured');
    });
  });

  describe('updateBusinessHours edge cases', () => {
    it('throws if clinic not configured', async () => {
      mockPrisma.clinic.findFirst.mockResolvedValue(null);
      await expect(
        service.updateBusinessHours([
          {
            dayOfWeek: 1,
            openTime: '09:00',
            closeTime: '17:00',
            isClosed: false,
          },
        ]),
      ).rejects.toThrow('Clinic not configured');
    });

    it('handles empty hours array', async () => {
      mockPrisma.clinic.findFirst.mockResolvedValue(mockClinic);
      mockPrisma.businessHours.findMany.mockResolvedValue([]);
      const result = await service.updateBusinessHours([]);
      expect(result).toHaveLength(0);
      expect(mockPrisma.businessHours.deleteMany).toHaveBeenCalled();
    });
  });
});
