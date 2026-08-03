import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import type { Prisma } from '../generated/prisma/client';
import {
  CreateAppointmentInput,
  UpdateAppointmentInput,
  RescheduleAppointmentInput,
  CancelAppointmentInput,
  AppointmentFilterInput,
  AppointmentStatus,
} from './dto/appointment.input';
import {
  AppointmentProfessional,
  AppointmentPayload,
  AvailabilitySlot,
} from './dto/appointment.payload';

@Injectable()
export class AppointmentSchedulingService {
  constructor(private readonly prisma: PrismaService) {}

  private async withSerializableTransaction<T>(
    operation: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        return await this.prisma.$transaction(operation, {
          isolationLevel: 'Serializable',
        });
      } catch (error) {
        if (!this.isWriteConflict(error)) throw error;
        if (attempt === maxAttempts) {
          throw new ConflictException(
            'Appointment was modified concurrently. Please retry',
          );
        }
      }
    }

    throw new ConflictException(
      'Appointment was modified concurrently. Please retry',
    );
  }

  private isWriteConflict(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2034'
    );
  }

  async findAll(
    clinicId: string,
    filter?: AppointmentFilterInput,
    skip?: number,
    take?: number,
  ): Promise<AppointmentPayload[]> {
    const safeTake = Math.min(take ?? 50, 100);
    const where: Prisma.AppointmentWhereInput = { clinicId };
    if (filter?.staffId) where.staffId = filter.staffId;
    if (filter?.patientId) where.patientId = filter.patientId;
    if (filter?.status) where.status = filter.status;
    if (filter?.fromDate || filter?.toDate) {
      where.startAt = {};
      if (filter?.fromDate) where.startAt.gte = new Date(filter.fromDate);
      if (filter?.toDate) where.startAt.lte = new Date(filter.toDate);
    }
    return this.prisma.appointment
      .findMany({
        where,
        skip: skip || 0,
        take: safeTake,
        orderBy: { startAt: 'asc' },
        include: {
          patient: true,
          staff: { include: { user: true } },
          treatment: true,
        },
      })
      .then((appts) => appts.map((a) => this.map(a)));
  }

  async findOne(id: string, clinicId: string): Promise<AppointmentPayload> {
    const a = await this.prisma.appointment.findFirst({
      where: { id, clinicId },
      include: {
        patient: true,
        staff: { include: { user: true } },
        treatment: true,
      },
    });
    if (!a) throw new NotFoundException('Appointment not found');
    return this.map(a);
  }

  async findProfessionals(clinicId: string): Promise<AppointmentProfessional[]> {
    const professionals = await this.prisma.staffMember.findMany({
      where: {
        clinicId,
        isActive: true,
        status: 'ACTIVE',
        user: { deletedAt: null, status: 'ACTIVE' },
      },
      take: 200,
      include: { user: true },
      orderBy: [
        { user: { firstName: 'asc' } },
        { user: { lastName: 'asc' } },
      ],
    });

    return professionals.map((professional) => ({
      id: professional.id,
      name: `${professional.user.firstName} ${professional.user.lastName}`,
      specialty: professional.specialty ?? undefined,
    }));
  }

  async create(
    input: CreateAppointmentInput,
    userId: string,
    clinicId: string,
  ): Promise<AppointmentPayload> {
    await this.validateEntities(
      input.patientId,
      input.staffId,
      input.treatmentId,
      clinicId,
    );
    this.validateTimes(input.startAt, input.endAt, input.durationMinutes);

    const a = await this.withSerializableTransaction(async (tx) => {
      await this.checkConflict(
        input.staffId,
        new Date(input.startAt),
        new Date(input.endAt),
        clinicId,
        undefined,
        tx,
      );

      return tx.appointment.create({
        data: {
          ...input,
          clinicId,
          startAt: new Date(input.startAt),
          endAt: new Date(input.endAt),
          createdById: userId,
        },
        include: {
          patient: true,
          staff: { include: { user: true } },
          treatment: true,
        },
      });
    });
    return this.map(a);
  }

  async update(
    id: string,
    input: UpdateAppointmentInput,
    clinicId: string,
  ): Promise<AppointmentPayload> {
    const existing = await this.checkExists(id, clinicId);
    if (existing.status === AppointmentStatus.CANCELLED)
      throw new BadRequestException('Cannot update a cancelled appointment');
    if (existing.status === AppointmentStatus.COMPLETED)
      throw new BadRequestException('Cannot update a completed appointment');
    if (input.treatmentId)
      await this.validateTreatment(input.treatmentId, clinicId);

    const a = await this.prisma.appointment.update({
      where: { id },
      data: input,
      include: {
        patient: true,
        staff: { include: { user: true } },
        treatment: true,
      },
    });
    return this.map(a);
  }

  async reschedule(
    id: string,
    input: RescheduleAppointmentInput,
    clinicId: string,
  ): Promise<AppointmentPayload> {
    const existing = await this.checkExists(id, clinicId);
    if (existing.status === AppointmentStatus.CANCELLED)
      throw new BadRequestException(
        'Cannot reschedule a cancelled appointment',
      );
    if (existing.status === AppointmentStatus.COMPLETED)
      throw new BadRequestException(
        'Cannot reschedule a completed appointment',
      );
    this.validateTimes(input.startAt, input.endAt, input.durationMinutes);

    const a = await this.withSerializableTransaction(async (tx) => {
      await this.checkConflict(
        existing.staffId,
        new Date(input.startAt),
        new Date(input.endAt),
        clinicId,
        id,
        tx,
      );

      return tx.appointment.update({
        where: { id },
        data: {
          startAt: new Date(input.startAt),
          endAt: new Date(input.endAt),
          durationMinutes: input.durationMinutes,
        },
        include: {
          patient: true,
          staff: { include: { user: true } },
          treatment: true,
        },
      });
    });
    return this.map(a);
  }

  async confirm(id: string, clinicId: string): Promise<AppointmentPayload> {
    const existing = await this.checkExists(id, clinicId);
    if (existing.status === AppointmentStatus.CANCELLED)
      throw new BadRequestException('Cannot confirm a cancelled appointment');
    if (existing.status === AppointmentStatus.COMPLETED)
      throw new BadRequestException('Appointment already completed');
    const a = await this.prisma.appointment.update({
      where: { id },
      data: { status: AppointmentStatus.CONFIRMED },
      include: {
        patient: true,
        staff: { include: { user: true } },
        treatment: true,
      },
    });
    return this.map(a);
  }

  async complete(id: string, clinicId: string): Promise<AppointmentPayload> {
    const existing = await this.checkExists(id, clinicId);
    if (existing.status === AppointmentStatus.CANCELLED)
      throw new BadRequestException('Cannot complete a cancelled appointment');
    if (existing.status === AppointmentStatus.NO_SHOW)
      throw new BadRequestException('Cannot complete a no-show appointment');
    const a = await this.prisma.appointment.update({
      where: { id },
      data: { status: AppointmentStatus.COMPLETED, completedAt: new Date() },
      include: {
        patient: true,
        staff: { include: { user: true } },
        treatment: true,
      },
    });
    return this.map(a);
  }

  async cancel(
    id: string,
    input: CancelAppointmentInput | undefined,
    userId: string,
    clinicId: string,
  ): Promise<AppointmentPayload> {
    const existing = await this.checkExists(id, clinicId);
    if (existing.status === AppointmentStatus.COMPLETED)
      throw new BadRequestException('Cannot cancel a completed appointment');
    const a = await this.prisma.appointment.update({
      where: { id },
      data: {
        status: AppointmentStatus.CANCELLED,
        cancelledAt: new Date(),
        cancellationReason: input?.cancellationReason,
      },
      include: {
        patient: true,
        staff: { include: { user: true } },
        treatment: true,
      },
    });
    await this.prisma.auditLog.create({
      data: {
        userId,
        clinicId,
        action: 'APPOINTMENT_CANCELLED',
        resourceType: 'appointment',
        resourceId: id,
        metadata: {
          cancellationReason: a.cancellationReason ?? undefined,
        } as Prisma.InputJsonValue,
      },
    });
    return this.map(a);
  }

  async markNoShow(id: string, clinicId: string): Promise<AppointmentPayload> {
    const existing = await this.checkExists(id, clinicId);
    if (existing.status === AppointmentStatus.COMPLETED)
      throw new BadRequestException('Cannot mark no-show on completed');
    const a = await this.prisma.appointment.update({
      where: { id },
      data: { status: AppointmentStatus.NO_SHOW },
      include: {
        patient: true,
        staff: { include: { user: true } },
        treatment: true,
      },
    });
    return this.map(a);
  }

  async getAvailability(
    staffId: string,
    date: string,
    clinicId: string,
  ): Promise<AvailabilitySlot[]> {
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);
    const hours = await this.prisma.businessHours.findMany({
      where: { clinicId },
    });
    const dayOfWeek = dayStart.getDay();
    const schedule = hours.find((h) => h.dayOfWeek === dayOfWeek);
    if (!schedule || schedule.isClosed) return [];

    const appointments = await this.prisma.appointment.findMany({
      where: {
        staffId,
        clinicId,
        status: { not: AppointmentStatus.CANCELLED },
        startAt: { gte: dayStart, lte: dayEnd },
      },
      orderBy: { startAt: 'asc' },
    });

    const slots: AvailabilitySlot[] = [];
    let cursor = new Date(`${date}T${schedule.openTime}:00`);
    const close = new Date(`${date}T${schedule.closeTime}:00`);

    for (const appt of appointments) {
      if (cursor < appt.startAt)
        slots.push({
          startAt: cursor.toISOString(),
          endAt: appt.startAt.toISOString(),
        });
      if (appt.endAt > cursor) cursor = appt.endAt;
    }
    if (cursor < close)
      slots.push({ startAt: cursor.toISOString(), endAt: close.toISOString() });
    return slots;
  }

  private map(a: any): AppointmentPayload {
    return {
      id: a.id,
      patientId: a.patientId,
      staffId: a.staffId,
      treatmentId: a.treatmentId,
      startAt: a.startAt,
      endAt: a.endAt,
      durationMinutes: a.durationMinutes,
      status: a.status,
      reason: a.reason,
      notes: a.notes,
      cancellationReason: a.cancellationReason,
      createdAt: a.createdAt,
      updatedAt: a.updatedAt,
      cancelledAt: a.cancelledAt,
      completedAt: a.completedAt,
      patientName: a.patient
        ? `${a.patient.firstName} ${a.patient.lastName}`
        : '',
      staffName: a.staff?.user
        ? `${a.staff.user.firstName} ${a.staff.user.lastName}`
        : '',
      treatmentName: a.treatment?.name,
    };
  }

  private async checkExists(id: string, clinicId: string): Promise<any> {
    const a = await this.prisma.appointment.findFirst({
      where: { id, clinicId },
    });
    if (!a) throw new NotFoundException('Appointment not found');
    return a;
  }

  private async validateEntities(
    patientId: string,
    staffId: string,
    treatmentId: string | undefined,
    clinicId: string,
  ): Promise<void> {
    const patient = await this.prisma.patient.findFirst({
      where: { id: patientId, clinicId },
    });
    if (!patient || !patient.isActive)
      throw new BadRequestException('Patient not found or inactive');
    const staff = await this.prisma.staffMember.findFirst({
      where: { id: staffId, clinicId },
    });
    if (!staff || !staff.isActive)
      throw new BadRequestException('Staff not found or inactive');
    if (treatmentId) await this.validateTreatment(treatmentId, clinicId);
  }

  private async validateTreatment(id: string, clinicId: string): Promise<void> {
    const t = await this.prisma.treatment.findFirst({
      where: { id, clinicId },
    });
    if (!t || !t.isActive)
      throw new BadRequestException('Treatment not found or inactive');
  }

  private validateTimes(
    startAt: string,
    endAt: string,
    duration: number,
  ): void {
    const start = new Date(startAt),
      end = new Date(endAt);
    if (isNaN(start.getTime()) || isNaN(end.getTime()))
      throw new BadRequestException('Invalid date format');
    if (end <= start)
      throw new BadRequestException('End time must be after start time');
    if (duration <= 0)
      throw new BadRequestException('Duration must be positive');
    if (start < new Date())
      throw new BadRequestException('Cannot schedule appointments in the past');
  }

  private async checkConflict(
    staffId: string,
    startAt: Date,
    endAt: Date,
    clinicId: string,
    excludeId?: string,
    client: Prisma.TransactionClient | PrismaService = this.prisma,
  ): Promise<void> {
    const where: Prisma.AppointmentWhereInput = {
      staffId,
      clinicId,
      status: { not: AppointmentStatus.CANCELLED },
      AND: [{ startAt: { lt: endAt } }, { endAt: { gt: startAt } }],
    };
    if (excludeId) where.id = { not: excludeId };
    const conflict = await client.appointment.findFirst({ where });
    if (conflict)
      throw new ConflictException(
        `Time conflict: ${conflict.startAt.toISOString()} - ${conflict.endAt.toISOString()}`,
      );
  }
}
