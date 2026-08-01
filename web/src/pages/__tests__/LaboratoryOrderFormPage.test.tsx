import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const mocks = vi.hoisted(() => ({
  createOrder: vi.fn().mockResolvedValue({ data: { createLaboratoryOrder: { id: 'lo1' } } }),
  updateOrder: vi.fn().mockResolvedValue({ data: { updateLaboratoryOrder: { id: 'lo1' } } }),
  order: null as Record<string, unknown> | null,
}));

vi.mock('@apollo/client/react', () => ({
  useQuery: vi.fn((query: { definitions?: { name?: { value?: string } }[] }) => {
    const name = query.definitions?.[0]?.name?.value;
    if (name === 'Staff') {
      return { data: { staff: [{ id: 's1', userName: 'Dra. Ruiz', role: 'DENTIST' }] } };
    }
    return {
      data: {
        treatmentPlansByPatient: {
          items: [
            {
              id: 'tp1',
              title: 'Plan corona',
              status: 'APPROVED',
              items: [{ id: 'tpi1', treatmentName: 'Corona dental', toothNumber: 11 }],
            },
          ],
        },
      },
    };
  }),
  useMutation: vi.fn(() => [vi.fn().mockResolvedValue({ data: {} }), { loading: false }]),
}));

vi.mock('@/hooks/usePatients', () => ({
  usePatients: vi.fn(() => ({
    patients: [{ id: 'p1', firstName: 'Ana', lastName: 'Pérez' }],
  })),
}));

vi.mock('@/hooks/useTreatments', () => ({
  useTreatments: vi.fn(() => ({
    treatments: [{ id: 't1', name: 'Corona dental', isActive: true }],
  })),
}));

vi.mock('@/hooks/useLaboratoryOrders', () => ({
  useLaboratories: vi.fn(() => ({
    laboratories: [{ id: 'lab1', name: 'Lab Dental MX', isActive: true }],
  })),
  useLaboratoryOrder: vi.fn(() => ({ order: mocks.order, loading: false, error: null })),
  useLaboratoryOrderMutations: vi.fn(() => ({
    createOrder: mocks.createOrder,
    updateOrder: mocks.updateOrder,
  })),
}));

import LaboratoryOrderFormPage from '@/pages/LaboratoryOrderFormPage';

