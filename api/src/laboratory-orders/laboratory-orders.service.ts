import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import {
  LaboratoryOrderStatus as PrismaLaboratoryOrderStatus,
  type AuditAction,
} from 'src/generated/prisma/enums';
import type {
  LaboratoryOrderInclude,
  LaboratoryOrderUncheckedUpdateInput,
  LaboratoryOrderWhereInput,
  LaboratoryWhereInput,
} from 'src/generated/prisma/models';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import {
  CancelLaboratoryOrderInput,
  CreateLaboratoryInput,
  CreateLaboratoryOrderInput,
  LaboratoryFilterInput,
  LaboratoryOrderFilterInput,
  MarkLaboratoryOrderDeliveredInput,
  MarkLaboratoryOrderSentInput,
  UpdateLaboratoryInput,
  UpdateLaboratoryOrderInput,
} from './dto/laboratory-order.input';
import {
  LaboratoryOrderPagePayload,
  LaboratoryOrderPayload,
  LaboratoryOrderStatus as GqlLaboratoryOrderStatus,
  LaboratoryOrderSummaryPayload,
  LaboratoryPagePayload,
  LaboratoryPayload,
} from './dto/laboratory-order.payload';

type DecimalLike = number | string | { toString(): string } | null | undefined;
type LaboratoryInputData = {
  name?: string;
  contactName?: string;
  phone?: string;
  email?: string;
  address?: string;
  specialties?: string[];
  estimatedTurnaroundDays?: number;
  notes?: string;
};
type CreateLaboratoryData = LaboratoryInputData & { name: string };
type DbClient = Pick<
  PrismaService,
  'laboratory' | 'laboratoryOrder' | 'laboratoryOrderHistory' | 'auditLog'
>;

