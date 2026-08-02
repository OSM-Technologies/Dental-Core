import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import {
  CreateStaffInput,
  CreateStaffUserInput,
  UpdateStaffInput,
  StaffStatus,
} from './dto/staff.input';
import { CreateStaffUserPayload, StaffPayload } from './dto/staff.payload';
import type { StaffMember, User } from '../generated/prisma/client';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';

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

  async createStaffUser(
    actorId: string,
    input: CreateStaffUserInput,
  ): Promise<CreateStaffUserPayload> {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: input.email },
    });
    if (existingUser)
      throw new ConflictException('Email is already registered');

    const role = await this.prisma.role.findUnique({
      where: { code: input.roleCode },
    });
    if (!role) throw new BadRequestException(`Role "${input.roleCode}" not found`);

    const clinic = await this.prisma.clinic.findFirst();
    if (!clinic) throw new NotFoundException('Clinic not configured');

    const generated = !input.password;
    const password = input.password || this.generatePassword();
    const passwordHash = await bcrypt.hash(password, 12);

    const member = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          firstName: input.firstName,
          lastName: input.lastName,
          email: input.email,
          status: 'ACTIVE',
          emailVerifiedAt: new Date(),
          credential: {
            create: {
              passwordHash,
              passwordChangedAt: new Date(),
              mustChangePassword: true,
            },
          },
          userRoles: {
            create: {
              roleId: role.id,
              assignedById: actorId,
            },
          },
          createdById: actorId,
        },
      });

      const staff = await tx.staffMember.create({
        data: {
          clinicId: clinic.id,
          userId: user.id,
          role: role.code,
          specialty: input.specialty,
        },
      });

      await tx.auditLog.createMany({
        data: [
          { userId: actorId, action: 'USER_CREATED', resourceType: 'user', resourceId: user.id },
          { userId: actorId, action: 'ROLE_ASSIGNED', resourceType: 'user', resourceId: user.id, metadata: { roleCode: role.code } },
        ],
      });

      return staff;
    });

    const full = await this.prisma.staffMember.findUnique({
      where: { id: member.id },
      include: { user: true },
    });
    if (!full) throw new NotFoundException('Staff member not found');

    return {
      staff: this.map(full),
      ...(generated ? { temporaryPassword: password } : {}),
    };
  }

  async updateStaffPassword(
    actorId: string,
    userId: string,
    newPassword: string,
  ): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { credential: true },
    });
    if (!user) throw new NotFoundException('User not found');

    const passwordHash = await bcrypt.hash(newPassword, 12);

    await this.prisma.$transaction(async (tx) => {
      await tx.credential.upsert({
        where: { userId },
        update: {
          passwordHash,
          passwordChangedAt: new Date(),
          mustChangePassword: false,
        },
        create: {
          userId,
          passwordHash,
          passwordChangedAt: new Date(),
          mustChangePassword: false,
        },
      });

      await tx.session.updateMany({
        where: { userId, status: 'ACTIVE' },
        data: { status: 'REVOKED', revokedAt: new Date() },
      });

      await tx.auditLog.create({
        data: {
          userId: actorId,
          action: 'PASSWORD_CHANGED',
          resourceType: 'user',
          resourceId: userId,
        },
      });
    });

    return true;
  }

  private generatePassword(): string {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    const symbols = '!@#$%^&*';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += alphabet[randomBytes(1)[0] % alphabet.length];
    }
    password += symbols[randomBytes(1)[0] % symbols.length];
    password += 'A1';
    return password;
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
