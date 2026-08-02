import type { PrismaClient } from '../../src/generated/prisma/client';
import { addDays, startOfToday } from './constants';

interface PatientDef {
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string;
  dateOfBirth: Date;
  gender: string | null;
  address: string | null;
  allergies: string | null;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelationship: string | null;
  isActive: boolean;
  createdAt: Date;
}

const today = startOfToday();

const PATIENTS: PatientDef[] = [
  {
    firstName: 'Maria',
    lastName: 'Gonzalez',
    email: 'maria.gonzalez@example.test',
    phone: '+52 449 100 0001',
    dateOfBirth: new Date('1985-03-15'),
    gender: 'FEMALE',
    address: 'Calle Independencia 101, Centro',
    allergies: null,
    emergencyContactName: 'Jose Gonzalez',
    emergencyContactPhone: '+52 449 200 0001',
    emergencyContactRelationship: 'ESPOSO',
    isActive: true,
    createdAt: addDays(today, -120),
  },
  {
    firstName: 'Juan',
    lastName: 'Perez',
    email: 'juan.perez@example.test',
    phone: '+52 449 100 0002',
    dateOfBirth: new Date('1990-07-22'),
    gender: 'MALE',
    address: 'Av. Universidad 202, Zona Norte',
    allergies: 'Penicilina',
    emergencyContactName: 'Lucia Perez',
    emergencyContactPhone: '+52 449 200 0002',
    emergencyContactRelationship: 'ESPOSA',
    isActive: true,
    createdAt: addDays(today, -100),
  },
  {
    firstName: 'Sofia',
    lastName: 'Ramirez',
    email: null,
    phone: '+52 449 100 0003',
    dateOfBirth: new Date('2000-11-08'),
    gender: 'FEMALE',
    address: 'Calle Morelos 303, Barrio San Marcos',
    allergies: null,
    emergencyContactName: 'Marta Ramirez',
    emergencyContactPhone: '+52 449 200 0003',
    emergencyContactRelationship: 'MADRE',
    isActive: true,
    createdAt: addDays(today, -90),
  },
  {
    firstName: 'Diego',
    lastName: 'Hernandez',
    email: 'diego.hdz@example.test',
    phone: '+52 449 100 0004',
    dateOfBirth: new Date('1978-01-30'),
    gender: 'MALE',
    address: 'Prol. Zaragoza 404, Col. Hidalgo',
    allergies: 'Sulfas, Yodo',
    emergencyContactName: 'Carmen Hernandez',
    emergencyContactPhone: '+52 449 200 0004',
    emergencyContactRelationship: 'ESPOSA',
    isActive: true,
    createdAt: addDays(today, -80),
  },
  {
    firstName: 'Valeria',
    lastName: 'Sanchez',
    email: 'val.sanchez@example.test',
    phone: '+52 449 100 0005',
    dateOfBirth: new Date('1995-06-14'),
    gender: 'FEMALE',
    address: 'Blvd. Lopez Mateos 505, Col. Obraje',
    allergies: null,
    emergencyContactName: 'Pedro Sanchez',
    emergencyContactPhone: '+52 449 200 0005',
    emergencyContactRelationship: 'PADRE',
    isActive: true,
    createdAt: addDays(today, -70),
  },
  {
    firstName: 'Andres',
    lastName: 'Castillo',
    email: 'andres.c@example.test',
    phone: '+52 449 100 0006',
    dateOfBirth: new Date('1982-09-03'),
    gender: 'MALE',
    address: 'Calle Madero 606, Centro',
    allergies: 'Latex',
    emergencyContactName: 'Rosa Castillo',
    emergencyContactPhone: '+52 449 200 0006',
    emergencyContactRelationship: 'HERMANA',
    isActive: true,
    createdAt: addDays(today, -60),
  },
  {
    firstName: 'Camila',
    lastName: 'Torres',
    email: 'camila.t@example.test',
    phone: '+52 449 100 0007',
    dateOfBirth: new Date('2003-04-18'),
    gender: 'FEMALE',
    address: 'Av. Convencion 1914 707, Col. del Trabajo',
    allergies: null,
    emergencyContactName: 'Laura Torres',
    emergencyContactPhone: '+52 449 200 0007',
    emergencyContactRelationship: 'MADRE',
    isActive: true,
    createdAt: addDays(today, -50),
  },
  {
    firstName: 'Luis',
    lastName: 'Mendoza',
    email: null,
    phone: '+52 449 100 0008',
    dateOfBirth: new Date('1972-12-25'),
    gender: 'MALE',
    address: 'Calle 5 de Mayo 808, Barrio de la Salud',
    allergies: 'Aspirina, Ibuprofeno',
    emergencyContactName: 'Elena Mendoza',
    emergencyContactPhone: '+52 449 200 0008',
    emergencyContactRelationship: 'HIJA',
    isActive: true,
    createdAt: addDays(today, -40),
  },
  {
    firstName: 'Fernanda',
    lastName: 'Ruiz',
    email: 'fernanda.ruiz@example.test',
    phone: '+52 449 100 0009',
    dateOfBirth: new Date('1988-08-08'),
    gender: 'FEMALE',
    address: 'Calle Allende 909, Col. de los Maestros',
    allergies: 'Penicilina',
    emergencyContactName: 'Oscar Ruiz',
    emergencyContactPhone: '+52 449 200 0009',
    emergencyContactRelationship: 'PADRE',
    isActive: true,
    createdAt: addDays(today, -30),
  },
  {
    firstName: 'Ricardo',
    lastName: 'Navarro',
    email: 'ricardo.n@example.test',
    phone: '+52 449 100 0010',
    dateOfBirth: new Date('1993-02-10'),
    gender: 'MALE',
    address: 'Av. Gomez Morin 1010, Col. San Pablo',
    allergies: null,
    emergencyContactName: 'Adriana Navarro',
    emergencyContactPhone: '+52 449 200 0010',
    emergencyContactRelationship: 'ESPOSA',
    isActive: true,
    createdAt: addDays(today, -20),
  },
  {
    firstName: 'Elena',
    lastName: 'Vargas',
    email: null,
    phone: '+52 449 100 0011',
    dateOfBirth: new Date('1965-05-01'),
    gender: 'FEMALE',
    address: 'Calle Juarez 1111, Col. Fatima',
    allergies: 'Alendronato',
    emergencyContactName: 'Miguel Vargas',
    emergencyContactPhone: '+52 449 200 0011',
    emergencyContactRelationship: 'HIJO',
    isActive: true,
    createdAt: addDays(today, -15),
  },
  {
    firstName: 'Mateo',
    lastName: 'Aguilar',
    email: 'mateo.a@example.test',
    phone: '+52 449 100 0012',
    dateOfBirth: new Date('2010-10-20'),
    gender: 'MALE',
    address: 'Calle Victoria 1212, Col. Gremial',
    allergies: null,
    emergencyContactName: 'Sara Aguilar',
    emergencyContactPhone: '+52 449 200 0012',
    emergencyContactRelationship: 'MADRE',
    isActive: true,
    createdAt: addDays(today, -10),
  },
  {
    firstName: 'Patricia',
    lastName: 'Flores',
    email: 'patricia.f@example.test',
    phone: '+52 449 100 0013',
    dateOfBirth: new Date('1998-07-07'),
    gender: 'FEMALE',
    address: 'Blvd. Adolfo Ruiz Cortines 1313, Col. Gremial',
    allergies: null,
    emergencyContactName: 'Hector Flores',
    emergencyContactPhone: '+52 449 200 0013',
    emergencyContactRelationship: 'ESPOSO',
    isActive: true,
    createdAt: addDays(today, -5),
  },
  {
    firstName: 'Alejandro',
    lastName: 'Reyes',
    email: 'alex.reyes@example.test',
    phone: '+52 449 100 0014',
    dateOfBirth: new Date('1980-04-12'),
    gender: 'MALE',
    address: 'Calle 16 de Septiembre 1414, Centro',
    allergies: null,
    emergencyContactName: 'Norma Reyes',
    emergencyContactPhone: '+52 449 200 0014',
    emergencyContactRelationship: 'ESPOSA',
    isActive: true,
    createdAt: addDays(today, -3),
  },
  {
    firstName: 'Gabriela',
    lastName: 'Ortiz',
    email: 'gaby.ortiz@example.test',
    phone: '+52 449 100 0015',
    dateOfBirth: new Date('1992-11-30'),
    gender: 'FEMALE',
    address: 'Av. de los Fundadores 1515, Col. San Marcos',
    allergies: 'Iodo',
    emergencyContactName: 'Daniel Ortiz',
    emergencyContactPhone: '+52 449 200 0015',
    emergencyContactRelationship: 'HERMANO',
    isActive: true,
    createdAt: addDays(today, -1),
  },
  {
    firstName: 'Martin',
    lastName: 'Luna',
    email: 'martin.luna@example.test',
    phone: '+52 449 100 0016',
    dateOfBirth: new Date('1958-06-20'),
    gender: 'MALE',
    address: 'Prol. Independencia 1616, Barrio Estacion',
    allergies: 'Enalapril',
    emergencyContactName: 'Luisa Luna',
    emergencyContactPhone: '+52 449 200 0016',
    emergencyContactRelationship: 'HIJA',
    isActive: false,
    createdAt: addDays(today, -200),
  },
  {
    firstName: 'Natalia',
    lastName: 'Ponce',
    email: null,
    phone: '+52 449 100 0017',
    dateOfBirth: new Date('1996-03-25'),
    gender: 'FEMALE',
    address: 'Calle Gonzalez Saracho 1717, Col. San Antonio',
    allergies: null,
    emergencyContactName: 'Fernando Ponce',
    emergencyContactPhone: '+52 449 200 0017',
    emergencyContactRelationship: 'PADRE',
    isActive: false,
    createdAt: addDays(today, -180),
  },
  {
    firstName: 'Emiliano',
    lastName: 'Santos',
    email: 'emiliano.s@example.test',
    phone: '+52 449 100 0018',
    dateOfBirth: new Date('2015-09-10'),
    gender: 'MALE',
    address: 'Av. Siglo XXI 1818, Col. Villas',
    allergies: null,
    emergencyContactName: 'Claudia Santos',
    emergencyContactPhone: '+52 449 200 0018',
    emergencyContactRelationship: 'MADRE',
    isActive: true,
    createdAt: today,
  },
  {
    firstName: 'Carmen',
    lastName: 'Diaz',
    email: 'carmen.diaz@example.test',
    phone: '+52 449 100 0019',
    dateOfBirth: new Date('1970-01-15'),
    gender: 'FEMALE',
    address: 'Calle Nieto 1919, Barrio Encino',
    allergies: 'Penicilina',
    emergencyContactName: 'Roberto Diaz',
    emergencyContactPhone: '+52 449 200 0019',
    emergencyContactRelationship: 'HIJO',
    isActive: true,
    createdAt: addDays(today, -7),
  },
  {
    firstName: 'Javier',
    lastName: 'Cruz',
    email: 'javier.cruz@example.test',
    phone: '+52 449 100 0020',
    dateOfBirth: new Date('1987-12-01'),
    gender: 'MALE',
    address: 'Prol. Allende 2020, Col. Bellavista',
    allergies: null,
    emergencyContactName: 'Monica Cruz',
    emergencyContactPhone: '+52 449 200 0020',
    emergencyContactRelationship: 'ESPOSA',
    isActive: true,
    createdAt: addDays(today, -4),
  },
];