interface LaboratoryRecord {
  id: string;
  name: string;
  contactName?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  specialties?: string[];
  estimatedTurnaroundDays?: number | null;
  notes?: string | null;
  isActive: boolean;
  createdById: string;
  updatedById?: string | null;
  deactivatedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface OrderHistoryRecord {
  id: string;
  orderId: string;
  action: string;
  fromStatus?: PrismaLaboratoryOrderStatus | null;
  toStatus?: PrismaLaboratoryOrderStatus | null;
  notes?: string | null;
  changedById: string;
  createdAt: Date;
}

interface LaboratoryOrderRecord {
  id: string;
  patientId: string;
  patient?: { firstName: string; lastName: string };
  staffId: string;
  staff?: { user?: { firstName: string; lastName: string } | null };
  laboratoryId: string;
  laboratory?: { name: string };
  treatmentId?: string | null;
  treatment?: { name: string } | null;
  treatmentPlanId?: string | null;
  treatmentPlanItemId?: string | null;
  appointmentId?: string | null;
  orderNumber: string;
  workType: string;
  toothNumbers: number[];
  description: string;
  material?: string | null;
  shade?: string | null;
  status: PrismaLaboratoryOrderStatus;
  requestedAt?: Date | null;
  sentAt?: Date | null;
  expectedDeliveryAt?: Date | null;
  readyAt?: Date | null;
  receivedAt?: Date | null;
  deliveredAt?: Date | null;
  cancelledAt?: Date | null;
  cancellationReason?: string | null;
  estimatedCost?: DecimalLike;
  finalCost?: DecimalLike;
  clinicalNotes?: string | null;
  internalNotes?: string | null;
  createdById: string;
  updatedById?: string | null;
  archivedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  history?: OrderHistoryRecord[];
}

const ORDER_INCLUDE = {
  patient: true,
  staff: { include: { user: true } },
  laboratory: true,
  treatment: true,
  treatmentPlan: true,
  treatmentPlanItem: true,
  appointment: true,
  history: { orderBy: { createdAt: 'desc' } },
} satisfies LaboratoryOrderInclude;

const FINAL_STATUSES: PrismaLaboratoryOrderStatus[] = [
  PrismaLaboratoryOrderStatus.READY,
  PrismaLaboratoryOrderStatus.DELIVERED,
  PrismaLaboratoryOrderStatus.CANCELLED,
];

const VALID_TEETH = new Set([
  11, 12, 13, 14, 15, 16, 17, 18, 21, 22, 23, 24, 25, 26, 27, 28, 31, 32, 33,
  34, 35, 36, 37, 38, 41, 42, 43, 44, 45, 46, 47, 48,
]);

@Injectable()
export class LaboratoryOrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async listLaboratories(
    clinicId: string,
    filter?: LaboratoryFilterInput,
    skip = 0,
    take = 20,
  ): Promise<LaboratoryPagePayload> {
    take = Math.min(take, 100);
    // Laboratories owned by this clinic or shared (clinicId null).
    const where: LaboratoryWhereInput = {
      OR: [{ clinicId }, { clinicId: null }],
    };
    if (filter?.isActive !== undefined) where.isActive = filter.isActive;
    if (filter?.search) {
      where.OR = [
        { name: { contains: filter.search, mode: 'insensitive' } },
        { contactName: { contains: filter.search, mode: 'insensitive' } },
        { phone: { contains: filter.search, mode: 'insensitive' } },
        { email: { contains: filter.search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.laboratory.findMany({
        where,
        skip,
        take,
        orderBy: { name: 'asc' },
      }),
      this.prisma.laboratory.count({ where }),
    ]);

    return {
      items: items.map((item) => this.mapLaboratory(item)),
      total,
      skip,
      take,
    };
  }

  async findLaboratoryById(
    id: string,
    clinicId: string,
  ): Promise<LaboratoryPayload> {
    const laboratory = await this.prisma.laboratory.findFirst({
      where: { id, OR: [{ clinicId }, { clinicId: null }] },
    });
    if (!laboratory) throw new NotFoundException('Laboratory not found');
    return this.mapLaboratory(laboratory);
  }

  async createLaboratory(
    input: CreateLaboratoryInput,
    userId: string,
    clinicId: string,
  ): Promise<LaboratoryPayload> {
    this.validateContact(input.email, input.phone);
    const normalized = this.normalizeLaboratoryInput(input);
    const duplicate = await this.prisma.laboratory.findFirst({
      where: {
        name: { equals: normalized.name, mode: 'insensitive' },
        OR: [{ clinicId }, { clinicId: null }],
      },
    });
    if (duplicate) throw new ConflictException('Laboratory already exists');

    return this.prisma.$transaction(async (tx) => {
      const laboratory = await tx.laboratory.create({
        data: {
          ...normalized,
          clinicId,
          specialties: normalized.specialties ?? [],
          createdById: userId,
          updatedById: userId,
        },
      });
      await this.logAudit(
        tx,
        userId,
        'LABORATORY_CREATED',
        'Laboratory',
        laboratory.id,
        undefined,
        clinicId,
      );
      return this.mapLaboratory(laboratory);
    });
  }

  async updateLaboratory(
    id: string,
    input: UpdateLaboratoryInput,
    userId: string,
    clinicId: string,
  ): Promise<LaboratoryPayload> {
    const existing = await this.prisma.laboratory.findFirst({
      where: { id, OR: [{ clinicId }, { clinicId: null }] },
    });
    if (!existing) throw new NotFoundException('Laboratory not found');
    this.validateContact(input.email, input.phone);
    const data = this.normalizeLaboratoryInput(input);

    if (data.name && data.name !== existing.name) {
      const duplicate = await this.prisma.laboratory.findFirst({
        where: {
          id: { not: id },
          name: { equals: data.name, mode: 'insensitive' },
          OR: [{ clinicId }, { clinicId: null }],
        },
      });
      if (duplicate) throw new ConflictException('Laboratory already exists');
    }

    return this.prisma.$transaction(async (tx) => {
      const laboratory = await tx.laboratory.update({
        where: { id },
        data: { ...data, updatedById: userId },
      });
      await this.logAudit(
        tx,
        userId,
        'LABORATORY_UPDATED',
        'Laboratory',
        id,
        undefined,
        clinicId,
      );
      return this.mapLaboratory(laboratory);
    });
  }

  async deactivateLaboratory(
    id: string,
    userId: string,
    clinicId: string,
  ): Promise<LaboratoryPayload> {
    await this.ensureLaboratory(id, false, clinicId);
    return this.prisma.$transaction(async (tx) => {
      const laboratory = await tx.laboratory.update({
        where: { id },
        data: {
          isActive: false,
          deactivatedAt: new Date(),
          updatedById: userId,
        },
      });
      await this.logAudit(
        tx,
        userId,
        'LABORATORY_DEACTIVATED',
        'Laboratory',
        id,
        undefined,
        clinicId,
      );
      return this.mapLaboratory(laboratory);
    });
  }

  async reactivateLaboratory(
    id: string,
    userId: string,
    clinicId: string,
  ): Promise<LaboratoryPayload> {
    await this.ensureLaboratory(id, false, clinicId);
    return this.prisma.$transaction(async (tx) => {
      const laboratory = await tx.laboratory.update({
        where: { id },
        data: { isActive: true, deactivatedAt: null, updatedById: userId },
      });
      await this.logAudit(
        tx,
        userId,
        'LABORATORY_REACTIVATED',
        'Laboratory',
        id,
        undefined,
        clinicId,
      );
      return this.mapLaboratory(laboratory);
    });
  }

  async listOrders(
    clinicId: string,
    filter?: LaboratoryOrderFilterInput,
    skip = 0,
    take = 20,
    canReadCosts = true,
  ): Promise<LaboratoryOrderPagePayload> {
    take = Math.min(take, 100);
    const where = this.buildOrderWhere(filter, clinicId);
    const [items, total] = await Promise.all([
      this.prisma.laboratoryOrder.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: ORDER_INCLUDE,
      }),
      this.prisma.laboratoryOrder.count({ where }),
    ]);
    return {
      items: items.map((item) => this.mapOrder(item, canReadCosts)),
      total,
      skip,
      take,
    };
  }

