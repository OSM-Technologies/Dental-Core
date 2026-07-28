export const CLINIC_ID = '00000000-0000-0000-0000-000000000001';

export const USER_IDS = {
  admin: '00000000-0000-4000-8000-000000000010',
  dentistA: '00000000-0000-4000-8000-000000000011',
  dentistB: '00000000-0000-4000-8000-000000000012',
  dentistC: '00000000-0000-4000-8000-000000000013',
  dentistD: '00000000-0000-4000-8000-000000000014',
  reception: '00000000-0000-4000-8000-000000000015',
  assistant: '00000000-0000-4000-8000-000000000016',
  inventoryLabManager: '00000000-0000-4000-8000-000000000017',
  auditor: '00000000-0000-4000-8000-000000000018',
  noAccess: '00000000-0000-4000-8000-000000000019',
} as const;

export const STAFF_IDS = {
  admin: '00000000-0000-4000-8000-000000000020',
  dentistA: '00000000-0000-4000-8000-000000000021',
  dentistB: '00000000-0000-4000-8000-000000000022',
  dentistC: '00000000-0000-4000-8000-000000000023',
  dentistD: '00000000-0000-4000-8000-000000000024',
  reception: '00000000-0000-4000-8000-000000000025',
  assistant: '00000000-0000-4000-8000-000000000026',
  inventoryLabManager: '00000000-0000-4000-8000-000000000027',
} as const;

export const ROLE_CODES = {
  ADMIN: 'ADMIN',
  DENTIST: 'DENTIST',
  RECEPTIONIST: 'RECEPTIONIST',
  ASSISTANT: 'ASSISTANT',
  INVENTORY_LAB_MANAGER: 'INVENTORY_LAB_MANAGER',
  AUDITOR: 'AUDITOR',
} as const;

export const STAFF_ROLES = {
  ADMIN: 'CHIEF ADMINISTRATOR',
  DENTIST: 'DENTIST',
  RECEPTIONIST: 'RECEPTIONIST',
  ASSISTANT: 'ASSISTANT',
  INVENTORY_LAB_MANAGER: 'INVENTORY_LAB_MANAGER',
} as const;

export const TEST_USERS = [
  {
    id: USER_IDS.admin,
    firstName: 'Admin',
    lastName: 'DentalCore',
    email: 'admin@dentalcore.test',
    password: 'Admin123!',
    status: 'ACTIVE' as const,
  },
  {
    id: USER_IDS.dentistA,
    firstName: 'Ana',
    lastName: 'Martinez',
    email: 'dentist@dentalcore.test',
    password: 'Dentist123!',
    status: 'ACTIVE' as const,
  },
  {
    id: USER_IDS.dentistB,
    firstName: 'Carlos',
    lastName: 'Herrera',
    email: 'dentist2@dentalcore.test',
    password: 'Dentist123!',
    status: 'ACTIVE' as const,
  },
  {
    id: USER_IDS.dentistC,
    firstName: 'Fernanda',
    lastName: 'Lopez',
    email: 'dentist3@dentalcore.test',
    password: 'Dentist123!',
    status: 'ACTIVE' as const,
  },
  {
    id: USER_IDS.dentistD,
    firstName: 'Roberto',
    lastName: 'Diaz',
    email: 'dentist4@dentalcore.test',
    password: 'Dentist123!',
    status: 'ACTIVE' as const,
  },
  {
    id: USER_IDS.reception,
    firstName: 'Laura',
    lastName: 'Gomez',
    email: 'reception@dentalcore.test',
    password: 'Reception123!',
    status: 'ACTIVE' as const,
  },
  {
    id: USER_IDS.assistant,
    firstName: 'Miguel',
    lastName: 'Torres',
    email: 'assistant@dentalcore.test',
    password: 'Assistant123!',
    status: 'ACTIVE' as const,
  },
  {
    id: USER_IDS.inventoryLabManager,
    firstName: 'Sofia',
    lastName: 'Nava',
    email: 'inventory.lab@dentalcore.test',
    password: 'Inventory123!',
    status: 'ACTIVE' as const,
  },
  {
    id: USER_IDS.auditor,
    firstName: 'Jorge',
    lastName: 'Rivas',
    email: 'auditor@dentalcore.test',
    password: 'Auditor123!',
    status: 'ACTIVE' as const,
  },
  {
    id: USER_IDS.noAccess,
    firstName: 'Nora',
    lastName: 'SinPermisos',
    email: 'noaccess@dentalcore.test',
    password: 'NoAccess123!',
    status: 'ACTIVE' as const,
  },
] as const;

export const allUserIds = Object.values(USER_IDS);

export function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function setHours(date: Date, hours: number, minutes: number): Date {
  const d = new Date(date);
  d.setHours(hours, minutes, 0, 0);
  return d;
}
