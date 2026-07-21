import { Test, TestingModule } from '@nestjs/testing';
import { ClinicSettingsResolver } from './clinic-settings.resolver';
import { ClinicSettingsService } from './clinic-settings.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  UpdateClinicInput,
  UpdateHoursInput,
  AddStaffInput,
  AppPreferencesInput,
} from './dto/clinic.input';
import {
  ClinicPayload,
  BusinessHoursPayload,
  StaffMemberPayload,
} from './dto/clinic.payload';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const mockClinic: ClinicPayload = {
  id: 'clinic-1',
  name: 'DentalCore',
  address: '742 Evergreen',
  city: 'Springfield',
  phone: '+52 449 123 4567',
  email: 'contacto@dentalcore.com',
  smsEnabled: false,
  autoSyncEnabled: false,
  theme: 'light',
  isActive: true,
  timezone: 'America/Mexico_City',
  businessHours: [
    {
      id: 'h1',
      dayOfWeek: 1,
      openTime: '08:00',
      closeTime: '18:00',
      isClosed: false,
    },
  ],
  staffMembers: [
    {
      id: 's1',
      role: 'CHIEF ADMINISTRATOR',
      isActive: true,
      userId: 'u1',
      userName: 'Admin DC',
      userEmail: 'admin@dc.com',
    },
  ],
};

const mockService = {
  getClinic: jest.fn(),
  updateClinic: jest.fn(),
  updateBusinessHours: jest.fn(),
  addStaffMember: jest.fn(),
  removeStaffMember: jest.fn(),
  updateAppPreferences: jest.fn(),
  deactivateClinic: jest.fn(),
};

describe('ClinicSettingsResolver', () => {
  let resolver: ClinicSettingsResolver;
  let service: typeof mockService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClinicSettingsResolver,
        { provide: ClinicSettingsService, useValue: mockService },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: jest.fn().mockReturnValue(true) })
      .compile();

    resolver = module.get<ClinicSettingsResolver>(ClinicSettingsResolver);
    service = module.get(ClinicSettingsService);
  });

  describe('clinicSettings', () => {
    it('returns clinic data', async () => {
      service.getClinic.mockResolvedValue(mockClinic);
      const result = await resolver.clinicSettings();
      expect(result.name).toBe('DentalCore');
      expect(result.businessHours).toHaveLength(1);
    });

    it('propagates not found error', async () => {
      service.getClinic.mockRejectedValue(new Error('Clinic not configured'));
      await expect(resolver.clinicSettings()).rejects.toThrow(
        'Clinic not configured',
      );
    });
  });

  describe('staffMembers', () => {
    it('returns staff from clinic', async () => {
      service.getClinic.mockResolvedValue(mockClinic);
      const result = await resolver.staffMembers();
      expect(result).toHaveLength(1);
      expect(result[0].userName).toBe('Admin DC');
    });
  });

  describe('updateClinicSettings', () => {
    it('updates clinic and returns payload', async () => {
      const input: UpdateClinicInput = {
        name: 'Updated Clinic',
        phone: '555-1234',
      };
      service.updateClinic.mockResolvedValue({
        ...mockClinic,
        name: 'Updated Clinic',
      });
      const result = await resolver.updateClinicSettings(input);
      expect(result.name).toBe('Updated Clinic');
      expect(service.updateClinic).toHaveBeenCalledWith(input);
    });
  });

  describe('updateBusinessHours', () => {
    it('updates hours and returns array', async () => {
      const input: UpdateHoursInput[] = [
        { dayOfWeek: 0, openTime: '09:00', closeTime: '17:00' },
      ];
      const expected: BusinessHoursPayload[] = [
        {
          id: 'h-1',
          dayOfWeek: 0,
          openTime: '09:00',
          closeTime: '17:00',
          isClosed: false,
        },
      ];
      service.updateBusinessHours.mockResolvedValue(expected);
      const result = await resolver.updateBusinessHours(input);
      expect(result).toHaveLength(1);
      expect(service.updateBusinessHours).toHaveBeenCalledWith(input);
    });
  });

  describe('addStaffMember', () => {
    it('adds a staff member', async () => {
      const input: AddStaffInput = { userId: 'u2', role: 'HYGIENIST' };
      const expected: StaffMemberPayload = {
        id: 's2',
        role: 'HYGIENIST',
        isActive: true,
        userId: 'u2',
        userName: 'Jane H',
        userEmail: 'jane@dc.com',
      };
      service.addStaffMember.mockResolvedValue(expected);
      const result = await resolver.addStaffMember(input);
      expect(result.userName).toBe('Jane H');
    });
  });

  describe('removeStaffMember', () => {
    it('removes and returns true', async () => {
      service.removeStaffMember.mockResolvedValue(true);
      const result = await resolver.removeStaffMember('s1');
      expect(result).toBe(true);
    });
  });

  describe('updateAppPreferences', () => {
    it('toggles preferences', async () => {
      const input: AppPreferencesInput = { smsEnabled: true, theme: 'dark' };
      service.updateAppPreferences.mockResolvedValue({
        ...mockClinic,
        smsEnabled: true,
        theme: 'dark',
      });
      const result = await resolver.updateAppPreferences(input);
      expect(result.smsEnabled).toBe(true);
      expect(result.theme).toBe('dark');
    });
  });

  describe('deactivateClinic', () => {
    it('deactivates clinic', async () => {
      service.deactivateClinic.mockResolvedValue({
        ...mockClinic,
        isActive: false,
      });
      const result = await resolver.deactivateClinic();
      expect(result.isActive).toBe(false);
    });
  });
});