  listOrdersByPatient(
    patientId: string,
    clinicId: string,
    filter?: LaboratoryOrderFilterInput,
    skip = 0,
    take = 20,
    canReadCosts = true,
  ): Promise<LaboratoryOrderPagePayload> {
    return this.listOrders(
      clinicId,
      { ...filter, patientId },
      skip,
      take,
      canReadCosts,
    );
  }

  async findOrderById(
    id: string,
    clinicId: string,
    canReadCosts = true,
  ): Promise<LaboratoryOrderPayload> {
    const order = await this.findOrderRecord(id, clinicId);
    return this.mapOrder(order, canReadCosts);
  }

  async createLaboratoryOrder(
    input: CreateLaboratoryOrderInput,
    userId: string,
    clinicId: string,
    canReadCosts = true,
  ): Promise<LaboratoryOrderPayload> {
    this.validateToothNumbers(input.toothNumbers);
    this.validateCosts(input.estimatedCost, input.finalCost);
    this.validateExpectedDeliveryDate(input.expectedDeliveryAt);
    await this.validateOrderRelations(input, clinicId);
    const orderNumber = await this.generateOrderNumber();

    return this.prisma.$transaction(async (tx) => {
      const order = await tx.laboratoryOrder.create({
        data: {
          clinicId,
          patientId: input.patientId,
          staffId: input.staffId,
          laboratoryId: input.laboratoryId,
          treatmentId: input.treatmentId || undefined,
          treatmentPlanId: input.treatmentPlanId || undefined,
          treatmentPlanItemId: input.treatmentPlanItemId || undefined,
          appointmentId: input.appointmentId || undefined,
          orderNumber,
          workType: input.workType.trim().toUpperCase(),
          toothNumbers: input.toothNumbers,
          description: input.description.trim(),
          material: this.optionalTrim(input.material),
          shade: this.optionalTrim(input.shade),
          expectedDeliveryAt: input.expectedDeliveryAt
            ? new Date(input.expectedDeliveryAt)
            : undefined,
          estimatedCost: input.estimatedCost,
          finalCost: input.finalCost,
          clinicalNotes: this.optionalTrim(input.clinicalNotes),
          internalNotes: this.optionalTrim(input.internalNotes),
          createdById: userId,
          updatedById: userId,
        },
        include: ORDER_INCLUDE,
      });
      await this.writeHistory(
        tx,
        order.id,
        'CREATED',
        null,
        order.status,
        userId,
      );
      await this.logAudit(
        tx,
        userId,
        'LABORATORY_ORDER_CREATED',
        'LaboratoryOrder',
        order.id,
        {
          patientId: input.patientId,
          orderNumber,
        },
        clinicId,
      );
      return this.mapOrder(order, canReadCosts);
    });
  }

  async updateLaboratoryOrder(
    id: string,
    input: UpdateLaboratoryOrderInput,
    userId: string,
    clinicId: string,
    canReadCosts = true,
  ): Promise<LaboratoryOrderPayload> {
    const existing = await this.findOrderRecord(id, clinicId);
    if (
      existing.status === PrismaLaboratoryOrderStatus.CANCELLED ||
      existing.status === PrismaLaboratoryOrderStatus.DELIVERED
    ) {
      throw new BadRequestException(`Cannot update a ${existing.status} order`);
    }
    this.validateExpectedDeliveryDate(
      input.expectedDeliveryAt,
      existing.expectedDeliveryAt,
    );

    const merged = {
      patientId: existing.patientId,
      staffId: input.staffId ?? existing.staffId,
      laboratoryId: input.laboratoryId ?? existing.laboratoryId,
      treatmentId: input.treatmentId ?? existing.treatmentId ?? undefined,
      treatmentPlanId:
        input.treatmentPlanId ?? existing.treatmentPlanId ?? undefined,
      treatmentPlanItemId:
        input.treatmentPlanItemId ?? existing.treatmentPlanItemId ?? undefined,
      appointmentId: input.appointmentId ?? existing.appointmentId ?? undefined,
      toothNumbers: input.toothNumbers ?? existing.toothNumbers,
    };
    this.validateToothNumbers(merged.toothNumbers);
    this.validateCosts(input.estimatedCost, input.finalCost);
    await this.validateOrderRelations(merged, clinicId, id);

    const data: LaboratoryOrderUncheckedUpdateInput = { updatedById: userId };
    if (input.staffId !== undefined) data.staffId = input.staffId;
    if (input.laboratoryId !== undefined)
      data.laboratoryId = input.laboratoryId;
    if (input.treatmentId !== undefined) data.treatmentId = input.treatmentId;
    if (input.treatmentPlanId !== undefined)
      data.treatmentPlanId = input.treatmentPlanId;
    if (input.treatmentPlanItemId !== undefined)
      data.treatmentPlanItemId = input.treatmentPlanItemId;
    if (input.appointmentId !== undefined)
      data.appointmentId = input.appointmentId;
    if (input.workType !== undefined)
      data.workType = input.workType.trim().toUpperCase();
    if (input.toothNumbers !== undefined)
      data.toothNumbers = input.toothNumbers;
    if (input.description !== undefined)
      data.description = input.description.trim();
    if (input.material !== undefined)
      data.material = this.optionalTrim(input.material);
    if (input.shade !== undefined) data.shade = this.optionalTrim(input.shade);
    if (input.expectedDeliveryAt !== undefined)
      data.expectedDeliveryAt = new Date(input.expectedDeliveryAt);
    if (input.estimatedCost !== undefined)
      data.estimatedCost = input.estimatedCost;
    if (input.finalCost !== undefined) data.finalCost = input.finalCost;
    if (input.clinicalNotes !== undefined)
      data.clinicalNotes = this.optionalTrim(input.clinicalNotes);
    if (input.internalNotes !== undefined)
      data.internalNotes = this.optionalTrim(input.internalNotes);

    return this.prisma.$transaction(async (tx) => {
      const order = await tx.laboratoryOrder.update({
        where: { id },
        data,
        include: ORDER_INCLUDE,
      });
      await this.writeHistory(
        tx,
        id,
        'UPDATED',
        existing.status,
        order.status,
        userId,
      );
      await this.logAudit(
        tx,
        userId,
        'LABORATORY_ORDER_UPDATED',
        'LaboratoryOrder',
        id,
        undefined,
        clinicId,
      );
      await this.auditFieldChanges(tx, existing, input, userId, clinicId);
      return this.mapOrder(order, canReadCosts);
    });
  }

