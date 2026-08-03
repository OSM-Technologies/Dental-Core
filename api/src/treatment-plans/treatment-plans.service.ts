import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import {
  CreateTreatmentPlanInput,
  UpdateTreatmentPlanInput,
  AddTreatmentPlanItemInput,
  UpdateTreatmentPlanItemInput,
  CancelTreatmentPlanInput,
  TreatmentPlanFilterInput,
  CompleteSessionInput,
  CreateTreatmentPlanPaymentInput,
} from './dto/treatment-plan.input';
import {
  TreatmentPlanPayload,
  TreatmentPlanItemPayload,
  TreatmentPlanSessionPayload,
  TreatmentPlanPagePayload,
  PaymentMethod,
  TreatmentPlanPaymentPayload,
} from './dto/treatment-plan.payload';
import type { Prisma } from '../generated/prisma/client';
import type { AuditAction } from '../generated/prisma/enums';

type TP = any;
type TPI = any;
type TPS = any;

@Injectable()
export class TreatmentPlansService {
  constructor(private readonly prisma: PrismaService) {}

  // ═══ Queries ═══

  async findByPatient(
    clinicId: string,
    patientId: string,
    filter?: TreatmentPlanFilterInput,
    skip = 0,
    take = 20,
  ): Promise<TreatmentPlanPagePayload> {
    const safeTake = Math.min(take, 100);
    const where: any = { patientId, clinicId, archivedAt: null };
    if (filter?.status) where.status = filter.status;
    if (filter?.search)
      where.title = { contains: filter.search, mode: 'insensitive' };
    const [items, total] = await Promise.all([
      this.prisma.treatmentPlan.findMany({
        where,
        skip,
        take: safeTake,
        orderBy: { createdAt: 'desc' },
        include: {
          items: { orderBy: { displayOrder: 'asc' } },
          sessions: { orderBy: { sessionNumber: 'asc' } },
          payments: true,
        },
      }),
      this.prisma.treatmentPlan.count({ where }),
    ]);
    return { items: items.map((p: TP) => this.mapPlan(p)), total, skip, take: safeTake };
  }

  async findById(id: string, clinicId: string): Promise<TreatmentPlanPayload> {
    const plan = await this.prisma.treatmentPlan.findFirst({
      where: { id, clinicId },
      include: {
        items: { orderBy: { displayOrder: 'asc' } },
        sessions: { orderBy: { sessionNumber: 'asc' } },
        payments: true,
      },
    });
    if (!plan || plan.archivedAt)
      throw new NotFoundException('Treatment plan not found');
    return this.mapPlan(plan);
  }

  // ═══ Plan CRUD ═══

  async create(
    input: CreateTreatmentPlanInput,
    userId: string,
    clinicId: string,
  ): Promise<TreatmentPlanPayload> {
    const patient = await this.prisma.patient.findFirst({
      where: { id: input.patientId, clinicId },
    });
    if (!patient || patient.deletedAt)
      throw new NotFoundException('Patient not found');
    if (!patient.isActive)
      throw new BadRequestException('Cannot create plan for inactive patient');
    if (input.clinicalRecordId) {
      const cr = await this.prisma.clinicalRecord.findFirst({
        where: { id: input.clinicalRecordId, clinicId },
      });
      if (!cr || cr.patientId !== input.patientId)
        throw new BadRequestException(
          'Clinical record does not belong to this patient',
        );
    }
    const plan = await this.prisma.treatmentPlan.create({
      data: {
        patientId: input.patientId,
        clinicId,
        clinicalRecordId: input.clinicalRecordId || undefined,
        title: input.title.trim(),
        description: input.description?.trim() || undefined,
        discountAmount: input.discountAmount || 0,
        createdById: userId,
        updatedById: userId,
      },
      include: { items: true, sessions: true, payments: true },
    });
    await this.logAudit(
      userId,
      'TREATMENT_PLAN_CREATED',
      'TreatmentPlan',
      plan.id,
      input.patientId,
      undefined,
      clinicId,
    );
    return this.mapPlan(plan);
  }

