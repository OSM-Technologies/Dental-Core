import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import {
  UpdateClinicInput,
  UpdateHoursInput,
  AddStaffInput,
  AppPreferencesInput,
} from './dto/clinic.input';
import { ClinicPayload, BusinessHoursPayload, StaffMemberPayload } from './dto/clinic.payload';

@Injectable()
export class ClinicSettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getClinic(): Promise<ClinicPayload> {
    const clinic = await this.prisma.clinic.findFirst({
      include: { businessHours: true, staffMembers: { include: { user: true } } },
    });
    if (!clinic) throw new NotFoundException('Clinic not configured');
    return this.mapClinic(clinic);
  }

  async updateClinic(input: UpdateClinicInput): Promise<ClinicPayload> {
    let clinic = await this.prisma.clinic.findFirst();
    if (!clinic) {
      clinic = await this.prisma.clinic.create({
        data: { name: input.name || 'DentalCore Clinic', ...input },
        include: { businessHours: true, staffMembers: { include: { user: true } } },
      });
    } else {
      clinic = await this.prisma.clinic.update({
        where: { id: clinic.id },
        data: input,
        include: { businessHours: true, staffMembers: { include: { user: true } } },
      });
    }
    return this.mapClinic(clinic);
  }

  async updateBusinessHours(input: UpdateHoursInput[]): Promise<BusinessHoursPayload[]> {
    const clinic = await this.prisma.clinic.findFirst();
    if (!clinic) throw new NotFoundException('Clinic not configured');

    await this.prisma.businessHours.deleteMany({ where: { clinicId: clinic.id } });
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

  async updateAppPreferences(input: AppPreferencesInput): Promise<ClinicPayload> {
    const clinic = await this.prisma.clinic.findFirst();
    if (!clinic) throw new NotFoundException('Clinic not configured');

    const updated = await this.prisma.clinic.update({
      where: { id: clinic.id },
      data: input,
      include: { businessHours: true, staffMembers: { include: { user: true } } },
    });
    return this.mapClinic(updated);
  }

  async deactivateClinic(): Promise<ClinicPayload> {
    const clinic = await this.prisma.clinic.findFirst();
    if (!clinic) throw new NotFoundException('Clinic not configured');

    const updated = await this.prisma.clinic.update({
      where: { id: clinic.id },
      data: { isActive: false },
      include: { businessHours: true, staffMembers: { include: { user: true } } },
    });
    return this.mapClinic(updated);
  }

  private mapClinic(c: any): ClinicPayload {
    return {
      id: c.id,
      name: c.name,
      address: c.address,
      city: c.city,
      state: c.state,
      zipCode: c.zipCode,
      phone: c.phone,
      email: c.email,
      website: c.website,
      logoUrl: c.logoUrl,
      timezone: c.timezone,
      smsEnabled: c.smsEnabled,
      autoSyncEnabled: c.autoSyncEnabled,
      theme: c.theme,
      isActive: c.isActive,
      businessHours: (c.businessHours || []).map((h: any) => ({
        id: h.id,
        dayOfWeek: h.dayOfWeek,
        openTime: h.openTime,
        closeTime: h.closeTime,
        isClosed: h.isClosed,
      })),
      staffMembers: (c.staffMembers || []).map((s: any) => ({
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
