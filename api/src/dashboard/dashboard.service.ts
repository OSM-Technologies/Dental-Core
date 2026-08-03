import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import { DashboardFilterInput } from './dto/dashboard.input';
import {
  DashboardSummary,
  DentistOccupancy,
  TreatmentUsage,
  UpcomingAppointment,
} from './dto/dashboard.payload';

const DEFAULT_TIMEZONE = 'America/Mexico_City';
const UPCOMING_LIMIT = 10;
const TOP_TREATMENTS = 10;
const DENTIST_ROLE = 'DENTIST';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(
    input: DashboardFilterInput,
    clinicId: string,
  ): Promise<DashboardSummary> {
    const start = new Date(input.startDate);
    const end = new Date(input.endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime()))
      throw new BadRequestException('Invalid date format');
    if (end < start)
      throw new BadRequestException('endDate must be after startDate');

    const staffWhere = input.professionalId
      ? { staffId: input.professionalId }
      : {};

    const clinic = await this.prisma.clinic.findFirst({
      where: { id: clinicId },
      select: { timezone: true },
    });
    const timezone = clinic?.timezone || DEFAULT_TIMEZONE;

    const todayStart = this.startOfDayInTz(new Date(), timezone);
    const todayEnd = this.endOfDayInTz(new Date(), timezone);
    const now = new Date();
    const upcomingStatuses = {
      notIn: ['CANCELLED', 'COMPLETED', 'NO_SHOW'],
    };

    const [
      totalPatients,
      newPatients,
      todayAppts,
      upcomingCount,
      upcomingAppts,
      completedAppts,
      cancelledAppts,
      completedGroups,
      scheduledGroups,
      occupiedGroups,
      dentists,
      businessHours,
    ] = await Promise.all([
      this.prisma.patient.count({ where: { isActive: true, clinicId } }),
      this.prisma.patient.count({
        where: { isActive: true, clinicId, createdAt: { gte: start, lte: end } },
      }),
      this.prisma.appointment.count({
        where: {
          clinicId,
          startAt: { gte: todayStart, lte: todayEnd },
          status: { not: 'CANCELLED' },
          ...staffWhere,
        },
      }),
      this.prisma.appointment.count({
        where: {
          clinicId,
          startAt: { gte: now },
          status: upcomingStatuses,
          ...staffWhere,
        },
      }),
      this.prisma.appointment.findMany({
        where: {
          clinicId,
          startAt: { gte: now },
          status: upcomingStatuses,
          ...staffWhere,
        },
        orderBy: { startAt: 'asc' },
        take: UPCOMING_LIMIT,
        include: {
          patient: true,
          staff: { include: { user: true } },
          treatment: true,
        },
      }),
      this.prisma.appointment.count({
        where: {
          clinicId,
          status: 'COMPLETED',
          completedAt: { gte: start, lte: end },
          ...staffWhere,
        },
      }),
      this.prisma.appointment.count({
        where: {
          clinicId,
          status: 'CANCELLED',
          cancelledAt: { gte: start, lte: end },
          ...staffWhere,
        },
      }),
      this.prisma.appointment.groupBy({
        by: ['treatmentId'],
        where: {
          clinicId,
          startAt: { gte: start, lte: end },
          ...staffWhere,
          treatmentId: { not: null },
          status: 'COMPLETED',
        },
        _count: { _all: true },
      }),
      this.prisma.appointment.groupBy({
        by: ['treatmentId'],
        where: {
          clinicId,
          startAt: { gte: start, lte: end },
          ...staffWhere,
          treatmentId: { not: null },
          status: { in: ['SCHEDULED', 'CONFIRMED'] },
        },
        _count: { _all: true },
      }),
      this.prisma.appointment.groupBy({
        by: ['staffId'],
        where: {
          clinicId,
          startAt: { gte: start, lte: end },
          ...staffWhere,
          status: { in: ['SCHEDULED', 'CONFIRMED', 'COMPLETED'] },
        },
        _sum: { durationMinutes: true },
      }),
      this.prisma.staffMember.findMany({
        where: { isActive: true, role: DENTIST_ROLE, clinicId },
        include: { user: true },
      }),
      this.prisma.businessHours.findMany({ where: { clinicId } }),
    ]);

    // Revenue + most used treatments
    const countById = new Map<string, number>();
    const confirmedById = new Map<string, number>();
    const scheduledById = new Map<string, number>();
    let confirmedRevenue = 0;

    for (const g of completedGroups) {
      if (!g.treatmentId) continue;
      countById.set(g.treatmentId, (countById.get(g.treatmentId) ?? 0) + g._count._all);
      confirmedById.set(
        g.treatmentId,
        (confirmedById.get(g.treatmentId) ?? 0) + g._count._all,
      );
    }
    for (const g of scheduledGroups) {
      if (!g.treatmentId) continue;
      countById.set(g.treatmentId, (countById.get(g.treatmentId) ?? 0) + g._count._all);
      scheduledById.set(
        g.treatmentId,
        (scheduledById.get(g.treatmentId) ?? 0) + g._count._all,
      );
    }

    const treatmentIds = [...countById.keys()];
    const treatments = treatmentIds.length
      ? await this.prisma.treatment.findMany({
          where: { id: { in: treatmentIds } },
          select: { id: true, name: true, price: true },
        })
      : [];
    const priceById = new Map(
      treatments.map((t) => [t.id, Number(t.price) || 0]),
    );

    for (const [id, count] of confirmedById) {
      confirmedRevenue += count * (priceById.get(id) ?? 0);
    }
    let estimatedRevenue = confirmedRevenue;
    for (const [id, count] of scheduledById) {
      estimatedRevenue += count * (priceById.get(id) ?? 0);
    }

    const mostUsedTreatments: TreatmentUsage[] = [...countById.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, TOP_TREATMENTS)
      .map(([id, count]) => ({
        treatmentId: id,
        treatmentName: treatments.find((t) => t.id === id)?.name ?? '',
        count,
        revenue: Math.round((confirmedById.get(id) ?? 0) * (priceById.get(id) ?? 0) * 100) / 100,
      }));

    // Dentist occupancy
    const availableMinutesByClinicDay = this.buildDayMinutes(businessHours);
    const occupiedByStaff = new Map<string, number>();
    for (const g of occupiedGroups) {
      occupiedByStaff.set(
        g.staffId,
        (occupiedByStaff.get(g.staffId) ?? 0) + (g._sum.durationMinutes ?? 0),
      );
    }

    const dentistOccupancy: DentistOccupancy[] = dentists.map((s) => {
      const availableMinutes = this.availableMinutesInRange(
        availableMinutesByClinicDay.get(s.clinicId),
        start,
        end,
      );
      const occupiedMinutes = occupiedByStaff.get(s.id) ?? 0;
      return {
        staffId: s.id,
        staffName: s.user ? `${s.user.firstName} ${s.user.lastName}` : '',
        occupancyPercent:
          availableMinutes > 0
            ? Math.round((occupiedMinutes / availableMinutes) * 100)
            : 0,
        occupiedMinutes,
        availableMinutes,
      };
    });

    const upcoming: UpcomingAppointment[] = upcomingAppts.map((a) => ({
      id: a.id,
      patientId: a.patientId,
      startAt: a.startAt,
      endAt: a.endAt,
      status: a.status,
      patientName: a.patient
        ? `${a.patient.firstName} ${a.patient.lastName}`
        : '',
      staffName: a.staff?.user
        ? `${a.staff.user.firstName} ${a.staff.user.lastName}`
        : '',
      treatmentName: a.treatment?.name,
    }));

    return {
      totalPatients,
      newPatients,
      todayAppointments: todayAppts,
      upcomingAppointmentsCount: upcomingCount,
      completedAppointments: completedAppts,
      cancelledAppointments: cancelledAppts,
      estimatedRevenue: Math.round(estimatedRevenue * 100) / 100,
      confirmedRevenue: Math.round(confirmedRevenue * 100) / 100,
      dentistOccupancy,
      mostUsedTreatments,
      upcomingAppointments: upcoming,
    };
  }

  private buildDayMinutes(
    businessHours: {
      clinicId: string;
      dayOfWeek: number;
      openTime: string;
      closeTime: string;
      isClosed: boolean;
    }[],
  ): Map<string, Map<number, number>> {
    const byClinic = new Map<string, Map<number, number>>();
    for (const h of businessHours) {
      if (h.isClosed) continue;
      const [openHour, openMinute] = h.openTime.split(':').map(Number);
      const [closeHour, closeMinute] = h.closeTime.split(':').map(Number);
      const minutes = (closeHour - openHour) * 60 + (closeMinute - openMinute);
      if (minutes <= 0) continue;
      const perDay = byClinic.get(h.clinicId) ?? new Map<number, number>();
      perDay.set(h.dayOfWeek, minutes);
      byClinic.set(h.clinicId, perDay);
    }
    return byClinic;
  }

  private availableMinutesInRange(
    perDay: Map<number, number> | undefined,
    start: Date,
    end: Date,
  ): number {
    if (!perDay) return 0;
    const first = Date.UTC(
      start.getUTCFullYear(),
      start.getUTCMonth(),
      start.getUTCDate(),
    );
    const last = Date.UTC(
      end.getUTCFullYear(),
      end.getUTCMonth(),
      end.getUTCDate(),
    );
    let total = 0;
    for (let d = first; d <= last; d += 86_400_000) {
      total += perDay.get(new Date(d).getUTCDay()) ?? 0;
    }
    return total;
  }

  private startOfDayInTz(date: Date, timezone: string): Date {
    const wall = (d: Date) => {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).formatToParts(d);
      const get = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((p) => p.type === type)?.value ?? '';
      const hour = Number(get('hour')) === 24 ? 0 : Number(get('hour'));
      return {
        day: `${get('year')}-${get('month')}-${get('day')}`,
        seconds: hour * 3600 + Number(get('minute')) * 60 + Number(get('second')),
      };
    };

    const dayNumber = (day: string) =>
      Date.UTC(
        Number(day.slice(0, 4)),
        Number(day.slice(5, 7)) - 1,
        Number(day.slice(8, 10)),
      );

    const targetDay = wall(date).day;
    let candidate = new Date(`${targetDay}T00:00:00`);
    for (let i = 0; i < 3; i++) {
      const { day: candidateDay, seconds } = wall(candidate);
      if (candidateDay === targetDay) {
        candidate = new Date(candidate.getTime() - seconds * 1000);
        break;
      }
      candidate = new Date(
        candidate.getTime() +
          dayNumber(targetDay) -
          dayNumber(candidateDay),
      );
    }
    return candidate;
  }

  private endOfDayInTz(date: Date, timezone: string): Date {
    const start = this.startOfDayInTz(date, timezone);
    return new Date(start.getTime() + 86_400_000 - 1);
  }
}
