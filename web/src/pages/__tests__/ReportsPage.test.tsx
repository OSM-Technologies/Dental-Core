import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearTestSession, seedTestSession } from '@/test-utils/auth';

vi.mock('@/hooks/useReports', () => {
  const makeReport = () => ({
    report: {
      total: 3,
      byStatus: [
        { label: 'COMPLETED', count: 2 },
        { label: 'SCHEDULED', count: 1 },
      ],
      byProfessional: [{ label: 'Ana Pérez', count: 3 }],
      byTreatment: [{ label: 'Limpieza', count: 3 }],
      dailySeries: [{ label: '2026-08-01', count: 3 }],
      byGender: [{ label: 'Female', count: 2 }],
      monthlyNew: [{ label: '2026-08', count: 3 }],
      totalItems: 8,
      newInPeriod: 3,
      active: 7,
      inactive: 1,
      lowStock: 1,
      outOfStock: 2,
      expiringSoon: 1,
      expired: 0,
      totalMovements: 5,
      byMovementType: [{ label: 'STOCK_IN', count: 5 }],
      topConsumption: [{ label: 'Anestesia', count: 8 }],
      byLaboratory: [{ label: 'Lab Dental MX', count: 3 }],
    },
    loading: false,
    error: null,
    refetch: vi.fn(),
  });

  return {
    useAppointmentsReport: makeReport,
    usePatientsReport: makeReport,
    useInventoryReport: makeReport,
    useLaboratoryReport: makeReport,
  };
});

const pdfSpy = vi.fn();

vi.mock('@/lib/reportPdf', () => ({
  downloadPdf: (...args: unknown[]) => pdfSpy(...args),
}));

import ReportsPage from '@/pages/ReportsPage';

describe('ReportsPage', () => {
  afterEach(() => {
    clearTestSession();
    pdfSpy.mockClear();
  });

  it('renders the appointments report with stats and charts', async () => {
    seedTestSession({ permissions: ['report.read'] });
    render(<ReportsPage />);

    expect(screen.getByRole('heading', { name: 'Reportes' })).toBeVisible();
    expect(screen.getByText('Total de citas')).toBeVisible();
    expect(screen.getByText('3', { selector: 'div.text-2xl' })).toBeVisible();
    expect(screen.getByText('Completadas')).toBeVisible();
    expect(screen.getByText('Citas por día')).toBeVisible();
    expect(screen.getByText('Por estado')).toBeVisible();
    expect(screen.getByText('Completada')).toBeVisible();
  });

  it('switches between report tabs', async () => {
    const user = userEvent.setup();
    seedTestSession({ permissions: ['report.read'] });
    render(<ReportsPage />);

    await user.click(screen.getByRole('tab', { name: 'Pacientes' }));
    expect(screen.getByText('Pacientes totales')).toBeVisible();

    await user.click(screen.getByRole('tab', { name: 'Inventario' }));
    expect(screen.getByText('Artículos')).toBeVisible();

    await user.click(screen.getByRole('tab', { name: 'Laboratorio' }));
    expect(screen.getByText('Órdenes totales')).toBeVisible();
  });

  it('exports a PDF with the active report data', async () => {
    const user = userEvent.setup();
    seedTestSession({ permissions: ['report.read'] });
    render(<ReportsPage />);

    const exportButton = screen.getByRole('button', { name: 'Exportar PDF' });
    await user.click(exportButton);

    expect(pdfSpy).toHaveBeenCalledTimes(1);
    const input = pdfSpy.mock.calls[0][0] as {
      filename: string;
      title: string;
      stats: { label: string; value: string | number }[];
      charts: unknown[];
      tables: { title: string; rows: { label: string; count: number }[] }[];
    };
    expect(input.filename).toMatch(/^reporte-citas-.*\.pdf$/);
    expect(input.title).toBe('Reporte de citas');
    expect(input.stats[0]).toEqual({ label: 'Total de citas', value: 3 });
    expect(input.charts).toHaveLength(1);
    expect(input.tables.map((t) => t.title)).toEqual([
      'Por estado',
      'Por profesional',
      'Por tratamiento',
    ]);
  });

  it('exports a PDF from the laboratory tab', async () => {
    const user = userEvent.setup();
    seedTestSession({ permissions: ['report.read'] });
    render(<ReportsPage />);

    await user.click(screen.getByRole('tab', { name: 'Laboratorio' }));
    await user.click(screen.getByRole('button', { name: 'Exportar PDF' }));

    const input = pdfSpy.mock.calls[0][0] as { title: string };
    expect(input.title).toBe('Reporte de laboratorio');
  });
});