  async update(
    id: string,
    input: UpdateTreatmentPlanInput,
    userId: string,
    clinicId: string,
  ): Promise<TreatmentPlanPayload> {
    const plan = await this.prisma.treatmentPlan.findFirst({
      where: { id, clinicId },
    });
    if (!plan) throw new NotFoundException('Treatment plan not found');
    if (['COMPLETED', 'CANCELLED'].includes(plan.status))
      throw new BadRequestException(`Cannot edit a ${plan.status} plan`);
    const data: any = { updatedById: userId };
    if (input.title !== undefined) data.title = input.title.trim();
    if (input.description !== undefined)
      data.description = input.description?.trim() || null;
    if (input.discountAmount !== undefined)
      data.discountAmount = input.discountAmount;
    if (input.clinicalRecordId !== undefined)
      data.clinicalRecordId = input.clinicalRecordId || null;
    const updated = await this.prisma.treatmentPlan.update({
      where: { id },
      data,
      include: {
        items: { orderBy: { displayOrder: 'asc' } },
        sessions: { orderBy: { sessionNumber: 'asc' } },
        payments: true,
      },
    });
    await this.logAudit(
      userId,
      'TREATMENT_PLAN_UPDATED',
      'TreatmentPlan',
      id,
      plan.patientId,
      undefined,
      clinicId,
    );
    return this.mapPlan(updated);
  }

  // ═══ Items ═══

  async addItem(
    input: AddTreatmentPlanItemInput,
    userId: string,
    clinicId: string,
    canOverridePrice = false,
  ): Promise<TreatmentPlanPayload> {
    const plan = await this.prisma.treatmentPlan.findFirst({
      where: { id: input.treatmentPlanId, clinicId },
    });
    if (!plan) throw new NotFoundException('Plan not found');
    if (['COMPLETED', 'CANCELLED'].includes(plan.status))
      throw new BadRequestException(
        `Cannot add items to a ${plan.status} plan`,
      );
    const treatment = await this.prisma.treatment.findFirst({
      where: { id: input.treatmentId, clinicId },
    });
    if (!treatment || !treatment.isActive)
      throw new BadRequestException('Treatment not found or inactive');
    if (input.diagnosisId) {
      const diag = await this.prisma.diagnosis.findFirst({
        where: { id: input.diagnosisId, clinicalRecord: { clinicId } },
      });
      if (!diag || diag.clinicalRecordId !== plan.clinicalRecordId)
        throw new BadRequestException(
          'Diagnosis does not belong to this patient',
        );
    }
    if (input.toothNumber && (input.toothNumber < 11 || input.toothNumber > 48))
      throw new BadRequestException('Invalid tooth number');
    const qty = input.quantity || 1;
    if (qty < 1) throw new BadRequestException('Quantity must be >= 1');
    if (
      input.unitPrice !== undefined &&
      input.unitPrice !== Number(treatment.price) &&
      !canOverridePrice
    ) {
      throw new BadRequestException(
        'Financial permission is required to override the treatment price',
      );
    }
    const price = input.unitPrice ?? Number(treatment.price);
    if (price < 0) throw new BadRequestException('Price cannot be negative');
    const maxOrder = await this.prisma.treatmentPlanItem.aggregate({
      where: { treatmentPlanId: input.treatmentPlanId },
      _max: { displayOrder: true },
    });
    const snapshot = {
      name: treatment.name,
      description: treatment.description,
      price: Number(treatment.price),
      estimatedDuration: treatment.estimatedDuration,
    };
    await this.prisma.treatmentPlanItem.create({
      data: {
        treatmentPlanId: input.treatmentPlanId,
        treatmentId: input.treatmentId,
        diagnosisId: input.diagnosisId || undefined,
        toothNumber: input.toothNumber || undefined,
        quantity: qty,
        unitPrice: price,
        subtotal: price * qty,
        estimatedDurationMinutes:
          input.estimatedDurationMinutes ?? treatment.estimatedDuration,
        plannedSessions: input.plannedSessions || 1,
        completedSessions: 0,
        treatmentSnapshot: snapshot as Prisma.InputJsonValue,
        notes: input.notes?.trim() || undefined,
        displayOrder: (maxOrder._max.displayOrder || 0) + 1,
        createdById: userId,
        updatedById: userId,
      },
    });
    await this.logAudit(
      userId,
      'TREATMENT_PLAN_ITEM_ADDED',
      'TreatmentPlanItem',
      input.treatmentPlanId,
      plan.patientId,
      undefined,
      clinicId,
    );
    return this.findById(plan.id, clinicId);
  }