  requestOrder(
    id: string,
    userId: string,
    clinicId: string,
    canReadCosts = true,
  ): Promise<LaboratoryOrderPayload> {
    return this.transitionOrder(
      id,
      PrismaLaboratoryOrderStatus.DRAFT,
      PrismaLaboratoryOrderStatus.REQUESTED,
      { requestedAt: new Date(), updatedById: userId },
      userId,
      'LABORATORY_ORDER_REQUESTED',
      clinicId,
      canReadCosts,
    );
  }

  markSent(
    id: string,
    input: MarkLaboratoryOrderSentInput,
    userId: string,
    clinicId: string,
    canReadCosts = true,
  ): Promise<LaboratoryOrderPayload> {
    if (!input.sentAt) throw new BadRequestException('Sent date is required');
    return this.transitionOrder(
      id,
      PrismaLaboratoryOrderStatus.REQUESTED,
      PrismaLaboratoryOrderStatus.SENT,
      { sentAt: new Date(input.sentAt), updatedById: userId },
      userId,
      'LABORATORY_ORDER_SENT',
      clinicId,
      canReadCosts,
    );
  }

  markInProgress(
    id: string,
    userId: string,
    clinicId: string,
    canReadCosts = true,
  ): Promise<LaboratoryOrderPayload> {
    return this.transitionOrder(
      id,
      PrismaLaboratoryOrderStatus.SENT,
      PrismaLaboratoryOrderStatus.IN_PROGRESS,
      { updatedById: userId },
      userId,
      'LABORATORY_ORDER_IN_PROGRESS',
      clinicId,
      canReadCosts,
    );
  }

  markReady(
    id: string,
    userId: string,
    clinicId: string,
    canReadCosts = true,
  ): Promise<LaboratoryOrderPayload> {
    return this.transitionOrder(
      id,
      PrismaLaboratoryOrderStatus.IN_PROGRESS,
      PrismaLaboratoryOrderStatus.READY,
      { readyAt: new Date(), updatedById: userId },
      userId,
      'LABORATORY_ORDER_READY',
      clinicId,
      canReadCosts,
    );
  }

  async markDelivered(
    id: string,
    input: MarkLaboratoryOrderDeliveredInput,
    userId: string,
    clinicId: string,
    canReadCosts = true,
  ): Promise<LaboratoryOrderPayload> {
    this.validateCosts(undefined, input.finalCost);
    const receivedAt = input.receivedAt
      ? new Date(input.receivedAt)
      : new Date();
    const deliveredAt = input.deliveredAt
      ? new Date(input.deliveredAt)
      : receivedAt;
    const data: LaboratoryOrderUncheckedUpdateInput = {
      receivedAt,
      deliveredAt,
      updatedById: userId,
    };
    if (input.finalCost !== undefined) data.finalCost = input.finalCost;
    const result = await this.transitionOrder(
      id,
      PrismaLaboratoryOrderStatus.READY,
      PrismaLaboratoryOrderStatus.DELIVERED,
      data,
      userId,
      'LABORATORY_ORDER_DELIVERED',
      clinicId,
      canReadCosts,
      input.notes,
    );
    return result;
  }

