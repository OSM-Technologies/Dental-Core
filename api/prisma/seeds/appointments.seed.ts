import type { PrismaClient } from '../../src/generated/prisma/client';
import {
  startOfToday,
  addDays,
  setHours,
  STAFF_IDS,
  USER_IDS,
} from './constants';

interface ApptDef {
  dayOffset: number;
  startHour: number;
  startMinute: number;
  durationMinutes: number;
  staffId: string;
  createdByUserId: string;
  patientIndex: number;
  treatmentIndex: number;
  status: string;
  reason?: string;
}

function buildAppointments(
  today: Date,
  defs: ApptDef[],
  opts: {
    patientIds: string[];
    activeTreatmentIds: string[];
    inactiveTreatmentIds: string[];
    allTreatmentIds: string[];
    staffIds: Record<string, string>;
    userIds: Record<string, string>;
    clinicId: string;
  },
) {
  return defs.map((def) => {
    const date = addDays(today, def.dayOffset);
    const startAt = setHours(date, def.startHour, def.startMinute);
    const endAt = new Date(startAt.getTime() + def.durationMinutes * 60 * 1000);
    const treatmentId =
      def.treatmentIndex < opts.allTreatmentIds.length
        ? opts.allTreatmentIds[def.treatmentIndex]
        : null;

    return {
      clinicId: opts.clinicId,
      patientId: opts.patientIds[def.patientIndex % opts.patientIds.length],
      staffId: opts.staffIds[def.staffId] ?? def.staffId,
      treatmentId,
      startAt,
      endAt,
      durationMinutes: def.durationMinutes,
      status: def.status,
      reason: def.reason ?? null,
      notes: null,
      createdById:
        opts.userIds[def.createdByUserId] ?? def.createdByUserId,
    };
  });
}