  async updateItem(
    id: string,
    input: UpdateTreatmentPlanItemInput,
    userId: string,
    clinicId: string,
    canOverridePrice = false,
  ): Promise<TreatmentPlanPayload> {
    const item = await this.prisma.treatmentPlanItem.findFirst({
      where: { id, treatmentPlan: { clinicId } },
      include: { treatmentPlan: true },
    });
    if (!item) throw new NotFoundException('Item not found');
    if (['COMPLETED', 'CANCELLED'].includes(item.treatmentPlan.status))
      throw new BadRequestException(`Plan is ${item.treatmentPlan.status}`);
    const data: any = { updatedById: userId };
    if (input.quantity !== undefined) {
      if (input.quantity < 1) throw new BadRequestException('Quantity >= 1');
      data.quantity = input.quantity;
    }
    if (input.unitPrice !== undefined) {
      if (input.unitPrice < 0) throw new BadRequestException('Price >= 0');
      if (input.unitPrice !== Number(item.unitPrice) && !canOverridePrice) {
        throw new BadRequestException(
          'Financial permission is required to override the treatment price',
        );
      }
      data.unitPrice = input.unitPrice;
    }
    if (input.plannedSessions !== undefined) {
      if (input.plannedSessions < 1)
        throw new BadRequestException('Sessions >= 1');
      data.plannedSessions = input.plannedSessions;
    }
    if (input.estimatedDurationMinutes !== undefined)
      data.estimatedDurationMinutes = input.estimatedDurationMinutes;
    if (input.notes !== undefined) data.notes = input.notes?.trim() || null;
    if (input.diagnosisId !== undefined)
      data.diagnosisId = input.diagnosisId || null;
    if (input.toothNumber !== undefined)
      data.toothNumber = input.toothNumber || null;
    if (data.quantity !== undefined || data.unitPrice !== undefined) {
      const qty = data.quantity ?? item.quantity;
      const price = data.unitPrice ?? Number(item.unitPrice);
      data.subtotal = qty * price;
    }
    await this.prisma.treatmentPlanItem.update({ where: { id }, data });
    return this.findById(item.treatmentPlanId, clinicId);
  }

  async archiveItem(
    id: string,
    userId: string,
    clinicId: string,
  ): Promise<TreatmentPlanPayload> {
    const item = await this.prisma.treatmentPlanItem.findFirst({
      where: { id, treatmentPlan: { clinicId } },
      include: { treatmentPlan: true },
    });
    if (!item) throw new NotFoundException('Item not found');
    if (['COMPLETED', 'CANCELLED'].includes(item.treatmentPlan.status))
      throw new BadRequestException(`Plan is ${item.treatmentPlan.status}`);
    await this.prisma.treatmentPlanItem.update({
      where: { id },
      data: { archivedAt: new Date(), updatedById: userId },
    });
    return this.findById(item.treatmentPlanId, clinicId);
  }

  // ═══ Status transitions ═══

  async approve(
    id: string,
    userId: string,
    clinicId: string,
  ): Promise<TreatmentPlanPayload> {
    const plan = await this.prisma.treatmentPlan.findFirst({
      where: { id, clinicId },
      include: { items: true },
    });
    if (!plan) throw new NotFoundException('Plan not found');
    if (plan.status !== 'PROPOSED')
      throw new BadRequestException(`Cannot approve a ${plan.status} plan`);
    if (plan.items.filter((i: TPI) => !i.archivedAt).length === 0)
      throw new BadRequestException('Plan must have at least one item');
    const updated = await this.prisma.treatmentPlan.update({
      where: { id },
      data: {
        status: 'APPROVED',
        approvedAt: new Date(),
        approvedById: userId,
        updatedById: userId,
      },
      include: {
        items: { orderBy: { displayOrder: 'asc' } },
        sessions: { orderBy: { sessionNumber: 'asc' } },
        payments: true,
      },
    });
    await this.logAudit(
      userId,
      'TREATMENT_PLAN_APPROVED',
      'TreatmentPlan',
      id,
      plan.patientId,
      undefined,
      clinicId,
    );
    return this.mapPlan(updated);
  }

  async start(
    id: string,
    userId: string,
    clinicId: string,
  ): Promise<TreatmentPlanPayload> {
    const plan = await this.prisma.treatmentPlan.findFirst({
      where: { id, clinicId },
    });
    if (!plan) throw new NotFoundException('Plan not found');
    if (plan.status !== 'APPROVED')
      throw new BadRequestException(`Cannot start a ${plan.status} plan`);
    const updated = await this.prisma.treatmentPlan.update({
      where: { id },
      data: {
        status: 'IN_PROGRESS',
        startedAt: new Date(),
        updatedById: userId,
      },
      include: {
        items: { orderBy: { displayOrder: 'asc' } },
        sessions: { orderBy: { sessionNumber: 'asc' } },
        payments: true,
      },
    });
    await this.logAudit(
      userId,
      'TREATMENT_PLAN_STARTED',
      'TreatmentPlan',
      id,
      plan.patientId,
      undefined,
      clinicId,
    );
    return this.mapPlan(updated);
  }

