import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import {
  CreatePatientInput,
  UpdatePatientInput,
  PatientFilterInput,
} from './dto/patient.input';
import { PatientPayload, PatientPagePayload } from './dto/patient.payload';
import type { Patient, Prisma } from '../generated/prisma/client';
import type { AuditAction } from '../generated/prisma/enums';

@Injectable()
export class PatientManagementService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    clinicId: string,
    filter?: PatientFilterInput,
    skip?: number,
    take?: number,
  ): Promise<PatientPagePayload> {
    const safeTake = Math.min(take ?? 20, 100);
    const where: Record<string, unknown> = { clinicId };
    if (filter?.isActive !== undefined) where.isActive = filter.isActive;
    if (filter?.search) {
      const s = filter.search;
      where.OR = [
        { firstName: { contains: s, mode: 'insensitive' } },
        { lastName: { contains: s, mode: 'insensitive' } },
        { email: { contains: s, mode: 'insensitive' } },
        { phone: { contains: s, mode: 'insensitive' } },
      ];
    }
    const [items, total] = await Promise.all([
      this.prisma.patient.findMany({
        where,
        skip: skip || 0,
        take: safeTake,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.patient.count({ where }),
    ]);
    return {
      items: items.map((p) => this.map(p)),
      total,
      skip: skip || 0,
      take: safeTake,
    };
  }

  async findOne(id: string, clinicId: string): Promise<PatientPayload> {
    const patient = await this.prisma.patient.findFirst({
      where: { id, clinicId },
    });
    if (!patient || patient.deletedAt)
      throw new NotFoundException('Patient not found');
    return this.map(patient);
  }

  async create(
    input: CreatePatientInput,
    userId: string,
    clinicId: string,
  ): Promise<PatientPayload> {
    const normalized = this.normalize(input as Record<string, any>);
    this.validateDateOfBirth(normalized.dateOfBirth);

    await this.checkDuplicates(normalized.email, normalized.phone, clinicId);
    const data: Prisma.PatientUncheckedCreateInput = {
      ...(normalized as Prisma.PatientUncheckedCreateInput),
      clinicId,
      dateOfBirth: new Date(normalized.dateOfBirth as string),
    };
    const result = await this.prisma.patient.create({ data });
    await this.audit(userId, clinicId, 'PATIENT_CREATED', result.id);
    return this.map(result);
  }

  async update(
    id: string,
    input: UpdatePatientInput,
    userId: string,
    clinicId: string,
  ): Promise<PatientPayload> {
    const patient = await this.prisma.patient.findFirst({
      where: { id, clinicId },
    });
    if (!patient || patient.deletedAt)
      throw new NotFoundException('Patient not found');
    if (!patient.isActive)
      throw new BadRequestException('Cannot update a deactivated patient');

    const normalized = this.normalize(input as Record<string, any>);
    if (normalized.dateOfBirth)
      this.validateDateOfBirth(normalized.dateOfBirth);
    if (normalized.email && normalized.email !== patient.email) {
      await this.checkDuplicateField('email', normalized.email, clinicId);
    }
    if (normalized.phone && normalized.phone !== patient.phone) {
      await this.checkDuplicateField('phone', normalized.phone, clinicId);
    }
    const updateData: Prisma.PatientUncheckedUpdateInput = normalized.dateOfBirth
      ? {
          ...(normalized as Prisma.PatientUncheckedUpdateInput),
          dateOfBirth: new Date(normalized.dateOfBirth as string),
        }
      : (normalized as Prisma.PatientUncheckedUpdateInput);
    const result = await this.prisma.patient.update({
      where: { id },
      data: updateData,
    });
    await this.audit(userId, clinicId, 'PATIENT_UPDATED', id, {
      changes: {
        before: this.auditableFields(patient),
        after: this.auditableFields(result),
      },
    });
    return this.map(result);
  }

  async deactivate(
    id: string,
    userId: string,
    clinicId: string,
  ): Promise<PatientPayload> {
    const patient = await this.prisma.patient.findFirst({
      where: { id, clinicId },
    });
    if (!patient || patient.deletedAt)
      throw new NotFoundException('Patient not found');
    const result = await this.prisma.patient.update({
      where: { id },
      data: { isActive: false },
    });
    await this.audit(userId, clinicId, 'PATIENT_DEACTIVATED', id, {
      isActive: false,
    });
    return this.map(result);
  }

  async reactivate(
    id: string,
    userId: string,
    clinicId: string,
  ): Promise<PatientPayload> {
    const patient = await this.prisma.patient.findFirst({
      where: { id, clinicId },
    });
    if (!patient || patient.deletedAt)
      throw new NotFoundException('Patient not found');
    const result = await this.prisma.patient.update({
      where: { id },
      data: { isActive: true },
    });
    await this.audit(userId, clinicId, 'PATIENT_REACTIVATED', id, {
      isActive: true,
    });
    return this.map(result);
  }

  private async audit(
    userId: string,
    clinicId: string,
    action: string,
    resourceId: string,
    metadata?: Record<string, unknown>,
  ): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        userId,
        clinicId,
        action: action as AuditAction,
        resourceType: 'patient',
        resourceId,
        metadata: metadata as Prisma.InputJsonValue,
      },
    });
  }

  private auditableFields(p: Patient): Record<string, unknown> {
    return {
      firstName: p.firstName,
      lastName: p.lastName,
      email: p.email ?? undefined,
      phone: p.phone,
      address: p.address ?? undefined,
      dateOfBirth: p.dateOfBirth,
      gender: p.gender ?? undefined,
      emergencyContactName: p.emergencyContactName,
      emergencyContactPhone: p.emergencyContactPhone,
      emergencyContactRelationship:
        p.emergencyContactRelationship ?? undefined,
      isActive: p.isActive,
    };
  }

  private map(p: Patient): PatientPayload {
    return {
      id: p.id,
      firstName: p.firstName,
      lastName: p.lastName,
      email: p.email ?? undefined,
      phone: p.phone,
      address: p.address ?? undefined,
      dateOfBirth: p.dateOfBirth,
      gender: p.gender ?? undefined,
      emergencyContactName: p.emergencyContactName,
      emergencyContactPhone: p.emergencyContactPhone,
      emergencyContactRelationship: p.emergencyContactRelationship ?? undefined,
      isActive: p.isActive,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    };
  }

  private normalize(input: Record<string, any>): Record<string, any> {
    const data = { ...input };
    if (data.email) data.email = data.email.trim().toLowerCase();
    if (data.phone) data.phone = data.phone.trim().replace(/\s+/g, '');
    if (data.emergencyContactPhone)
      data.emergencyContactPhone = data.emergencyContactPhone
        .trim()
        .replace(/\s+/g, '');
    if (data.firstName) data.firstName = data.firstName.trim();
    if (data.lastName) data.lastName = data.lastName.trim();
    return data;
  }

  private validateDateOfBirth(dob: string): void {
    const date = new Date(dob);
    if (isNaN(date.getTime()))
      throw new BadRequestException('Invalid date of birth');
    if (date > new Date())
      throw new BadRequestException('Date of birth cannot be in the future');
  }

  private async checkDuplicates(
    email?: string,
    phone?: string,
    clinicId?: string,
  ): Promise<void> {
    if (email) await this.checkDuplicateField('email', email, clinicId);
    if (phone) await this.checkDuplicateField('phone', phone, clinicId);
  }

  private async checkDuplicateField(
    field: 'email' | 'phone',
    value: string,
    clinicId?: string,
  ): Promise<void> {
    const existing = await this.prisma.patient.findFirst({
      where: { [field]: value, ...(clinicId ? { clinicId } : {}) },
    });
    if (existing)
      throw new ConflictException(
        'A patient with the provided details already exists',
      );
  }
}