describe('LaboratoryOrderFormPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.order = null;
    mocks.createOrder.mockResolvedValue({ data: { createLaboratoryOrder: { id: 'lo1' } } });
    mocks.updateOrder.mockResolvedValue({ data: { updateLaboratoryOrder: { id: 'lo1' } } });
  });

  it('validates required fields', () => {
    render(
      <MemoryRouter initialEntries={['/lab/new']}>
        <Routes><Route path="/lab/new" element={<LaboratoryOrderFormPage />} /></Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByText('Crear orden'));

    const patient = screen.getByLabelText('Paciente *');
    const staff = screen.getByLabelText('Odontólogo responsable *');
    const laboratory = screen.getByLabelText('Laboratorio *');
    const toothNumbers = screen.getByLabelText('Piezas dentales *');
    const description = screen.getByLabelText('Descripción / instrucciones *');

    expect(screen.getByText('Selecciona paciente.')).toBeDefined();
    expect(patient).toHaveAttribute('aria-describedby', 'lab-order-patient-error');
    expect(staff).toHaveAttribute('aria-describedby', 'lab-order-staff-error');
    expect(laboratory).toHaveAttribute('aria-describedby', 'lab-order-laboratory-error');
    expect(toothNumbers).toHaveAttribute('aria-describedby', 'lab-order-teeth-error');
    expect(description).toHaveAttribute('aria-describedby', 'lab-order-description-error');
  });

  it('creates order with real selector values', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/lab/new']}>
        <Routes>
          <Route path="/lab/new" element={<LaboratoryOrderFormPage />} />
          <Route path="/lab/:orderId" element={<div>Detalle</div>} />
        </Routes>
      </MemoryRouter>,
    );

    await user.click(screen.getByLabelText('Paciente *'));
    await user.click(await screen.findByRole('option', { name: /Ana Pérez/i }));
    fireEvent.change(screen.getByLabelText('Odontólogo responsable *'), { target: { value: 's1' } });
    fireEvent.change(screen.getByLabelText('Laboratorio *'), { target: { value: 'lab1' } });
    fireEvent.change(screen.getByLabelText('Tratamiento'), { target: { value: 't1' } });
    fireEvent.change(screen.getByLabelText('Plan de tratamiento'), { target: { value: 'tp1' } });
    fireEvent.change(screen.getByLabelText('Ítem del plan'), { target: { value: 'tpi1' } });
    fireEvent.change(screen.getByPlaceholderText('11, 12, 21'), { target: { value: '11, 12' } });
    fireEvent.change(screen.getByPlaceholderText('Instrucciones para el laboratorio'), { target: { value: 'Corona zirconia' } });

    fireEvent.click(screen.getByText('Crear orden'));

    expect(mocks.createOrder).toHaveBeenCalledWith(expect.objectContaining({
      patientId: 'p1',
      staffId: 's1',
      laboratoryId: 'lab1',
      treatmentPlanItemId: 'tpi1',
      toothNumbers: [11, 12],
    }));
  });

  it('rejects an estimated delivery date in the past', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/lab/new']}>
        <Routes>
          <Route path="/lab/new" element={<LaboratoryOrderFormPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await user.click(screen.getByLabelText('Paciente *'));
    await user.click(await screen.findByRole('option', { name: /Ana Pérez/i }));
    fireEvent.change(screen.getByLabelText('Odontólogo responsable *'), { target: { value: 's1' } });
    fireEvent.change(screen.getByLabelText('Laboratorio *'), { target: { value: 'lab1' } });
    fireEvent.change(screen.getByPlaceholderText('11, 12, 21'), { target: { value: '11' } });
    fireEvent.change(screen.getByPlaceholderText('Instrucciones para el laboratorio'), { target: { value: 'Corona zirconia' } });

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const value = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
    fireEvent.change(screen.getByLabelText('Entrega estimada'), { target: { value } });
    await user.click(screen.getByText('Crear orden'));

    expect(screen.getByText('La entrega estimada no puede ser anterior a hoy.')).toBeVisible();
    expect(mocks.createOrder).not.toHaveBeenCalled();
  });

  it('omits immutable patientId from the update payload', async () => {
    const user = userEvent.setup();
    mocks.order = {
      id: 'lo1',
      patientId: 'p1',
      patientName: 'Ana Pérez',
      staffId: 's1',
      laboratoryId: 'lab1',
      treatmentId: 't1',
      treatmentPlanId: 'tp1',
      treatmentPlanItemId: 'tpi1',
      appointmentId: null,
      workType: 'CROWN',
      toothNumbers: [11],
      description: 'Corona zirconia',
      material: 'Zirconia',
      shade: 'A2',
      expectedDeliveryAt: null,
      estimatedCost: 1200,
      finalCost: null,
      clinicalNotes: null,
      internalNotes: null,
    };

    render(
      <MemoryRouter initialEntries={['/lab/lo1/edit']}>
        <Routes>
          <Route path="/lab/:orderId/edit" element={<LaboratoryOrderFormPage />} />
          <Route path="/lab/:orderId" element={<div>Detalle</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByLabelText('Paciente *')).toBeDisabled();
    await user.clear(screen.getByLabelText('Descripción / instrucciones *'));
    await user.type(
      screen.getByLabelText('Descripción / instrucciones *'),
      'Corona zirconia ajustada',
    );
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(mocks.updateOrder).toHaveBeenCalledWith(
      'lo1',
      expect.objectContaining({
        description: 'Corona zirconia ajustada',
      }),
    );
    const updateInput = mocks.updateOrder.mock.calls[0][1];
    expect(updateInput).not.toHaveProperty('patientId');
  });
});
