import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import {
  CreateStaffInput,
  UpdateStaffInput,
  StaffStatus,
} from './dto/staff.input';
import { StaffPayload } from './dto/staff.payload';
import type { StaffMember, User } from '../generated/prisma/client';

type StaffWithUser = StaffMember & { user: User };

@Injectable()
export class StaffService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters?: {
    status?: string;
    role?: string;
    search?: string;
  }): Promise<StaffPayload[]> {
    const where: Record<string, unknown> = {};
    if (filters?.status) where.status = filters.status;
    if (filters?.role)
      where.role = { contains: filters.role, mode: 'insensitive' };
    if (filters?.search) {
      where.user = {
        OR: [
          { firstName: { contains: filters.search, mode: 'insensitive' } },
          { lastName: { contains: filters.search, mode: 'insensitive' } },
          { email: { contains: filters.search, mode: 'insensitive' } },
        ],
      };
    }
    const members = await this.prisma.staffMember.findMany({
      where,
      take: 200,
      include: { user: true },
      orderBy: { createdAt: 'desc' },
    });
    return members.map((m) => this.map(m));
  }

  async findOne(id: string): Promise<StaffPayload> {
    const member = await this.prisma.staffMember.findUnique({
      where: { id },
      include: { user: true },
    });
    if (!member) throw new NotFoundException('Staff member not found');
    return this.map(member);
  }

  async create(input: CreateStaffInput): Promise<StaffPayload> {
    const existing = await this.prisma.staffMember.findUnique({
      where: { userId: input.userId },
    });
    if (existing) throw new ConflictException('User is already a staff member');

    const clinic = await this.prisma.clinic.findFirst();
    if (!clinic) throw new NotFoundException('Clinic not configured');

    const member = await this.prisma.staffMember.create({
      data: {
        clinicId: clinic.id,
        userId: input.userId,
        role: input.role,
        specialty: input.specialty,
      },
      include: { user: true },
    });
    return this.map(member);
  }

  async update(id: string, input: UpdateStaffInput): Promise<StaffPayload> {
    const member = await this.prisma.staffMember.findUnique({ where: { id } });
    if (!member) throw new NotFoundException('Staff member not found');

    const data: Record<string, unknown> = {};
    if (input.role) data.role = input.role;
    if (input.specialty !== undefined) data.specialty = input.specialty;
    if (input.status) {
      data.status = input.status;
      data.isActive = input.status === StaffStatus.ACTIVE;
    }

    const updated = await this.prisma.staffMember.update({
      where: { id },
      data,
      include: { user: true },
    });
    return this.map(updated);
  }

  async remove(id: string): Promise<boolean> {
    await this.prisma.staffMember.update({
      where: { id },
      data: { status: StaffStatus.INACTIVE, isActive: false },
    });
    return true;
  }

  private map(m: StaffWithUser): StaffPayload {
    return {
      id: m.id,
      userId: m.userId,
      userName: m.user ? `${m.user.firstName} ${m.user.lastName}` : '',
      userEmail: m.user?.email || '',
      role: m.role,
      specialty: m.specialty ?? undefined,
      status: m.status,
      isActive: m.isActive,
      createdAt: m.createdAt,
      updatedAt: m.updatedAt,
    };
  }
}