  async cancelOrder(
    id: string,
    input: CancelLaboratoryOrderInput,
    userId: string,
    clinicId: string,
    canReadCosts = true,
  ): Promise<LaboratoryOrderPayload> {
    const reason = input.reason?.trim();
    if (!reason)
      throw new BadRequestException('Cancellation reason is required');
    const existing = await this.findOrderRecord(id, clinicId);
    if (existing.status === PrismaLaboratoryOrderStatus.DELIVERED) {
      throw new BadRequestException('Delivered orders cannot be cancelled');
    }
    if (existing.status === PrismaLaboratoryOrderStatus.CANCELLED) {
      throw new BadRequestException('Order is already cancelled');
    }

    return this.prisma.$transaction(async (tx) => {
      const order = await tx.laboratoryOrder.update({
        where: { id },
        data: {
          status: PrismaLaboratoryOrderStatus.CANCELLED,
          cancelledAt: new Date(),
          cancellationReason: reason,
          updatedById: userId,
        },
        include: ORDER_INCLUDE,
      });
      await this.writeHistory(
        tx,
        id,
        'CANCELLED',
        existing.status,
        PrismaLaboratoryOrderStatus.CANCELLED,
        userId,
        reason,
      );
      await this.logAudit(
        tx,
        userId,
        'LABORATORY_ORDER_CANCELLED',
        'LaboratoryOrder',
        id,
        {
          reason,
        },
        clinicId,
      );
      return this.mapOrder(order, canReadCosts);
    });
  }

  async getSummary(clinicId: string): Promise<LaboratoryOrderSummaryPayload> {
    const now = new Date();
    const soon = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    const openStatus = { notIn: FINAL_STATUSES };
    const [
      total,
      overdueCount,
      dueSoonCount,
      readyForPickupCount,
      cancelledCount,
    ] = await Promise.all([
      this.prisma.laboratoryOrder.count({ where: { archivedAt: null, clinicId } }),
      this.prisma.laboratoryOrder.count({
        where: {
          archivedAt: null,
          clinicId,
          expectedDeliveryAt: { lt: now },
          status: openStatus,
        },
      }),
      this.prisma.laboratoryOrder.count({
        where: {
          archivedAt: null,
          clinicId,
          expectedDeliveryAt: { gte: now, lte: soon },
          status: openStatus,
        },
      }),
      this.prisma.laboratoryOrder.count({
        where: {
          archivedAt: null,
          clinicId,
          status: PrismaLaboratoryOrderStatus.READY,
        },
      }),
      this.prisma.laboratoryOrder.count({
        where: {
          archivedAt: null,
          clinicId,
          status: PrismaLaboratoryOrderStatus.CANCELLED,
        },
      }),
    ]);
    return {
      total,
      overdueCount,
      dueSoonCount,
      readyForPickupCount,
      cancelledCount,
    };
  }

  private async transitionOrder(
    id: string,
    from: PrismaLaboratoryOrderStatus,
    to: PrismaLaboratoryOrderStatus,
    data: LaboratoryOrderUncheckedUpdateInput,
    userId: string,
    auditAction: AuditAction,
    clinicId: string,
    canReadCosts: boolean,
    notes?: string,
  ): Promise<LaboratoryOrderPayload> {
    const existing = await this.findOrderRecord(id, clinicId);
    if (existing.status === PrismaLaboratoryOrderStatus.CANCELLED) {
      throw new BadRequestException('Cancelled orders cannot advance');
    }
    if (existing.status !== from) {
      throw new BadRequestException(
        `Cannot transition ${existing.status} to ${to}`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const order = await tx.laboratoryOrder.update({
        where: { id },
        data: { ...data, status: to },
        include: ORDER_INCLUDE,
      });
      await this.writeHistory(tx, id, to, from, to, userId, notes);
      await this.logAudit(
        tx,
        userId,
        auditAction,
        'LaboratoryOrder',
        id,
        {
          fromStatus: from,
          toStatus: to,
        },
        clinicId,
      );
      return this.mapOrder(order, canReadCosts);
    });
  }

