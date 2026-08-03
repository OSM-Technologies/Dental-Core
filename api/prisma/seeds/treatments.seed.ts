import type { PrismaClient } from '../../src/generated/prisma/client';

interface TreatmentDef {
  name: string;
  description: string;
  price: number;
  estimatedDuration: number;
  isActive: boolean;
}

const TREATMENTS: TreatmentDef[] = [
  {
    name: 'Consulta general',
    description: 'Valoracion inicial y diagnostico',
    price: 500.0,
    estimatedDuration: 30,
    isActive: true,
  },
  {
    name: 'Limpieza dental',
    description: 'Profilaxis dental completa',
    price: 800.0,
    estimatedDuration: 45,
    isActive: true,
  },
  {
    name: 'Aplicacion de fluor',
    description: 'Aplicacion topica de barniz de fluor',
    price: 350.0,
    estimatedDuration: 15,
    isActive: true,
  },
  {
    name: 'Resina dental',
    description: 'Obturacion con resina fotocurable',
    price: 1200.0,
    estimatedDuration: 45,
    isActive: true,
  },
  {
    name: 'Extraccion simple',
    description: 'Exodoncia de pieza dental no complicada',
    price: 900.0,
    estimatedDuration: 30,
    isActive: true,
  },
  {
    name: 'Endodoncia',
    description: 'Tratamiento de conductos radiculares',
    price: 3500.0,
    estimatedDuration: 90,
    isActive: true,
  },
  {
    name: 'Blanqueamiento dental',
    description: 'Blanqueamiento con gel de peroxido',
    price: 2500.0,
    estimatedDuration: 60,
    isActive: true,
  },
  {
    name: 'Corona dental',
    description: 'Corona de porcelana sobre implante o munon',
    price: 4500.0,
    estimatedDuration: 90,
    isActive: true,
  },
  {
    name: 'Ortodoncia - valoracion',
    description: 'Evaluacion inicial para tratamiento de ortodoncia',
    price: 800.0,
    estimatedDuration: 45,
    isActive: true,
  },
  {
    name: 'Radiografia panoramica',
    description: 'Radiografia panoramica digital',
    price: 400.0,
    estimatedDuration: 10,
    isActive: true,
  },
  {
    name: 'Radiografia periapical',
    description: 'Radiografia periapical individual',
    price: 150.0,
    estimatedDuration: 5,
    isActive: true,
  },
  {
    name: 'Sellador de fosetas y fisuras',
    description: 'Aplicacion de sellador en molares',
    price: 600.0,
    estimatedDuration: 20,
    isActive: true,
  },
  {
    name: 'Pulpotomia',
    description: 'Tratamiento pulpar en denticion temporal',
    price: 1500.0,
    estimatedDuration: 45,
    isActive: false,
  },
  {
    name: 'Curacion con ionomero',
    description: 'Obturacion temporal con ionomero de vidrio',
    price: 700.0,
    estimatedDuration: 30,
    isActive: true,
  },
  {
    name: 'Protector bucal',
    description: 'Fabricacion de guarda oclusal personalizada',
    price: 1800.0,
    estimatedDuration: 30,
    isActive: true,
  },
];

export async function seedTreatments(
  prisma: PrismaClient,
  clinicId: string,
): Promise<{ count: number; activeIds: string[]; inactiveIds: string[] }> {
  const activeIds: string[] = [];
  const inactiveIds: string[] = [];

  for (const t of TREATMENTS) {
    const record = await prisma.treatment.upsert({
      where: { clinicId_name: { clinicId, name: t.name } },
      update: {
        description: t.description,
        price: t.price,
        estimatedDuration: t.estimatedDuration,
        isActive: t.isActive,
      },
      create: {
        clinicId,
        name: t.name,
        description: t.description,
        price: t.price,
        estimatedDuration: t.estimatedDuration,
        isActive: t.isActive,
      },
    });
    if (t.isActive) {
      activeIds.push(record.id);
    } else {
      inactiveIds.push(record.id);
    }
  }

  return { count: TREATMENTS.length, activeIds, inactiveIds };
}
