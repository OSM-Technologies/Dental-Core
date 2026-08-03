import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearTestSession, seedTestSession } from '@/test-utils/auth';

const mockPatient = {
  id: 'patient-1',
  firstName: 'María',
  lastName: 'López',
  phone: '5551234567',
  email: 'maria@example.com',
  dateOfBirth: '1990-05-15T00:00:00.000Z',
  gender: 'Female',
  address: 'Av. Reforma 123',
  allergies: 'Penicilina',
  emergencyContactName: 'Juan López',
  emergencyContactPhone: '5559876543',
  emergencyContactRelationship: 'Esposo',
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

vi.mock('@/hooks/usePatientDetail', () => ({
  usePatientDetail: () => ({
    patient: mockPatient,
    loading: false,
    patientError: null,
    summary: {
      allergies: ['Penicilina'],
      medications: ['Amoxicilina 500mg'],
      conditions: ['Hipertensión'],
      lastVisit: '2026-07-20T00:00:00.000Z',
      nextAppointment: null,
    },
    appointments: [
      {
        id: 'appt-1',
        startAt: new Date(Date.now() + 86400000).toISOString(),
        status: 'CONFIRMED',
        staffName: 'Dr. Ana Pérez',
        treatmentName: 'Limpieza',
      },
    ],
    appointmentsLoading: false,
    plans: [
      {
        id: 'plan-1',
        title: 'Ortodoncia',
        status: 'IN_PROGRESS',
        progressPercentage: 40,
      },
    ],
    plansLoading: false,
    labOrders: [
      {
        id: 'lab-1',
        orderNumber: 'LAB-0001',
        workType: 'Corona',
        laboratoryName: 'Lab Dental MX',
        status: 'READY',
        isOverdue: false,
      },
    ],
    labOrdersLoading: false,
    error: null,
  }),
}));

import PatientDetailPage from '@/pages/PatientDetailPage';

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/patients/patient-1']}>
      <Routes>
        <Route path="/patients/:patientId" element={<PatientDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('PatientDetailPage', () => {
  afterEach(() => {
    clearTestSession();
  });

  it('renders patient profile and clinical sections', () => {
    seedTestSession({ permissions: ['patient.read'] });
    renderPage();

    expect(screen.getByText('María López')).toBeVisible();
    expect(screen.getByText('5551234567')).toBeVisible();
    expect(screen.getByText('Información de contacto')).toBeVisible();
    expect(screen.getByText('Resumen clínico')).toBeVisible();
    expect(screen.getByText('Próximas citas')).toBeVisible();
    expect(screen.getByText('Planes de tratamiento')).toBeVisible();
    expect(screen.getByText('Órdenes de laboratorio')).toBeVisible();
    expect(screen.getByText('Dr. Ana Pérez', { exact: false })).toBeVisible();
    expect(screen.getByText('Ortodoncia')).toBeVisible();
    expect(screen.getByText('LAB-0001', { exact: false })).toBeVisible();
  });

  it('highlights allergies in a danger banner', () => {
    seedTestSession({ permissions: ['patient.read'] });
    renderPage();

    expect(screen.getByRole('alert')).toBeVisible();
    expect(screen.getByText('Alergias registradas')).toBeVisible();
    expect(screen.getByText('• Penicilina')).toBeVisible();
  });

  it('links to records, plans and lab modules', () => {
    seedTestSession({ permissions: ['patient.read'] });
    renderPage();

    expect(screen.getByRole('link', { name: 'Expediente' })).toHaveAttribute(
      'href',
      '/patients/patient-1/records',
    );
    expect(screen.getByRole('link', { name: 'Planes' })).toHaveAttribute(
      'href',
      '/patients/patient-1/treatment-plans',
    );
    expect(screen.getByRole('link', { name: 'Laboratorio' })).toHaveAttribute(
      'href',
      '/lab?patientId=patient-1',
    );
  });
});