  private async validateOrderRelations(
    input: {
      patientId: string;
      staffId: string;
      laboratoryId: string;
      treatmentId?: string | null;
      treatmentPlanId?: string | null;
      treatmentPlanItemId?: string | null;
      appointmentId?: string | null;
      toothNumbers?: number[];
    },
    clinicId: string,
    currentOrderId?: string,
  ): Promise<void> {
    const patient = await this.prisma.patient.findFirst({
      where: { id: input.patientId, clinicId },
    });
    if (!patient || patient.deletedAt)
      throw new NotFoundException('Patient not found');
    if (!patient.isActive) throw new BadRequestException('Patient is inactive');

    const staff = await this.prisma.staffMember.findFirst({
      where: { id: input.staffId, clinicId },
    });
    if (!staff) throw new NotFoundException('Dentist not found');
    if (!staff.isActive) throw new BadRequestException('Dentist is inactive');

    await this.ensureLaboratory(input.laboratoryId, true, clinicId);

    if (input.treatmentId) {
      const treatment = await this.prisma.treatment.findFirst({
        where: { id: input.treatmentId, clinicId },
      });
      if (!treatment || !treatment.isActive) {
        throw new BadRequestException('Treatment not found or inactive');
      }
    }

    if (input.treatmentPlanId) {
      const plan = await this.prisma.treatmentPlan.findFirst({
        where: { id: input.treatmentPlanId, clinicId },
      });
      if (!plan || plan.archivedAt)
        throw new NotFoundException('Treatment plan not found');
      if (plan.patientId !== input.patientId) {
        throw new BadRequestException(
          'Treatment plan belongs to a different patient',
        );
      }
    }

    if (input.treatmentPlanItemId) {
      if (!input.treatmentPlanId) {
        throw new BadRequestException(
          'Treatment plan is required when linking an item',
        );
      }
      const item = await this.prisma.treatmentPlanItem.findFirst({
        where: { id: input.treatmentPlanItemId, treatmentPlan: { clinicId } },
      });
      if (!item || item.archivedAt) {
        throw new NotFoundException('Treatment plan item not found');
      }
      if (item.treatmentPlanId !== input.treatmentPlanId) {
        throw new BadRequestException(
          'Treatment plan item belongs to another plan',
        );
      }
    }

    if (input.appointmentId) {
      const appointment = await this.prisma.appointment.findFirst({
        where: { id: input.appointmentId, clinicId },
      });
      if (!appointment) throw new NotFoundException('Appointment not found');
      if (appointment.patientId !== input.patientId) {
        throw new BadRequestException(
          'Appointment belongs to a different patient',
        );
      }
    }

    if (input.treatmentPlanItemId) {
      const duplicate = await this.prisma.laboratoryOrder.findFirst({
        where: {
          ...(currentOrderId ? { id: { not: currentOrderId } } : {}),
          clinicId,
          treatmentPlanItemId: input.treatmentPlanItemId,
          archivedAt: null,
          status: { not: PrismaLaboratoryOrderStatus.CANCELLED },
        },
      });
      if (duplicate) {
        throw new ConflictException(
          'Treatment plan item already has an active order',
        );
      }
    }
  }

  private async ensureLaboratory(
    id: string,
    requireActive: boolean,
    clinicId?: string,
  ): Promise<LaboratoryRecord> {
    const laboratory = await this.prisma.laboratory.findFirst({
      where: {
        id,
        ...(clinicId
          ? { OR: [{ clinicId }, { clinicId: null }] }
          : {}),
      },
    });
    if (!laboratory) throw new NotFoundException('Laboratory not found');
    if (requireActive && !laboratory.isActive) {
      throw new BadRequestException('Laboratory is inactive');
    }
    return laboratory;
  }

  private async findOrderRecord(
    id: string,
    clinicId: string,
  ): Promise<LaboratoryOrderRecord> {
    const order = await this.prisma.laboratoryOrder.findFirst({
      where: { id, clinicId },
      include: ORDER_INCLUDE,
    });
    if (!order || order.archivedAt)
      throw new NotFoundException('Laboratory order not found');
    return order;
  }

  private buildOrderWhere(
    filter: LaboratoryOrderFilterInput | undefined,
    clinicId: string,
  ): LaboratoryOrderWhereInput {
    const where: LaboratoryOrderWhereInput = { archivedAt: null, clinicId };
    if (filter?.status)
      where.status = filter.status as PrismaLaboratoryOrderStatus;
    if (filter?.patientId) where.patientId = filter.patientId;
    if (filter?.staffId) where.staffId = filter.staffId;
    if (filter?.laboratoryId) where.laboratoryId = filter.laboratoryId;
    if (filter?.treatmentId) where.treatmentId = filter.treatmentId;
    if (filter?.treatmentPlanId) where.treatmentPlanId = filter.treatmentPlanId;
    if (filter?.treatmentPlanItemId)
      where.treatmentPlanItemId = filter.treatmentPlanItemId;
    if (filter?.fromDate || filter?.toDate) {
      where.createdAt = {
        ...(filter.fromDate ? { gte: new Date(filter.fromDate) } : {}),
        ...(filter.toDate ? { lte: new Date(filter.toDate) } : {}),
      };
    }
    if (filter?.overdue) {
      where.expectedDeliveryAt = { lt: new Date() };
      where.status = { notIn: FINAL_STATUSES };
    }
    if (filter?.search) {
      where.OR = [
        { orderNumber: { contains: filter.search, mode: 'insensitive' } },
        { workType: { contains: filter.search, mode: 'insensitive' } },
        { description: { contains: filter.search, mode: 'insensitive' } },
        {
          laboratory: {
            name: { contains: filter.search, mode: 'insensitive' },
          },
        },
        {
          patient: {
            firstName: { contains: filter.search, mode: 'insensitive' },
          },
        },
        {
          patient: {
            lastName: { contains: filter.search, mode: 'insensitive' },
          },
        },
      ];
    }
    return where;
  }

