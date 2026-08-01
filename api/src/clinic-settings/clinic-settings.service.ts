import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import { ConfigService } from '../config/config.service';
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

interface BusinessHoursRecord {
  id: string;
  dayOfWeek: number;
  openTime: string;
  closeTime: string;
  isClosed: boolean;
}

interface StaffMemberRecord {
  id: string;
  role: string;
  isActive: boolean;
  userId: string;
  user: { firstName: string; lastName: string; email: string } | null;
}

interface ClinicRecord {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  logoUrl: string | null;
  timezone: string | null;
  smsEnabled: boolean;
  autoSyncEnabled: boolean;
  theme: string;
  isActive: boolean;
  businessHours: BusinessHoursRecord[];
  staffMembers: StaffMemberRecord[];
}

@Injectable()
export class ClinicSettingsService {
  private readonly defaultTimezone: string;
  private readonly defaultName: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    const clinic = this.configService.get('clinic');
    this.defaultTimezone = clinic.defaultTimezone;
    this.defaultName = clinic.defaultName;
  }

  async getClinic(): Promise<ClinicPayload> {
    const clinic = await this.prisma.clinic.findFirst({
      include: {
        businessHours: true,
        staffMembers: { include: { user: true } },
      },
    });
    if (!clinic) throw new NotFoundException('Clinic not configured');
    return this.mapClinic(clinic);
  }

  async updateClinic(input: UpdateClinicInput): Promise<ClinicPayload> {
    const existing = await this.prisma.clinic.findFirst();
    const clinic = existing
      ? await this.prisma.clinic.update({
          where: { id: existing.id },
          data: input,
          include: {
            businessHours: true,
            staffMembers: { include: { user: true } },
          },
        })
      : await this.prisma.clinic.create({
          data: { name: input.name || this.defaultName, ...input },
          include: {
            businessHours: true,
            staffMembers: { include: { user: true } },
          },
        });
    return this.mapClinic(clinic);
  }

  async updateBusinessHours(
    input: UpdateHoursInput[],
  ): Promise<BusinessHoursPayload[]> {
    const clinic = await this.prisma.clinic.findFirst();
    if (!clinic) throw new NotFoundException('Clinic not configured');

    await this.prisma.businessHours.deleteMany({
      where: { clinicId: clinic.id },
    });
    await this.prisma.businessHours.createMany({
      data: input.map((h) => ({ ...h, clinicId: clinic.id })),
    });

    const hours = await this.prisma.businessHours.findMany({
      where: { clinicId: clinic.id },
      orderBy: { dayOfWeek: 'asc' },
    });
    return hours.map((h) => ({
      id: h.id,
      dayOfWeek: h.dayOfWeek,
      openTime: h.openTime,
      closeTime: h.closeTime,
      isClosed: h.isClosed,
    }));
  }

  async addStaffMember(input: AddStaffInput): Promise<StaffMemberPayload> {
    const clinic = await this.prisma.clinic.findFirst();
    if (!clinic) throw new NotFoundException('Clinic not configured');

    const member = await this.prisma.staffMember.create({
      data: { clinicId: clinic.id, userId: input.userId, role: input.role },
      include: { user: true },
    });

    return {
      id: member.id,
      role: member.role,
      isActive: member.isActive,
      userId: member.userId,
      userName: `${member.user.firstName} ${member.user.lastName}`,
      userEmail: member.user.email,
    };
  }

  async removeStaffMember(id: string): Promise<boolean> {
    await this.prisma.staffMember.delete({ where: { id } });
    return true;
  }

  async updateAppPreferences(
    input: AppPreferencesInput,
  ): Promise<ClinicPayload> {
    const clinic = await this.prisma.clinic.findFirst();
    if (!clinic) throw new NotFoundException('Clinic not configured');

    const updated = await this.prisma.clinic.update({
      where: { id: clinic.id },
      data: input,
      include: {
        businessHours: true,
        staffMembers: { include: { user: true } },
      },
    });
    return this.mapClinic(updated);
  }

  async deactivateClinic(): Promise<ClinicPayload> {
    const clinic = await this.prisma.clinic.findFirst();
    if (!clinic) throw new NotFoundException('Clinic not configured');

    const updated = await this.prisma.clinic.update({
      where: { id: clinic.id },
      data: { isActive: false },
      include: {
        businessHours: true,
        staffMembers: { include: { user: true } },
      },
    });
    return this.mapClinic(updated);
  }

  private mapClinic(c: ClinicRecord): ClinicPayload {
    return {
      id: c.id,
      name: c.name,
      address: c.address ?? undefined,
      city: c.city ?? undefined,
      state: c.state ?? undefined,
      zipCode: c.zipCode ?? undefined,
      phone: c.phone ?? undefined,
      email: c.email ?? undefined,
      website: c.website ?? undefined,
      logoUrl: c.logoUrl ?? undefined,
      timezone: c.timezone ?? this.defaultTimezone,
      smsEnabled: c.smsEnabled,
      autoSyncEnabled: c.autoSyncEnabled,
      theme: c.theme,
      isActive: c.isActive,
      businessHours: (c.businessHours || []).map((h: BusinessHoursRecord) => ({
        id: h.id,
        dayOfWeek: h.dayOfWeek,
        openTime: h.openTime,
        closeTime: h.closeTime,
        isClosed: h.isClosed,
      })),
      staffMembers: (c.staffMembers || []).map((s: StaffMemberRecord) => ({
        id: s.id,
        role: s.role,
        isActive: s.isActive,
        userId: s.userId,
        userName: s.user ? `${s.user.firstName} ${s.user.lastName}` : '',
        userEmail: s.user?.email || '',
      })),
    };
  }
}