export async function seedPatients(
  prisma: PrismaClient,
  clinicId: string,
): Promise<{
  count: number;
  activeCount: number;
  inactiveCount: number;
  ids: string[];
  activeIds: string[];
  inactiveIds: string[];
  newThisWeekCount: number;
}> {
  const allIds: string[] = [];
  const activeIds: string[] = [];
  const inactiveIds: string[] = [];
  let newThisWeek = 0;
  const sevenDaysAgo = addDays(today, -7);

  for (const p of PATIENTS) {
    const record = await prisma.patient.upsert({
      where: { phone: p.phone },
      update: {
        clinicId,
        firstName: p.firstName,
        lastName: p.lastName,
        email: p.email,
        dateOfBirth: p.dateOfBirth,
        gender: p.gender,
        address: p.address,
        allergies: p.allergies,
        emergencyContactName: p.emergencyContactName,
        emergencyContactPhone: p.emergencyContactPhone,
        emergencyContactRelationship: p.emergencyContactRelationship,
        isActive: p.isActive,
      },
      create: { ...p, clinicId },
    });
    allIds.push(record.id);
    if (p.isActive) {
      activeIds.push(record.id);
    } else {
      inactiveIds.push(record.id);
    }
    if (p.createdAt >= sevenDaysAgo) {
      newThisWeek++;
    }
  }

  return {
    count: PATIENTS.length,
    activeCount: activeIds.length,
    inactiveCount: inactiveIds.length,
    ids: allIds,
    activeIds,
    inactiveIds,
    newThisWeekCount: newThisWeek,
  };
}