  private validateContact(email?: string, phone?: string): void {
    if (email && !email.includes('@'))
      throw new BadRequestException('Invalid email');
    if (phone && !/^[+()\d\s-]{7,25}$/.test(phone)) {
      throw new BadRequestException('Invalid phone');
    }
  }

  private validateToothNumbers(toothNumbers: number[]): void {
    if (!toothNumbers.length)
      throw new BadRequestException('At least one tooth is required');
    const unique = new Set(toothNumbers);
    if (unique.size !== toothNumbers.length) {
      throw new BadRequestException('Tooth numbers must be unique');
    }
    const invalid = toothNumbers.find((tooth) => !VALID_TEETH.has(tooth));
    if (invalid)
      throw new BadRequestException(`Invalid tooth number: ${invalid}`);
  }

  private validateCosts(estimatedCost?: number, finalCost?: number): void {
    if (estimatedCost !== undefined && estimatedCost < 0) {
      throw new BadRequestException('Estimated cost cannot be negative');
    }
    if (finalCost !== undefined && finalCost < 0) {
      throw new BadRequestException('Final cost cannot be negative');
    }
  }

  private validateExpectedDeliveryDate(
    value?: string,
    currentValue?: Date | null,
  ): void {
    if (!value) return;
    const date = new Date(value);
    if (Number.isNaN(date.getTime()))
      throw new BadRequestException('Invalid expected delivery date');

    const proposedDate = value.slice(0, 10);
    const currentDate = currentValue?.toISOString().slice(0, 10);
    if (proposedDate === currentDate) return;

    const today = new Date().toISOString().slice(0, 10);
    if (proposedDate < today)
      throw new BadRequestException('Expected delivery date cannot be in the past');
  }

  private async generateOrderNumber(): Promise<string> {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    for (let attempt = 0; attempt < 8; attempt++) {
      const suffix = randomBytes(4).toString('hex').toUpperCase();
      const orderNumber = `LAB-${year}${month}-${suffix}`;
      const existing = await this.prisma.laboratoryOrder.findUnique({
        where: { orderNumber },
      });
      if (!existing) return orderNumber;
    }
    throw new ConflictException('Could not generate unique order number');
  }