  async complete(
    id: string,
    userId: string,
    clinicId: string,
  ): Promise<TreatmentPlanPayload> {
    const plan = await this.prisma.treatmentPlan.findFirst({
      where: { id, clinicId },
      include: { items: true, sessions: true, payments: true },
    });
    if (!plan) throw new NotFoundException('Plan not found');
    if (plan.status !== 'IN_PROGRESS')
      throw new BadRequestException(`Cannot complete a ${plan.status} plan`);
    const activeItems = plan.items.filter((i: TPI) => !i.archivedAt);
    const allDone = activeItems.every(
      (i: TPI) => i.completedSessions >= i.plannedSessions,
    );
    if (!allDone)
      throw new BadRequestException('Not all planned sessions are completed');
    const updated = await this.prisma.treatmentPlan.update({
      where: { id },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
        updatedById: userId,
      },
      include: {
        items: { orderBy: { displayOrder: 'asc' } },
        sessions: { orderBy: { sessionNumber: 'asc' } },
        payments: true,
      },
    });
    await this.logAudit(
      userId,
      'TREATMENT_PLAN_COMPLETED',
      'TreatmentPlan',
      id,
      plan.patientId,
      undefined,
      clinicId,
    );
    return this.mapPlan(updated);
  }

  async cancel(
    id: string,
    input: CancelTreatmentPlanInput,
    userId: string,
    clinicId: string,
  ): Promise<TreatmentPlanPayload> {
    if (!input.reason?.trim())
      throw new BadRequestException('Cancellation reason is required');
    const plan = await this.prisma.treatmentPlan.findFirst({
      where: { id, clinicId },
    });
    if (!plan) throw new NotFoundException('Plan not found');
    if (['COMPLETED', 'CANCELLED'].includes(plan.status))
      throw new BadRequestException(`Cannot cancel a ${plan.status} plan`);
    const updated = await this.prisma.treatmentPlan.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
        cancellationReason: input.reason.trim(),
        cancelledById: userId,
        updatedById: userId,
      },
      include: {
        items: { orderBy: { displayOrder: 'asc' } },
        sessions: { orderBy: { sessionNumber: 'asc' } },
        payments: true,
      },
    });
    await this.logAudit(
      userId,
      'TREATMENT_PLAN_CANCELLED',
      'TreatmentPlan',
      id,
      plan.patientId,
      { reason: input.reason.trim() },
      clinicId,
    );
    return this.mapPlan(updated);
  }

  // ═══ Payments ═══

  async listPayments(
    treatmentPlanId: string,
    clinicId: string,
  ): Promise<TreatmentPlanPaymentPayload[]> {
    const plan = await this.prisma.treatmentPlan.findFirst({
      where: { id: treatmentPlanId, clinicId },
    });
    if (!plan) throw new NotFoundException('Treatment plan not found');

    const payments = await this.prisma.treatmentPlanPayment.findMany({
      where: { treatmentPlanId, clinicId },
      orderBy: [{ paidAt: 'desc' }, { createdAt: 'desc' }],
    });
    return payments.map((payment) => this.mapPayment(payment));
  }

  async createPayment(
    input: CreateTreatmentPlanPaymentInput,
    userId: string,
    clinicId: string,
  ): Promise<TreatmentPlanPaymentPayload> {
    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      throw new BadRequestException('Payment amount must be greater than zero');
    }

    return this.prisma.$transaction(
      async (tx) => {
        const plan = await tx.treatmentPlan.findFirst({
          where: { id: input.treatmentPlanId, clinicId },
          include: { items: true, payments: true },
        });
        if (!plan) throw new NotFoundException('Treatment plan not found');
        if (plan.archivedAt || plan.status === 'CANCELLED') {
          throw new BadRequestException(
            'Payments cannot be added to an archived or cancelled plan',
          );
        }

        const activeItems = plan.items.filter((item) => !item.archivedAt);
        const subtotalCents = activeItems.reduce(
          (sum, item) => sum + Math.round(Number(item.subtotal) * 100),
          0,
        );
        const discountCents = Math.round(
          Number(plan.discountAmount || 0) * 100,
        );
        const totalCents = Math.max(subtotalCents - discountCents, 0);
        const paidCents = plan.payments.reduce(
          (sum, payment) => sum + Math.round(Number(payment.amount) * 100),
          0,
        );
        const amountCents = Math.round(input.amount * 100);
        const balanceCents = Math.max(totalCents - paidCents, 0);

        if (amountCents > balanceCents) {
          throw new BadRequestException(
            'Payment amount exceeds the current balance',
          );
        }

        const paidAt = input.paidAt ?? new Date();
        const payment = await tx.treatmentPlanPayment.create({
          data: {
            treatmentPlanId: input.treatmentPlanId,
            clinicId,
            amount: amountCents / 100,
            method: input.method,
            paidAt,
            createdById: userId,
          },
        });
        await tx.auditLog.create({
          data: {
            userId,
            clinicId,
            action: 'TREATMENT_PLAN_PAYMENT_CREATED',
            resourceType: 'TreatmentPlanPayment',
            resourceId: payment.id,
            metadata: {
              patientId: plan.patientId,
              planId: plan.id,
              amount: amountCents / 100,
              method: input.method,
              paidAt: paidAt.toISOString(),
            },
          },
        });
        return this.mapPayment(payment);
      },
      { isolationLevel: 'Serializable' },
    );
  }

  // ═══ Sessions ═══

  async createSessions(
    planId: string,
    userId: string,
    clinicId: string,
  ): Promise<TreatmentPlanPayload> {
    const plan = await this.prisma.treatmentPlan.findFirst({
      where: { id: planId, clinicId },
      include: { items: true },
    });
    if (!plan) throw new NotFoundException('Plan not found');
    if (plan.status !== 'APPROVED' && plan.status !== 'IN_PROGRESS')
      throw new BadRequestException('Plan not in an actionable state');
    const existing = await this.prisma.treatmentPlanSession.findMany({
      where: { treatmentPlanId: planId },
    });
    if (existing.length > 0) return this.findById(planId, clinicId);
    const activeItems = plan.items.filter((i: TPI) => !i.archivedAt);
    let sn = 0;
    for (const item of activeItems) {
      for (let s = 0; s < item.plannedSessions; s++) {
        sn++;
        await this.prisma.treatmentPlanSession.create({
          data: {
            treatmentPlanId: planId,
            treatmentPlanItemId: item.id,
            sessionNumber: sn,
            status: 'PLANNED',
          },
        });
      }
    }
    return this.findById(planId, clinicId);
  }

  async completeSession(
    input: CompleteSessionInput,
    userId: string,
    clinicId: string,
  ): Promise<TreatmentPlanPayload> {
    const session = await this.prisma.treatmentPlanSession.findFirst({
      where: {
        treatmentPlanId: input.treatmentPlanId,
        sessionNumber: input.sessionNumber,
        treatmentPlan: { clinicId },
      },
    });
    if (!session) throw new NotFoundException('Session not found');
    if (session.status === 'COMPLETED')
      throw new BadRequestException('Session already completed');
    const data: any = {
      status: 'COMPLETED',
      completedAt: new Date(),
      performedById: userId,
      notes: input.notes?.trim() || undefined,
    };
    if (input.appointmentId) {
      const appt = await this.prisma.appointment.findFirst({
        where: { id: input.appointmentId, clinicId },
      });
      if (!appt) throw new NotFoundException('Appointment not found');
      const plan = await this.prisma.treatmentPlan.findFirst({
        where: { id: input.treatmentPlanId, clinicId },
      });
      if (appt.patientId !== plan?.patientId)
        throw new BadRequestException(
          'Appointment belongs to a different patient',
        );
      data.appointmentId = input.appointmentId;
    }
    await this.prisma.treatmentPlanSession.update({
      where: { id: session.id },
      data,
    });
    if (session.treatmentPlanItemId) {
      const item = await this.prisma.treatmentPlanItem.findUnique({
        where: { id: session.treatmentPlanItemId },
      });
      if (item) {
        await this.prisma.treatmentPlanItem.update({
          where: { id: item.id },
          data: { completedSessions: { increment: 1 } },
        });
      }
    }
    const plan = await this.prisma.treatmentPlan.findFirst({
      where: { id: input.treatmentPlanId, clinicId },
    });
    if (plan?.status === 'APPROVED') {
      await this.prisma.treatmentPlan.update({
        where: { id: input.treatmentPlanId },
        data: { status: 'IN_PROGRESS', startedAt: new Date() },
      });
    }
    return this.findById(input.treatmentPlanId, clinicId);
  }

  // ═══ Helpers ═══

  private mapPlan(p: TP): TreatmentPlanPayload {
    const activeItems = (p.items || []).filter((i: TPI) => !i.archivedAt);
    const subtotal = activeItems.reduce(
      (sum: number, i: TPI) => sum + Number(i.subtotal),
      0,
    );
    const discount = Number(p.discountAmount || 0);
    const finalTotal = Math.max(0, subtotal - discount);
    const paidAmount = (p.payments || []).reduce(
      (sum: number, payment: { amount: unknown }) =>
        sum + Number(payment.amount),
      0,
    );
    const totalSessions = activeItems.reduce(
      (s: number, i: TPI) => s + i.plannedSessions,
      0,
    );
    const completedSessions = activeItems.reduce(
      (s: number, i: TPI) => s + i.completedSessions,
      0,
    );
    const progress =
      totalSessions > 0
        ? Math.min(100, Math.round((completedSessions / totalSessions) * 100))
        : p.status === 'COMPLETED'
          ? 100
          : 0;

    return {
      id: p.id,
      patientId: p.patientId,
      clinicalRecordId: p.clinicalRecordId ?? undefined,
      title: p.title,
      description: p.description ?? undefined,
      status: p.status,
      discountAmount: discount || undefined,
      estimatedTotal: subtotal,
      finalTotal,
      paidAmount,
      balance: Math.max(finalTotal - paidAmount, 0),
      progressPercentage: progress,
      totalPlannedSessions: totalSessions,
      totalCompletedSessions: completedSessions,
      proposedAt: p.proposedAt,
      approvedAt: p.approvedAt ?? undefined,
      startedAt: p.startedAt ?? undefined,
      completedAt: p.completedAt ?? undefined,
      cancelledAt: p.cancelledAt ?? undefined,
      cancellationReason: p.cancellationReason ?? undefined,
      createdById: p.createdById,
      updatedById: p.updatedById ?? undefined,
      approvedById: p.approvedById ?? undefined,
      cancelledById: p.cancelledById ?? undefined,
      archivedAt: p.archivedAt ?? undefined,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      items: activeItems.map((i: TPI) => ({
        id: i.id,
        treatmentPlanId: i.treatmentPlanId,
        treatmentId: i.treatmentId,
        treatmentName: (i.treatmentSnapshot as { name?: string } | null)?.name || '',
        diagnosisId: i.diagnosisId ?? undefined,
        toothNumber: i.toothNumber ?? undefined,
        quantity: i.quantity,
        unitPrice: Number(i.unitPrice),
        subtotal: Number(i.subtotal),
        estimatedDurationMinutes: i.estimatedDurationMinutes,
        plannedSessions: i.plannedSessions,
        completedSessions: i.completedSessions,
        treatmentSnapshot: i.treatmentSnapshot as Prisma.InputJsonValue,
        notes: i.notes ?? undefined,
        displayOrder: i.displayOrder,
        createdById: i.createdById,
        archivedAt: i.archivedAt ?? undefined,
        createdAt: i.createdAt,
      })),
      sessions: (p.sessions || []).map((s: TPS) => ({
        id: s.id,
        treatmentPlanId: s.treatmentPlanId,
        treatmentPlanItemId: s.treatmentPlanItemId ?? undefined,
        appointmentId: s.appointmentId ?? undefined,
        sessionNumber: s.sessionNumber,
        scheduledAt: s.scheduledAt ?? undefined,
        completedAt: s.completedAt ?? undefined,
        status: s.status,
        notes: s.notes ?? undefined,
        performedById: s.performedById ?? undefined,
      })),
    };
  }

  private mapPayment(payment: {
    id: string;
    treatmentPlanId: string;
    amount: unknown;
    method: string;
    paidAt: Date;
    createdById: string;
    createdAt: Date;
  }): TreatmentPlanPaymentPayload {
    return {
      id: payment.id,
      treatmentPlanId: payment.treatmentPlanId,
      amount: Number(payment.amount),
      method: payment.method as PaymentMethod,
      paidAt: payment.paidAt,
      createdById: payment.createdById,
      createdAt: payment.createdAt,
    };
  }

  private async logAudit(
    userId: string,
    action: string,
    resourceType: string,
    resourceId: string,
    patientId: string,
    extra?: any,
    clinicId?: string | null,
  ) {
    await this.prisma.auditLog.create({
      data: {
        userId,
        clinicId: clinicId ?? undefined,
        action: action as AuditAction,
        resourceType,
        resourceId,
        metadata: { patientId, ...(extra || {}) },
      },
    });
  }
}