export async function seedAppointments(
  prisma: PrismaClient,
  options: {
    patientIds: string[];
    activeTreatmentIds: string[];
    inactiveTreatmentIds: string[];
    allTreatmentIds: string[];
    staffIds: Record<string, string>;
    userIds: Record<string, string>;
    clinicId: string;
  },
): Promise<{ count: number }> {
  const data = options;
  const today = startOfToday();

  const treatmentIds = {
    all: data.allTreatmentIds,
    active: data.activeTreatmentIds,
    inactive: data.inactiveTreatmentIds,
  };

  const { patientIds } = data;

  const definitions: ApptDef[] = [
    // ═══ TODAY ═══
    {
      dayOffset: 0,
      startHour: 9,
      startMinute: 0,
      durationMinutes: 30,
      staffId: STAFF_IDS.dentistA,
      createdByUserId: USER_IDS.dentistA,
      patientIndex: 0,
      treatmentIndex: 0,
      status: 'COMPLETED',
    },
    {
      dayOffset: 0,
      startHour: 9,
      startMinute: 30,
      durationMinutes: 45,
      staffId: STAFF_IDS.dentistA,
      createdByUserId: USER_IDS.dentistA,
      patientIndex: 5,
      treatmentIndex: 1,
      status: 'CONFIRMED',
    },
    {
      dayOffset: 0,
      startHour: 11,
      startMinute: 0,
      durationMinutes: 10,
      staffId: STAFF_IDS.dentistA,
      createdByUserId: USER_IDS.dentistA,
      patientIndex: 12,
      treatmentIndex: 9,
      status: 'SCHEDULED',
    },
    {
      dayOffset: 0,
      startHour: 12,
      startMinute: 0,
      durationMinutes: 60,
      staffId: STAFF_IDS.dentistA,
      createdByUserId: USER_IDS.dentistA,
      patientIndex: 7,
      treatmentIndex: 6,
      status: 'SCHEDULED',
    },
    {
      dayOffset: 0,
      startHour: 16,
      startMinute: 0,
      durationMinutes: 45,
      staffId: STAFF_IDS.dentistA,
      createdByUserId: USER_IDS.dentistA,
      patientIndex: 2,
      treatmentIndex: 3,
      status: 'SCHEDULED',
    },

    {
      dayOffset: 0,
      startHour: 9,
      startMinute: 0,
      durationMinutes: 45,
      staffId: STAFF_IDS.dentistB,
      createdByUserId: USER_IDS.dentistB,
      patientIndex: 1,
      treatmentIndex: 3,
      status: 'COMPLETED',
    },
    {
      dayOffset: 0,
      startHour: 10,
      startMinute: 0,
      durationMinutes: 90,
      staffId: STAFF_IDS.dentistB,
      createdByUserId: USER_IDS.dentistB,
      patientIndex: 3,
      treatmentIndex: 5,
      status: 'CONFIRMED',
    },
    {
      dayOffset: 0,
      startHour: 12,
      startMinute: 0,
      durationMinutes: 30,
      staffId: STAFF_IDS.dentistB,
      createdByUserId: USER_IDS.dentistB,
      patientIndex: 8,
      treatmentIndex: 4,
      status: 'SCHEDULED',
    },
    {
      dayOffset: 0,
      startHour: 13,
      startMinute: 0,
      durationMinutes: 30,
      staffId: STAFF_IDS.dentistB,
      createdByUserId: USER_IDS.dentistB,
      patientIndex: 14,
      treatmentIndex: 0,
      status: 'SCHEDULED',
    },
    {
      dayOffset: 0,
      startHour: 16,
      startMinute: 0,
      durationMinutes: 20,
      staffId: STAFF_IDS.dentistB,
      createdByUserId: USER_IDS.dentistB,
      patientIndex: 6,
      treatmentIndex: 11,
      status: 'SCHEDULED',
    },

    {
      dayOffset: 0,
      startHour: 9,
      startMinute: 0,
      durationMinutes: 45,
      staffId: STAFF_IDS.dentistC,
      createdByUserId: USER_IDS.dentistC,
      patientIndex: 4,
      treatmentIndex: 8,
      status: 'COMPLETED',
    },
    {
      dayOffset: 0,
      startHour: 10,
      startMinute: 0,
      durationMinutes: 30,
      staffId: STAFF_IDS.dentistC,
      createdByUserId: USER_IDS.dentistC,
      patientIndex: 10,
      treatmentIndex: 0,
      status: 'SCHEDULED',
    },
    {
      dayOffset: 0,
      startHour: 11,
      startMinute: 0,
      durationMinutes: 15,
      staffId: STAFF_IDS.dentistC,
      createdByUserId: USER_IDS.dentistC,
      patientIndex: 9,
      treatmentIndex: 2,
      status: 'SCHEDULED',
    },
    {
      dayOffset: 0,
      startHour: 12,
      startMinute: 0,
      durationMinutes: 30,
      staffId: STAFF_IDS.dentistC,
      createdByUserId: USER_IDS.dentistC,
      patientIndex: 15,
      treatmentIndex: 13,
      status: 'SCHEDULED',
    },

    // ═══ YESTERDAY ═══
    {
      dayOffset: -1,
      startHour: 9,
      startMinute: 0,
      durationMinutes: 30,
      staffId: STAFF_IDS.dentistA,
      createdByUserId: USER_IDS.dentistA,
      patientIndex: 11,
      treatmentIndex: 0,
      status: 'COMPLETED',
    },
    {
      dayOffset: -1,
      startHour: 10,
      startMinute: 0,
      durationMinutes: 45,
      staffId: STAFF_IDS.dentistB,
      createdByUserId: USER_IDS.dentistB,
      patientIndex: 13,
      treatmentIndex: 1,
      status: 'CANCELLED',
      reason: 'Paciente cancelo',
    },
    {
      dayOffset: -1,
      startHour: 11,
      startMinute: 0,
      durationMinutes: 10,
      staffId: STAFF_IDS.dentistC,
      createdByUserId: USER_IDS.dentistC,
      patientIndex: 17,
      treatmentIndex: 9,
      status: 'NO_SHOW',
    },
    {
      dayOffset: -1,
      startHour: 12,
      startMinute: 0,
      durationMinutes: 30,
      staffId: STAFF_IDS.dentistA,
      createdByUserId: USER_IDS.dentistA,
      patientIndex: 3,
      treatmentIndex: 4,
      status: 'COMPLETED',
    },
    {
      dayOffset: -1,
      startHour: 13,
      startMinute: 0,
      durationMinutes: 45,
      staffId: STAFF_IDS.dentistB,
      createdByUserId: USER_IDS.dentistB,
      patientIndex: 7,
      treatmentIndex: 1,
      status: 'COMPLETED',
    },
    {
      dayOffset: -1,
      startHour: 16,
      startMinute: 0,
      durationMinutes: 30,
      staffId: STAFF_IDS.dentistC,
      createdByUserId: USER_IDS.dentistC,
      patientIndex: 19,
      treatmentIndex: 0,
      status: 'COMPLETED',
    },

    // ═══ TOMORROW ═══
    {
      dayOffset: 1,
      startHour: 9,
      startMinute: 0,
      durationMinutes: 45,
      staffId: STAFF_IDS.dentistA,
      createdByUserId: USER_IDS.reception,
      patientIndex: 16,
      treatmentIndex: 3,
      status: 'SCHEDULED',
    },
    {
      dayOffset: 1,
      startHour: 10,
      startMinute: 0,
      durationMinutes: 30,
      staffId: STAFF_IDS.dentistB,
      createdByUserId: USER_IDS.reception,
      patientIndex: 18,
      treatmentIndex: 0,
      status: 'SCHEDULED',
    },
    {
      dayOffset: 1,
      startHour: 11,
      startMinute: 0,
      durationMinutes: 90,
      staffId: STAFF_IDS.dentistC,
      createdByUserId: USER_IDS.reception,
      patientIndex: 5,
      treatmentIndex: 5,
      status: 'SCHEDULED',
    },

    // ═══ DAY AFTER TOMORROW ═══
    {
      dayOffset: 2,
      startHour: 9,
      startMinute: 0,
      durationMinutes: 30,
      staffId: STAFF_IDS.dentistA,
      createdByUserId: USER_IDS.reception,
      patientIndex: 19,
      treatmentIndex: 0,
      status: 'SCHEDULED',
    },
    {
      dayOffset: 2,
      startHour: 10,
      startMinute: 0,
      durationMinutes: 45,
      staffId: STAFF_IDS.dentistB,
      createdByUserId: USER_IDS.reception,
      patientIndex: 1,
      treatmentIndex: 1,
      status: 'SCHEDULED',
    },
    {
      dayOffset: 2,
      startHour: 11,
      startMinute: 0,
      durationMinutes: 60,
      staffId: STAFF_IDS.dentistC,
      createdByUserId: USER_IDS.reception,
      patientIndex: 12,
      treatmentIndex: 14,
      status: 'SCHEDULED',
    },

    // ═══ 3 DAYS AGO ═══
    {
      dayOffset: -3,
      startHour: 9,
      startMinute: 0,
      durationMinutes: 45,
      staffId: STAFF_IDS.dentistA,
      createdByUserId: USER_IDS.dentistA,
      patientIndex: 2,
      treatmentIndex: 3,
      status: 'COMPLETED',
    },
    {
      dayOffset: -3,
      startHour: 10,
      startMinute: 0,
      durationMinutes: 30,
      staffId: STAFF_IDS.dentistB,
      createdByUserId: USER_IDS.dentistB,
      patientIndex: 4,
      treatmentIndex: 4,
      status: 'COMPLETED',
    },
    {
      dayOffset: -3,
      startHour: 11,
      startMinute: 0,
      durationMinutes: 30,
      staffId: STAFF_IDS.dentistC,
      createdByUserId: USER_IDS.dentistC,
      patientIndex: 6,
      treatmentIndex: 0,
      status: 'CANCELLED',
      reason: 'Odontologo no disponible',
    },

    // ═══ 5 DAYS AGO ═══
    {
      dayOffset: -5,
      startHour: 9,
      startMinute: 0,
      durationMinutes: 90,
      staffId: STAFF_IDS.dentistB,
      createdByUserId: USER_IDS.dentistB,
      patientIndex: 8,
      treatmentIndex: 5,
      status: 'COMPLETED',
    },
    {
      dayOffset: -5,
      startHour: 11,
      startMinute: 0,
      durationMinutes: 15,
      staffId: STAFF_IDS.dentistC,
      createdByUserId: USER_IDS.dentistC,
      patientIndex: 9,
      treatmentIndex: 2,
      status: 'NO_SHOW',
    },

    // ═══ 7 DAYS AGO ═══
    {
      dayOffset: -7,
      startHour: 9,
      startMinute: 0,
      durationMinutes: 45,
      staffId: STAFF_IDS.dentistA,
      createdByUserId: USER_IDS.dentistA,
      patientIndex: 0,
      treatmentIndex: 0,
      status: 'COMPLETED',
    },
    {
      dayOffset: -7,
      startHour: 10,
      startMinute: 0,
      durationMinutes: 30,
      staffId: STAFF_IDS.dentistB,
      createdByUserId: USER_IDS.dentistB,
      patientIndex: 1,
      treatmentIndex: 4,
      status: 'COMPLETED',
    },

    // ═══ 10 DAYS AGO ═══
    {
      dayOffset: -10,
      startHour: 9,
      startMinute: 0,
      durationMinutes: 60,
      staffId: STAFF_IDS.dentistC,
      createdByUserId: USER_IDS.dentistC,
      patientIndex: 5,
      treatmentIndex: 6,
      status: 'COMPLETED',
    },
    {
      dayOffset: -10,
      startHour: 11,
      startMinute: 0,
      durationMinutes: 45,
      staffId: STAFF_IDS.dentistA,
      createdByUserId: USER_IDS.dentistA,
      patientIndex: 7,
      treatmentIndex: 8,
      status: 'COMPLETED',
    },
    {
      dayOffset: -10,
      startHour: 12,
      startMinute: 0,
      durationMinutes: 30,
      staffId: STAFF_IDS.dentistB,
      createdByUserId: USER_IDS.dentistB,
      patientIndex: 11,
      treatmentIndex: 0,
      status: 'COMPLETED',
    },

    // ═══ 14 DAYS AGO ═══
    {
      dayOffset: -14,
      startHour: 9,
      startMinute: 0,
      durationMinutes: 90,
      staffId: STAFF_IDS.dentistB,
      createdByUserId: USER_IDS.dentistB,
      patientIndex: 3,
      treatmentIndex: 7,
      status: 'COMPLETED',
    },
    {
      dayOffset: -14,
      startHour: 11,
      startMinute: 0,
      durationMinutes: 30,
      staffId: STAFF_IDS.dentistC,
      createdByUserId: USER_IDS.dentistC,
      patientIndex: 10,
      treatmentIndex: 0,
      status: 'CANCELLED',
      reason: 'Paciente no se presento',
    },

    // ═══ IN 7 DAYS ═══
    {
      dayOffset: 7,
      startHour: 9,
      startMinute: 0,
      durationMinutes: 30,
      staffId: STAFF_IDS.dentistA,
      createdByUserId: USER_IDS.reception,
      patientIndex: 4,
      treatmentIndex: 0,
      status: 'SCHEDULED',
    },
    {
      dayOffset: 7,
      startHour: 10,
      startMinute: 0,
      durationMinutes: 45,
      staffId: STAFF_IDS.dentistB,
      createdByUserId: USER_IDS.reception,
      patientIndex: 13,
      treatmentIndex: 3,
      status: 'SCHEDULED',
    },
    {
      dayOffset: 7,
      startHour: 11,
      startMinute: 0,
      durationMinutes: 10,
      staffId: STAFF_IDS.dentistC,
      createdByUserId: USER_IDS.reception,
      patientIndex: 6,
      treatmentIndex: 9,
      status: 'SCHEDULED',
    },

    // ═══ IN 14 DAYS ═══
    {
      dayOffset: 14,
      startHour: 9,
      startMinute: 0,
      durationMinutes: 30,
      staffId: STAFF_IDS.dentistB,
      createdByUserId: USER_IDS.reception,
      patientIndex: 2,
      treatmentIndex: 0,
      status: 'SCHEDULED',
    },
    {
      dayOffset: 14,
      startHour: 10,
      startMinute: 0,
      durationMinutes: 45,
      staffId: STAFF_IDS.dentistA,
      createdByUserId: USER_IDS.reception,
      patientIndex: 9,
      treatmentIndex: 14,
      status: 'SCHEDULED',
    },
  ];

  const appointments = buildAppointments(today, definitions, {
    patientIds,
    activeTreatmentIds: data.activeTreatmentIds,
    inactiveTreatmentIds: data.inactiveTreatmentIds,
    allTreatmentIds: data.allTreatmentIds,
    staffIds: data.staffIds,
    userIds: data.userIds,
    clinicId: data.clinicId,
  });

  for (const a of appointments) {
    const exists = await prisma.appointment.findFirst({
      where: { staffId: a.staffId, startAt: a.startAt },
    });
    if (!exists) {
      await prisma.appointment.create({ data: a });
    }
  }

  return { count: appointments.length };
}
