import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import { DashboardFilterInput } from './dto/dashboard.input';
import {
  DashboardSummary,
  DentistOccupancy,
  TreatmentUsage,
  UpcomingAppointment,
} from './dto/dashboard.payload';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(input: DashboardFilterInput): Promise<DashboardSummary> {
    const start = new Date(input.startDate);
    const end = new Date(input.endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime()))
      throw new BadRequestException('Invalid date format');
    if (end < start)
      throw new BadRequestException('endDate must be after startDate');

    const staffWhere = input.professionalId
      ? { staffId: input.professionalId }
      : {};

    const [
      totalPatients,
      newPatients,
      todayAppts,
      upcomingAppts,
      completedAppts,
      cancelledAppts,
      appointmentsInRange,
      allStaff,
      businessHours,
    ] = await Promise.all([
      this.prisma.patient.count({ where: { isActive: true } }),
      this.prisma.patient.count({
        where: { createdAt: { gte: start, lte: end } },
      }),
      this.prisma.appointment.count({
        where: {
          startAt: { gte: this.todayStart(), lte: this.todayEnd() },
          status: { not: 'CANCELLED' },
        },
      }),
      this.prisma.appointment.findMany({
        where: {
          startAt: { gte: new Date() },
          status: { notIn: ['CANCELLED', 'COMPLETED'] },
          ...staffWhere,
        },
        orderBy: { startAt: 'asc' },
        take: 10,
        include: {
          patient: true,
          staff: { include: { user: true } },
          treatment: true,
        },
      }),
      this.prisma.appointment.count({
        where: {
          status: 'COMPLETED',
          completedAt: { gte: start, lte: end },
          ...staffWhere,
        },
      }),
      this.prisma.appointment.count({
        where: {
          status: 'CANCELLED',
          cancelledAt: { gte: start, lte: end },
          ...staffWhere,
        },
      }),
      this.prisma.appointment.findMany({
        where: { startAt: { gte: start, lte: end }, ...staffWhere },
        take: 500,
        include: { treatment: true, staff: { include: { user: true } } },
      }),
      this.prisma.staffMember.findMany({
        where: { isActive: true },
        include: {
          user: true,
          appointments: { where: { startAt: { gte: start, lte: end } }, take: 200 },
        },
      }),
      this.prisma.businessHours.findMany(),
    ]);

    // Revenue calculations
    let estimatedRevenue = 0,
      confirmedRevenue = 0;
    const treatmentCount: Record<
      string,
      { name: string; count: number; revenue: number }
    > = {};

    for (const a of appointmentsInRange) {
      if (a.treatment) {
        const key = a.treatment.id;
        if (!treatmentCount[key])
          treatmentCount[key] = {
            name: a.treatment.name,
            count: 0,
            revenue: 0,
          };
        treatmentCount[key].count++;
        if (a.status === 'COMPLETED') {
          confirmedRevenue += Number(a.treatment.price);
          treatmentCount[key].revenue += Number(a.treatment.price);
        }
        if (a.status === 'SCHEDULED' || a.status === 'CONFIRMED') {
          estimatedRevenue += Number(a.treatment.price);
        }
      }
    }

    const mostUsedTreatments: TreatmentUsage[] = Object.entries(treatmentCount)
      .sort(([, a], [, b]) => b.count - a.count)
      .slice(0, 10)
      .map(([key, t]) => ({
        treatmentId: key,
        treatmentName: t.name,
        count: t.count,
        revenue: Math.round(t.revenue * 100) / 100,
      }));

    // Dentist occupancy
    const dentistOccupancy: DentistOccupancy[] = allStaff.map((s) => {
      const dayOfWeek = start.getDay();
      const schedule = businessHours.find(
        (h) => h.clinicId === s.clinicId && h.dayOfWeek === dayOfWeek,
      );
      if (!schedule || schedule.isClosed)
        return {
          staffId: s.id,
          staffName: s.user ? `${s.user.firstName} ${s.user.lastName}` : '',
          occupancyPercent: 0,
          occupiedMinutes: 0,
          availableMinutes: 0,
        };

      const openParts = schedule.openTime.split(':').map(Number);
      const closeParts = schedule.closeTime.split(':').map(Number);
      const availableMinutes =
        (closeParts[0] - openParts[0]) * 60 + (closeParts[1] - openParts[1]);

      const occupiedMinutes = s.appointments
        .filter((a) =>
          ['SCHEDULED', 'CONFIRMED', 'COMPLETED'].includes(a.status),
        )
        .reduce((sum, a) => sum + a.durationMinutes, 0);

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
      upcomingAppointmentsCount: upcoming.length,
      completedAppointments: completedAppts,
      cancelledAppointments: cancelledAppts,
      estimatedRevenue: Math.round(estimatedRevenue * 100) / 100,
      confirmedRevenue: Math.round(confirmedRevenue * 100) / 100,
      dentistOccupancy,
      mostUsedTreatments,
      upcomingAppointments: upcoming,
    };
  }

  private todayStart(): Date {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }
  private todayEnd(): Date {
    const d = new Date();
    d.setHours(23, 59, 59, 999);
    return d;
  }
}
