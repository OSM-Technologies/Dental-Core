import type { PrismaClient } from '../../src/generated/prisma/client';
import { USER_IDS, addDays, startOfToday } from './constants';

export async function seedClinicalRecords(
  prisma: PrismaClient,
  data: {
    patientIds: string[];
    activeDentistUserIds: string[];
    clinicId: string;
  },
): Promise<{ recordCount: number; noteCount: number }> {
  const { patientIds, clinicId } = data;
  const today = startOfToday();
  const dentistId = data.activeDentistUserIds[0] ?? USER_IDS.dentistA;
  let noteCount = 0;
  let recordCount = 0;

  // Patient 1 (Juan Perez) - Penicilina allergy, has full record
  {
    const record = await prisma.clinicalRecord.upsert({
      where: { patientId: patientIds[1] },
      update: {},
      create: {
        patientId: patientIds[1],
        clinicId,
        status: 'ACTIVE',
        bloodType: 'O+',
        generalNotes:
          'Paciente con antecedentes de alergia a penicilina. Requiere profilaxis antibiotica antes de procedimientos invasivos.',
        createdById: dentistId,
      },
    });
    recordCount++;

    await prisma.patientAllergy.upsert({
      where: {
        id: await prisma.patientAllergy
          .findFirst({
            where: { clinicalRecordId: record.id, allergen: 'Penicilina' },
          })
          .then((r) => r?.id ?? '00000000-0000-4000-8000-000000000010'),
      },
      update: {},
      create: {
        clinicalRecordId: record.id,
        allergen: 'Penicilina',
        reaction: 'Urticaria generalizada, dificultad respiratoria',
        severity: 'SEVERE',
        notes: 'Confirmada en 2019. Usar clindamicina como alternativa.',
        isActive: true,
        createdById: dentistId,
      },
    });

    await prisma.medicalHistoryEntry.upsert({
      where: {
        id: await prisma.medicalHistoryEntry
          .findFirst({
            where: {
              clinicalRecordId: record.id,
              condition: 'Hipertension arterial',
            },
          })
          .then((r) => r?.id ?? '00000000-0000-4000-8000-000000000020'),
      },
      update: {},
      create: {
        clinicalRecordId: record.id,
        condition: 'Hipertension arterial',
        description: 'Diagnostico en 2020. Controlada con medicamento.',
        diagnosedAt: new Date('2020-03-10'),
        isActive: true,
        createdById: dentistId,
      },
    });

    await prisma.patientMedication.upsert({
      where: {
        id: await prisma.patientMedication
          .findFirst({
            where: { clinicalRecordId: record.id, name: 'Losartan 50mg' },
          })
          .then((r) => r?.id ?? '00000000-0000-4000-8000-000000000030'),
      },
      update: {},
      create: {
        clinicalRecordId: record.id,
        name: 'Losartan 50mg',
        dosage: '50 mg',
        frequency: '1 vez al dia',
        route: 'Oral',
        startedAt: new Date('2020-03-15'),
        prescribedBy: 'Dr. Ramirez (Medico general)',
        notes: 'Tomar por la manana. No suspender sin consulta medica.',
        isActive: true,
        createdById: dentistId,
      },
    });

    const odontogram = await prisma.odontogram.upsert({
      where: { clinicalRecordId: record.id },
      update: {},
      create: {
        clinicalRecordId: record.id,
        type: 'PERMANENT',
        createdById: dentistId,
      },
    });

    const teethData = [
      {
        toothNumber: 16,
        condition: 'FILLED' as const,
        notes: 'Resina oclusal 2024',
      },
      {
        toothNumber: 26,
        condition: 'CARIES' as const,
        notes: 'Caries mesial detectada',
      },
      {
        toothNumber: 36,
        condition: 'ROOT_CANAL' as const,
        notes: 'Endodoncia completada 2023',
      },
      {
        toothNumber: 46,
        condition: 'CROWN' as const,
        notes: 'Corona de porcelana',
      },
      { toothNumber: 11, condition: 'HEALTHY' as const, notes: null },
      {
        toothNumber: 21,
        condition: 'OBSERVATION' as const,
        notes: 'Sensibilidad al frio',
      },
    ];

    for (const t of teethData) {
      const currentTooth = await prisma.toothRecord.findFirst({
        where: {
          odontogramId: odontogram.id,
          toothNumber: t.toothNumber,
          isCurrent: true,
        },
      });
      if (currentTooth) {
        await prisma.toothRecord.update({
          where: { id: currentTooth.id },
          data: { condition: t.condition, notes: t.notes },
        });
      } else {
        await prisma.toothRecord.create({
          data: {
            odontogramId: odontogram.id,
            toothNumber: t.toothNumber,
            condition: t.condition,
            notes: t.notes,
            isCurrent: true,
            createdById: dentistId,
          },
        });
      }
    }

    await prisma.diagnosis.upsert({
      where: {
        id: await prisma.diagnosis
          .findFirst({
            where: {
              clinicalRecordId: record.id,
              title: 'Caries dental en 26',
            },
          })
          .then((r) => r?.id ?? '00000000-0000-4000-8000-000000000040'),
      },
      update: {},
      create: {
        clinicalRecordId: record.id,
        title: 'Caries dental en 26',
        description: 'Caries mesial con compromiso de esmalte y dentina.',
        toothNumber: 26,
        isActive: true,
        createdById: dentistId,
      },
    });

    const existingNote = await prisma.clinicalNote.findFirst({
      where: { clinicalRecordId: record.id, noteType: 'INITIAL' },
    });
    if (!existingNote) {
      await prisma.clinicalNote.create({
        data: {
          clinicalRecordId: record.id,
          authorId: dentistId,
          noteType: 'INITIAL',
          subjective:
            'Paciente refiere sensibilidad en molar superior izquierdo al consumir alimentos frios.',
          objective:
            'Se observa caries mesial en pieza 26. Restauracion en 16 en buen estado.',
          assessment: 'Caries dental en 26. Se recomienda resina.',
          plan: 'Agendar cita para resina en 26. Control en 6 meses.',
          status: 'FINAL',
          createdById: dentistId,
        },
      });
      noteCount++;
    }

    const existingPlan = await prisma.treatmentPlan.findFirst({
      where: {
        patientId: patientIds[1],
        title: 'Plan de tratamiento - Juan Perez',
      },
    });
    if (!existingPlan) {
      const plan = await prisma.treatmentPlan.create({
        data: {
          patientId: patientIds[1],
        clinicId,
          clinicalRecordId: record.id,
          title: 'Plan de tratamiento - Juan Perez',
          description: 'Restauracion de caries y protesis fija',
          status: 'APPROVED',
          approvedAt: addDays(today, -14),
          createdById: dentistId,
          approvedById: dentistId,
        },
      });

      const resina = await prisma.treatment.findUnique({
        where: {
          clinicId_name: { clinicId, name: 'Resina dental' },
        },
      });
      const corona = await prisma.treatment.findUnique({
        where: {
          clinicId_name: { clinicId, name: 'Corona dental' },
        },
      });

      if (resina) {
        await prisma.treatmentPlanItem.create({
          data: {
            treatmentPlanId: plan.id,
            treatmentId: resina.id,
            toothNumber: 26,
            quantity: 1,
            unitPrice: resina.price,
            subtotal: resina.price,
            estimatedDurationMinutes: resina.estimatedDuration,
            plannedSessions: 1,
            treatmentSnapshot: { name: resina.name, price: resina.price },
            createdById: dentistId,
          },
        });
      }
      if (corona) {
        await prisma.treatmentPlanItem.create({
          data: {
            treatmentPlanId: plan.id,
            treatmentId: corona.id,
            toothNumber: 46,
            quantity: 1,
            unitPrice: corona.price,
            subtotal: corona.price,
            estimatedDurationMinutes: corona.estimatedDuration,
            plannedSessions: 2,
            treatmentSnapshot: { name: corona.name, price: corona.price },
            createdById: dentistId,
          },
        });
      }
    }
  }

  // Patient 5 (Valeria Sanchez) - No allergies, simple record
  {
    const record = await prisma.clinicalRecord.upsert({
      where: { patientId: patientIds[5] },
      update: {},
      create: {
        patientId: patientIds[5],
        clinicId,
        status: 'ACTIVE',
        bloodType: 'A+',
        generalNotes: null,
        createdById: dentistId,
      },
    });
    recordCount++;

    const existingNote = await prisma.clinicalNote.findFirst({
      where: { clinicalRecordId: record.id, noteType: 'GENERAL' },
    });
    if (!existingNote) {
      await prisma.clinicalNote.create({
        data: {
          clinicalRecordId: record.id,
          authorId: dentistId,
          noteType: 'GENERAL',
          generalNote:
            'Paciente acude a limpieza dental de rutina. Sin hallazgos relevantes.',
          status: 'FINAL',
          createdById: dentistId,
        },
      });
      noteCount++;
    }
  }

  // Patient 8 (Luis Mendoza) - Multiple allergies, medication
  {
    const record = await prisma.clinicalRecord.upsert({
      where: { patientId: patientIds[8] },
      update: {},
      create: {
        patientId: patientIds[8],
        clinicId,
        status: 'ACTIVE',
        bloodType: 'B+',
        generalNotes:
          'Paciente con multiples alergias medicamentosas. Verificar siempre antes de prescribir.',
        createdById: USER_IDS.dentistB,
      },
    });
    recordCount++;

    const aspirinAllergy = await prisma.patientAllergy.findFirst({
      where: { clinicalRecordId: record.id, allergen: 'Aspirina' },
    });
    if (!aspirinAllergy) {
      await prisma.patientAllergy.create({
        data: {
          clinicalRecordId: record.id,
          allergen: 'Aspirina',
          reaction: 'Broncoespasmo',
          severity: 'SEVERE',
          isActive: true,
          createdById: USER_IDS.dentistB,
        },
      });
    }

    const ibuAllergy = await prisma.patientAllergy.findFirst({
      where: { clinicalRecordId: record.id, allergen: 'Ibuprofeno' },
    });
    if (!ibuAllergy) {
      await prisma.patientAllergy.create({
        data: {
          clinicalRecordId: record.id,
          allergen: 'Ibuprofeno',
          reaction: 'Edema facial',
          severity: 'MODERATE',
          isActive: true,
          createdById: USER_IDS.dentistB,
        },
      });
    }

    const medication = await prisma.patientMedication.findFirst({
      where: { clinicalRecordId: record.id, name: 'Enalapril 10mg' },
    });
    if (!medication) {
      await prisma.patientMedication.create({
        data: {
          clinicalRecordId: record.id,
          name: 'Enalapril 10mg',
          dosage: '10 mg',
          frequency: '1 vez al dia',
          route: 'Oral',
          startedAt: new Date('2021-06-01'),
          prescribedBy: 'Dr. Sanchez',
          isActive: true,
          createdById: USER_IDS.dentistB,
        },
      });
    }
  }

  // Patient 0 (Maria Gonzalez) - Empty record
  {
    await prisma.clinicalRecord.upsert({
      where: { patientId: patientIds[0] },
      update: {},
      create: {
        patientId: patientIds[0],
        clinicId,
        status: 'ACTIVE',
        bloodType: null,
        generalNotes: null,
        createdById: dentistId,
      },
    });
    recordCount++;
  }

  // Patient 12 (Mateo Aguilar) - Pediatric, with odontogram
  {
    const record = await prisma.clinicalRecord.upsert({
      where: { patientId: patientIds[12] },
      update: {},
      create: {
        patientId: patientIds[12],
        clinicId,
        status: 'ACTIVE',
        bloodType: 'O-',
        generalNotes: 'Paciente pediatrico (14 anos). Denticion mixta.',
        createdById: USER_IDS.dentistC,
      },
    });
    recordCount++;

    const odontogram = await prisma.odontogram.upsert({
      where: { clinicalRecordId: record.id },
      update: {},
      create: {
        clinicalRecordId: record.id,
        type: 'PERMANENT',
        createdById: USER_IDS.dentistC,
      },
    });

    const currentTooth = await prisma.toothRecord.findFirst({
      where: {
        odontogramId: odontogram.id,
        toothNumber: 55,
        isCurrent: true,
      },
    });
    const toothData = {
      condition: 'CARIES' as const,
      notes: 'Caries oclusal en molar temporal',
    };
    if (currentTooth) {
      await prisma.toothRecord.update({
        where: { id: currentTooth.id },
        data: toothData,
      });
    } else {
      await prisma.toothRecord.create({
        data: {
          odontogramId: odontogram.id,
          toothNumber: 55,
          ...toothData,
          isCurrent: true,
          createdById: USER_IDS.dentistC,
        },
      });
    }

    const existingNote = await prisma.clinicalNote.findFirst({
      where: { clinicalRecordId: record.id, noteType: 'INITIAL' },
    });
    if (!existingNote) {
      await prisma.clinicalNote.create({
        data: {
          clinicalRecordId: record.id,
          authorId: USER_IDS.dentistC,
          noteType: 'INITIAL',
          subjective:
            'Madre refiere que el menor tiene dolor al masticar del lado derecho.',
          objective:
            'Caries oclusal en pieza 55. Denticion mixta en desarrollo normal.',
          assessment: 'Caries en molar temporal. Se recomienda pulpotomia.',
          plan: 'Agendar pulpotomia y selladores preventivos en molares permanentes.',
          status: 'FINAL',
          createdById: USER_IDS.dentistC,
        },
      });
      noteCount++;
    }
  }

  return { recordCount, noteCount };
}
