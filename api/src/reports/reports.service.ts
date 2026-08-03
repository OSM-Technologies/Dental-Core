import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import { EXPIRING_SOON_DAYS } from '../inventory/inventory.constants';
import { ReportFilterInput } from './dto/report.input';
import {
  AppointmentsReport,
  InventoryReport,
  LaboratoryReport,
  PatientsReport,
  ReportCountEntry,
} from './dto/report.payload';

function toLocalDay(date: Date): string {
  return date.toLocaleDateString('en-CA');
}

const APPOINTMENTS_REPORT_LIMIT = 1000;
const PATIENTS_REPORT_LIMIT = 5000;
const MOVEMENTS_REPORT_LIMIT = 2000;
const ORDERS_REPORT_LIMIT = 1000;

function toLocalMonth(date: Date): string {
  return date.toISOString().slice(0, 7);
}

function groupCounts(
  rows: { key: string }[],
  labels?: Record<string, string>,
): ReportCountEntry[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const key = row.key;
    const label = labels?.[key] ?? key;
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  private validate(input: ReportFilterInput): { start: Date; end: Date } {
    const start = new Date(input.startDate);
    const end = new Date(input.endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime()))
      throw new BadRequestException('Invalid date format');
    if (end < start)
      throw new BadRequestException('endDate must be after startDate');
    return { start, end };
  }

  async appointmentsReport(
    input: ReportFilterInput,
    clinicId: string,
  ): Promise<AppointmentsReport> {
    const { start, end } = this.validate(input);
    const appointments = await this.prisma.appointment.findMany({
      where: { clinicId, startAt: { gte: start, lte: end } },
      take: APPOINTMENTS_REPORT_LIMIT,
      include: { staff: { include: { user: true } }, treatment: true },
    });

    const byStatus = groupCounts(appointments.map((a) => ({ key: a.status })));
    const byProfessional = groupCounts(
      appointments.map((a) => ({
        key: a.staff?.user
          ? `${a.staff.user.firstName} ${a.staff.user.lastName}`
          : 'Sin asignar',
      })),
    );
    const byTreatment = groupCounts(
      appointments.map((a) => ({
        key: a.treatment?.name ?? 'Sin tratamiento',
      })),
    );
    const dailySeries = groupCounts(
      appointments.map((a) => ({ key: toLocalDay(a.startAt) })),
    ).sort((a, b) => a.label.localeCompare(b.label));

    return {
      total: appointments.length,
      byStatus,
      byProfessional,
      byTreatment,
      dailySeries,
    };
  }

  async patientsReport(
    input: ReportFilterInput,
    clinicId: string,
  ): Promise<PatientsReport> {
    const { start, end } = this.validate(input);
    const [total, newInPeriod, active, inactive, patients] =
      await Promise.all([
        this.prisma.patient.count({ where: { deletedAt: null, clinicId } }),
        this.prisma.patient.count({
          where: { clinicId, createdAt: { gte: start, lte: end } },
        }),
        this.prisma.patient.count({
          where: { isActive: true, deletedAt: null, clinicId },
        }),
        this.prisma.patient.count({
          where: { isActive: false, deletedAt: null, clinicId },
        }),
        this.prisma.patient.findMany({
          where: { deletedAt: null, clinicId },
          select: { gender: true, createdAt: true },
          take: PATIENTS_REPORT_LIMIT,
        }),
      ]);

    const byGender = groupCounts(
      patients.map((p) => ({ key: p.gender ?? 'No especificado' })),
    );
    const monthlyNew = groupCounts(
      patients
        .filter((p) => p.createdAt >= start && p.createdAt <= end)
        .map((p) => ({ key: toLocalMonth(p.createdAt) })),
    ).sort((a, b) => a.label.localeCompare(b.label));

    return { total, newInPeriod, active, inactive, byGender, monthlyNew };
  }

  async inventoryReport(
    input: ReportFilterInput,
    clinicId: string,
  ): Promise<InventoryReport> {
    const { start, end } = this.validate(input);
    const [total, lowStock, outOfStock, expiringSoon, expired, movements] =
      await Promise.all([
        this.prisma.inventoryItem.count({ where: { isActive: true, clinicId } }),
        this.prisma.inventoryItem.count({
          where: {
            isActive: true,
            clinicId,
            currentStock: {
              gt: 0,
              lte: this.prisma.inventoryItem.fields?.minimumStock || 0,
            },
          },
        }),
        this.prisma.inventoryItem.count({
          where: { isActive: true, clinicId, currentStock: 0 },
        }),
        this.prisma.inventoryBatch.count({
          where: {
            isActive: true,
            currentQuantity: { gt: 0 },
            inventoryItem: { clinicId },
            expirationDate: {
              gte: new Date(),
              lte: new Date(Date.now() + EXPIRING_SOON_DAYS * 86400000),
            },
          },
        }),
        this.prisma.inventoryBatch.count({
          where: {
            isActive: true,
            currentQuantity: { gt: 0 },
            inventoryItem: { clinicId },
            expirationDate: { lt: new Date() },
          },
        }),
        this.prisma.inventoryMovement.findMany({
          where: {
            createdAt: { gte: start, lte: end },
            reversedAt: null,
            inventoryItem: { clinicId },
          },
          take: MOVEMENTS_REPORT_LIMIT,
          include: { inventoryItem: true },
        }),
      ]);

    const byMovementType = groupCounts(
      movements.map((m) => ({ key: m.movementType })),
    );
    const consumptionCounts = new Map<string, number>();
    for (const m of movements) {
      if (m.movementType !== 'CONSUMPTION') continue;
      const label = m.inventoryItem.name;
      consumptionCounts.set(
        label,
        (consumptionCounts.get(label) ?? 0) + Number(m.quantity),
      );
    }
    const topConsumption = [...consumptionCounts.entries()]
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return {
      totalItems: total,
      lowStock,
      outOfStock,
      expiringSoon,
      expired,
      totalMovements: movements.length,
      byMovementType,
      topConsumption,
    };
  }

  async laboratoryReport(
    input: ReportFilterInput,
    clinicId: string,
  ): Promise<LaboratoryReport> {
    const { start, end } = this.validate(input);
    const orders = await this.prisma.laboratoryOrder.findMany({
      where: { clinicId, createdAt: { gte: start, lte: end } },
      take: ORDERS_REPORT_LIMIT,
      include: { laboratory: true },
    });

    const byStatus = groupCounts(orders.map((o) => ({ key: o.status })));
    const byLaboratory = groupCounts(
      orders.map((o) => ({ key: o.laboratory.name })),
    );

    return { total: orders.length, byStatus, byLaboratory };
  }
}