  private normalizeLaboratoryInput(
    input: CreateLaboratoryInput,
  ): CreateLaboratoryData;
  private normalizeLaboratoryInput(
    input: UpdateLaboratoryInput,
  ): LaboratoryInputData;
  private normalizeLaboratoryInput(
    input: CreateLaboratoryInput | UpdateLaboratoryInput,
  ): LaboratoryInputData {
    return {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.contactName !== undefined
        ? { contactName: this.optionalTrim(input.contactName) }
        : {}),
      ...(input.phone !== undefined
        ? { phone: this.optionalTrim(input.phone) }
        : {}),
      ...(input.email !== undefined
        ? { email: this.optionalTrim(input.email)?.toLowerCase() }
        : {}),
      ...(input.address !== undefined
        ? { address: this.optionalTrim(input.address) }
        : {}),
      ...(input.specialties !== undefined
        ? { specialties: this.normalizeStringArray(input.specialties) }
        : {}),
      ...(input.estimatedTurnaroundDays !== undefined
        ? { estimatedTurnaroundDays: input.estimatedTurnaroundDays }
        : {}),
      ...(input.notes !== undefined
        ? { notes: this.optionalTrim(input.notes) }
        : {}),
    };
  }

  private normalizeStringArray(values?: string[]): string[] {
    return Array.from(
      new Set((values || []).map((value) => value.trim()).filter(Boolean)),
    );
  }

  private optionalTrim(value?: string | null): string | undefined {
    const trimmed = value?.trim();
    return trimmed || undefined;
  }

  private mapLaboratory(record: LaboratoryRecord): LaboratoryPayload {
    return {
      id: record.id,
      name: record.name,
      contactName: record.contactName ?? undefined,
      phone: record.phone ?? undefined,
      email: record.email ?? undefined,
      address: record.address ?? undefined,
      specialties: record.specialties || [],
      estimatedTurnaroundDays: record.estimatedTurnaroundDays ?? undefined,
      notes: record.notes ?? undefined,
      isActive: record.isActive,
      createdById: record.createdById,
      updatedById: record.updatedById ?? undefined,
      deactivatedAt: record.deactivatedAt ?? undefined,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  }

  private mapOrder(
    record: LaboratoryOrderRecord,
    canReadCosts: boolean,
  ): LaboratoryOrderPayload {
    const patientName = record.patient
      ? `${record.patient.firstName} ${record.patient.lastName}`
      : '';
    const dentistName = record.staff?.user
      ? `${record.staff.user.firstName} ${record.staff.user.lastName}`
      : '';

    return {
      id: record.id,
      patientId: record.patientId,
      patientName,
      staffId: record.staffId,
      dentistName,
      laboratoryId: record.laboratoryId,
      laboratoryName: record.laboratory?.name || '',
      treatmentId: record.treatmentId ?? undefined,
      treatmentName: record.treatment?.name ?? undefined,
      treatmentPlanId: record.treatmentPlanId ?? undefined,
      treatmentPlanItemId: record.treatmentPlanItemId ?? undefined,
      appointmentId: record.appointmentId ?? undefined,
      orderNumber: record.orderNumber,
      workType: record.workType,
      toothNumbers: record.toothNumbers,
      description: record.description,
      material: record.material ?? undefined,
      shade: record.shade ?? undefined,
      status: record.status as GqlLaboratoryOrderStatus,
      requestedAt: record.requestedAt ?? undefined,
      sentAt: record.sentAt ?? undefined,
      expectedDeliveryAt: record.expectedDeliveryAt ?? undefined,
      readyAt: record.readyAt ?? undefined,
      receivedAt: record.receivedAt ?? undefined,
      deliveredAt: record.deliveredAt ?? undefined,
      cancelledAt: record.cancelledAt ?? undefined,
      cancellationReason: record.cancellationReason ?? undefined,
      estimatedCost: canReadCosts
        ? this.decimalToNumber(record.estimatedCost)
        : undefined,
      finalCost: canReadCosts
        ? this.decimalToNumber(record.finalCost)
        : undefined,
      clinicalNotes: record.clinicalNotes ?? undefined,
      internalNotes: record.internalNotes ?? undefined,
      createdById: record.createdById,
      updatedById: record.updatedById ?? undefined,
      archivedAt: record.archivedAt ?? undefined,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
      isOverdue: this.isOverdue(record),
      isDueSoon: this.isDueSoon(record),
      isReadyForPickup: record.status === PrismaLaboratoryOrderStatus.READY,
      history: (record.history || []).map((history) => ({
        id: history.id,
        orderId: history.orderId,
        action: history.action,
        fromStatus: history.fromStatus
          ? (history.fromStatus as GqlLaboratoryOrderStatus)
          : undefined,
        toStatus: history.toStatus
          ? (history.toStatus as GqlLaboratoryOrderStatus)
          : undefined,
        notes: history.notes ?? undefined,
        changedById: history.changedById,
        createdAt: history.createdAt,
      })),
    };
  }

  private decimalToNumber(value: DecimalLike): number | undefined {
    if (value === null || value === undefined) return undefined;
    return Number(value.toString());
  }

  private isOverdue(record: LaboratoryOrderRecord): boolean {
    return Boolean(
      record.expectedDeliveryAt &&
        record.expectedDeliveryAt < new Date() &&
        !FINAL_STATUSES.includes(record.status),
    );
  }

  private isDueSoon(record: LaboratoryOrderRecord): boolean {
    if (!record.expectedDeliveryAt || FINAL_STATUSES.includes(record.status))
      return false;
    const now = new Date();
    const soon = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    return (
      record.expectedDeliveryAt >= now && record.expectedDeliveryAt <= soon
    );
  }

  private async writeHistory(
    tx: DbClient,
    orderId: string,
    action: string,
    fromStatus: PrismaLaboratoryOrderStatus | null,
    toStatus: PrismaLaboratoryOrderStatus | null,
    userId: string,
    notes?: string,
  ): Promise<void> {
    await tx.laboratoryOrderHistory.create({
      data: {
        orderId,
        action,
        fromStatus: fromStatus || undefined,
        toStatus: toStatus || undefined,
        notes: this.optionalTrim(notes),
        changedById: userId,
      },
    });
  }

  private async auditFieldChanges(
    tx: DbClient,
    existing: LaboratoryOrderRecord,
    input: UpdateLaboratoryOrderInput,
    userId: string,
    clinicId: string,
  ): Promise<void> {
    if (input.estimatedCost !== undefined || input.finalCost !== undefined) {
      await this.logAudit(
        tx,
        userId,
        'LABORATORY_ORDER_COST_CHANGED',
        'LaboratoryOrder',
        existing.id,
        undefined,
        clinicId,
      );
    }
    if (input.laboratoryId && input.laboratoryId !== existing.laboratoryId) {
      await this.logAudit(
        tx,
        userId,
        'LABORATORY_ORDER_LABORATORY_CHANGED',
        'LaboratoryOrder',
        existing.id,
        undefined,
        clinicId,
      );
    }
    if (input.expectedDeliveryAt !== undefined) {
      await this.logAudit(
        tx,
        userId,
        'LABORATORY_ORDER_EXPECTED_DELIVERY_CHANGED',
        'LaboratoryOrder',
        existing.id,
        undefined,
        clinicId,
      );
    }
  }

  private async logAudit(
    tx: DbClient,
    userId: string,
    action: AuditAction,
    resourceType: string,
    resourceId: string,
    metadata?: Record<string, string | number | boolean | null>,
    clinicId?: string | null,
  ): Promise<void> {
    await tx.auditLog.create({
      data: {
        userId,
        clinicId: clinicId ?? undefined,
        action,
        resourceType,
        resourceId,
        metadata: (metadata ?? undefined) as never,
      },
    });
  }
}
