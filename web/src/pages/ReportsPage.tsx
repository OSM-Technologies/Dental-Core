import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DatePicker } from '@/components/shared/DatePicker';
import { ErrorAlert } from '@/components/shared/ErrorAlert';
import { PageHeader } from '@/components/shared/PageHeader';
import { BarChart } from '@/components/reports/BarChart';
import { LineChart } from '@/components/reports/LineChart';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { downloadPdf } from '@/lib/reportPdf';
import {
  useAppointmentsReport,
  useInventoryReport,
  useLaboratoryReport,
  usePatientsReport,
  type ReportCountEntry,
} from '@/hooks/useReports';
import { toLocalDateInputValue } from '@/lib/date';
import { Download, BarChart3 } from 'lucide-react';

function todayRange(): { startDate: string; endDate: string } {
  const s = new Date(); s.setHours(0, 0, 0, 0);
  const e = new Date(); e.setHours(23, 59, 59, 999);
  return { startDate: s.toISOString(), endDate: e.toISOString() };
}

function dateRange(days: number): { startDate: string; endDate: string } {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - days);
  start.setHours(0, 0, 0, 0);
  end.setHours(23, 59, 59, 999);
  return { startDate: start.toISOString(), endDate: end.toISOString() };
}

const PERIODS = [
  { key: 'today', label: 'Hoy' },
  { key: '7d', label: '7 Días' },
  { key: '30d', label: '30 Días' },
  { key: 'month', label: 'Este Mes' },
  { key: 'custom', label: 'Personalizado' },
] as const;

const STATUS_LABELS: Record<string, string> = {
  SCHEDULED: 'Programada',
  CONFIRMED: 'Confirmada',
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada',
  NO_SHOW: 'No asistió',
  DRAFT: 'Borrador',
  REQUESTED: 'Solicitada',
  SENT: 'Enviada',
  IN_PROGRESS: 'En proceso',
  READY: 'Lista',
  DELIVERED: 'Entregada',
  INITIAL_STOCK: 'Stock inicial',
  STOCK_IN: 'Entrada',
  CONSUMPTION: 'Consumo',
  ADJUSTMENT_IN: 'Ajuste +',
  ADJUSTMENT_OUT: 'Ajuste -',
  RETURN: 'Devolución',
  EXPIRED: 'Vencido',
  DAMAGED: 'Dañado',
  LOST: 'Perdido',
};

function labelOf(key: string): string {
  return STATUS_LABELS[key] ?? key;
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-2xl font-heading font-bold text-foreground tabular-nums">{value}</div>
      </CardContent>
    </Card>
  );
}

function CountTable({ title, rows, headers = ['Categoría', 'Cantidad'] }: {
  title: string;
  rows: ReportCountEntry[];
  headers?: [string, string];
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <h3 className="text-sm font-semibold text-foreground mb-3">{title}</h3>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4 text-center">Sin datos</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{headers[0]}</TableHead>
                <TableHead className="text-right">{headers[1]}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={`${title}-${r.label}`}>
                  <TableCell className="text-sm">{labelOf(r.label)}</TableCell>
                  <TableCell className="text-right tabular-nums text-sm">{r.count}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

function ExportPdfButton({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="outline" size="sm" onClick={onClick}>
      <Download className="size-4" /> Exportar PDF
    </Button>
  );
}

function formatPeriodLabel(startDate: string, endDate: string): string {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const fmt = (d: Date) =>
    d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
  return `Período: del ${fmt(start)} al ${fmt(end)}`;
}

function AppointmentsTab({ input }: { input: { startDate: string; endDate: string } }) {
  const { report, loading, error } = useAppointmentsReport(input);
  if (loading) return <Skeleton className="h-40 rounded-2xl" />;
  if (error) return <ErrorAlert error={error} />;
  if (!report) return <ErrorAlert message="No se pudo cargar el reporte." />;

  const exportPdf = () =>
    downloadPdf({
      filename: `reporte-citas-${input.startDate.slice(0, 10)}.pdf`,
      title: 'Reporte de citas',
      periodLabel: formatPeriodLabel(input.startDate, input.endDate),
      stats: [
        { label: 'Total de citas', value: report.total },
        { label: 'Completadas', value: report.byStatus.find((s) => s.label === 'COMPLETED')?.count ?? 0 },
        { label: 'Canceladas', value: report.byStatus.find((s) => s.label === 'CANCELLED')?.count ?? 0 },
        { label: 'Programadas', value: report.byStatus.find((s) => s.label === 'SCHEDULED')?.count ?? 0 },
        { label: 'No asistió', value: report.byStatus.find((s) => s.label === 'NO_SHOW')?.count ?? 0 },
      ],
      charts: [{ type: 'line', title: 'Citas por día', data: report.dailySeries }],
      tables: [
        { title: 'Por estado', rows: report.byStatus },
        { title: 'Por profesional', rows: report.byProfessional },
        { title: 'Por tratamiento', rows: report.byTreatment },
      ],
    });

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <ExportPdfButton onClick={exportPdf} />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Total de citas" value={report.total} />
        <StatCard label="Completadas" value={report.byStatus.find((s) => s.label === 'COMPLETED')?.count ?? 0} />
        <StatCard label="Canceladas" value={report.byStatus.find((s) => s.label === 'CANCELLED')?.count ?? 0} />
        <StatCard label="Programadas" value={report.byStatus.find((s) => s.label === 'SCHEDULED')?.count ?? 0} />
      </div>
      <Card>
        <CardContent className="p-4">
          <LineChart data={report.dailySeries} title="Citas por día" />
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <CountTable title="Por estado" rows={report.byStatus} />
        <CountTable title="Por profesional" rows={report.byProfessional} />
        <CountTable title="Por tratamiento" rows={report.byTreatment} />
      </div>
    </div>
  );
}

function PatientsTab({ input }: { input: { startDate: string; endDate: string } }) {
  const { report, loading, error } = usePatientsReport(input);
  if (loading) return <Skeleton className="h-40 rounded-2xl" />;
  if (error) return <ErrorAlert error={error} />;
  if (!report) return <ErrorAlert message="No se pudo cargar el reporte." />;

  const exportPdf = () =>
    downloadPdf({
      filename: `reporte-pacientes-${input.startDate.slice(0, 10)}.pdf`,
      title: 'Reporte de pacientes',
      periodLabel: formatPeriodLabel(input.startDate, input.endDate),
      stats: [
        { label: 'Pacientes totales', value: report.total },
        { label: 'Nuevos en el período', value: report.newInPeriod },
        { label: 'Activos', value: report.active },
        { label: 'Inactivos', value: report.inactive },
      ],
      charts: [{ type: 'bar', title: 'Nuevos pacientes por mes', data: report.monthlyNew }],
      tables: [{ title: 'Por género', rows: report.byGender }],
    });

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <ExportPdfButton onClick={exportPdf} />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Pacientes totales" value={report.total} />
        <StatCard label="Nuevos en el período" value={report.newInPeriod} />
        <StatCard label="Activos" value={report.active} />
        <StatCard label="Inactivos" value={report.inactive} />
      </div>
      <Card>
        <CardContent className="p-4">
          <BarChart data={report.monthlyNew} title="Nuevos pacientes por mes" maxBars={12} />
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <CountTable title="Por género" rows={report.byGender} />
      </div>
    </div>
  );
}

function InventoryTab({ input }: { input: { startDate: string; endDate: string } }) {
  const { report, loading, error } = useInventoryReport(input);
  if (loading) return <Skeleton className="h-40 rounded-2xl" />;
  if (error) return <ErrorAlert error={error} />;
  if (!report) return <ErrorAlert message="No se pudo cargar el reporte." />;

  const exportPdf = () =>
    downloadPdf({
      filename: `reporte-inventario-${input.startDate.slice(0, 10)}.pdf`,
      title: 'Reporte de inventario',
      periodLabel: formatPeriodLabel(input.startDate, input.endDate),
      stats: [
        { label: 'Artículos', value: report.totalItems },
        { label: 'Stock bajo', value: report.lowStock },
        { label: 'Agotados', value: report.outOfStock },
        { label: 'Por vencer', value: report.expiringSoon },
        { label: 'Vencidos', value: report.expired },
        { label: 'Movimientos', value: report.totalMovements },
      ],
      charts: [{ type: 'bar', title: 'Top consumo de insumos', data: report.topConsumption }],
      tables: [{ title: 'Movimientos por tipo', rows: report.byMovementType }],
    });

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <ExportPdfButton onClick={exportPdf} />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard label="Artículos" value={report.totalItems} />
        <StatCard label="Stock bajo" value={report.lowStock} />
        <StatCard label="Agotados" value={report.outOfStock} />
        <StatCard label="Por vencer" value={report.expiringSoon} />
        <StatCard label="Vencidos" value={report.expired} />
        <StatCard label="Movimientos" value={report.totalMovements} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-4">
            <BarChart data={report.topConsumption} title="Top consumo de insumos" maxBars={10} />
          </CardContent>
        </Card>
        <CountTable title="Movimientos por tipo" rows={report.byMovementType} />
      </div>
    </div>
  );
}

function LaboratoryTab({ input }: { input: { startDate: string; endDate: string } }) {
  const { report, loading, error } = useLaboratoryReport(input);
  if (loading) return <Skeleton className="h-40 rounded-2xl" />;
  if (error) return <ErrorAlert error={error} />;
  if (!report) return <ErrorAlert message="No se pudo cargar el reporte." />;

  const exportPdf = () =>
    downloadPdf({
      filename: `reporte-laboratorio-${input.startDate.slice(0, 10)}.pdf`,
      title: 'Reporte de laboratorio',
      periodLabel: formatPeriodLabel(input.startDate, input.endDate),
      stats: [
        { label: 'Órdenes totales', value: report.total },
        { label: 'En proceso', value: report.byStatus.find((s) => s.label === 'IN_PROGRESS')?.count ?? 0 },
        { label: 'Listas', value: report.byStatus.find((s) => s.label === 'READY')?.count ?? 0 },
        { label: 'Canceladas', value: report.byStatus.find((s) => s.label === 'CANCELLED')?.count ?? 0 },
      ],
      tables: [
        { title: 'Por estado', rows: report.byStatus },
        { title: 'Por laboratorio', rows: report.byLaboratory },
      ],
    });

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <ExportPdfButton onClick={exportPdf} />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Órdenes totales" value={report.total} />
        <StatCard label="En proceso" value={report.byStatus.find((s) => s.label === 'IN_PROGRESS')?.count ?? 0} />
        <StatCard label="Listas" value={report.byStatus.find((s) => s.label === 'READY')?.count ?? 0} />
        <StatCard label="Canceladas" value={report.byStatus.find((s) => s.label === 'CANCELLED')?.count ?? 0} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <CountTable title="Por estado" rows={report.byStatus} />
        <CountTable title="Por laboratorio" rows={report.byLaboratory} />
      </div>
    </div>
  );
}

export default function ReportsPage() {
  const [period, setPeriod] = useState<string>('today');
  const [input, setInput] = useState(todayRange());
  const [customStart, setCustomStart] = useState<Date>(new Date());
  const [customEnd, setCustomEnd] = useState<Date>(new Date());
  const [rangeError, setRangeError] = useState('');
  const [tab, setTab] = useState('appointments');

  const applyPeriod = (key: string) => {
    if (key === 'custom') {
      setPeriod('custom');
      setRangeError('');
      return;
    }
    const range =
      key === 'today'
        ? todayRange()
        : key === '7d'
          ? dateRange(7)
          : key === '30d'
            ? dateRange(30)
            : (() => {
                const s = new Date(); s.setDate(1); s.setHours(0, 0, 0, 0);
                const e = new Date(); e.setHours(23, 59, 59, 999);
                return { startDate: s.toISOString(), endDate: e.toISOString() };
              })();
    setPeriod(key);
    setInput(range);
    setRangeError('');
  };

  const applyCustom = () => {
    const s = new Date(`${toLocalDateInputValue(customStart)}T00:00:00`).toISOString();
    const e = new Date(`${toLocalDateInputValue(customEnd)}T23:59:59.999`).toISOString();
    if (s > e) {
      setRangeError('La fecha inicial debe ser anterior o igual a la final.');
      return;
    }
    setRangeError('');
    setInput({ startDate: s, endDate: e });
  };

  return (
    <div className="min-h-svh bg-background">
      <div className="max-w-6xl mx-auto p-4 md:p-6">
        <PageHeader
          title="Reportes"
          description="Análisis y exportación de datos operativos"
          action={<BarChart3 className="size-5 text-muted-foreground" />}
        />

        <div className="mb-4 flex flex-col gap-3">
          <div className="-mx-1 overflow-x-auto px-1 pb-1">
            <Tabs value={period} onValueChange={applyPeriod}>
              <TabsList className="min-w-max">
                {PERIODS.map((p) => (
                  <TabsTrigger key={p.key} value={p.key}>{p.label}</TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
          {period === 'custom' && (
            <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-end">
              <DatePicker ariaLabel="Fecha inicial" className="w-full sm:w-40" value={customStart} onChange={setCustomStart} />
              <DatePicker ariaLabel="Fecha final" className="w-full sm:w-40" value={customEnd} onChange={setCustomEnd} />
              <Button variant="secondary" size="sm" onClick={applyCustom}>Aplicar</Button>
              {rangeError && <p role="alert" className="text-sm text-destructive">{rangeError}</p>}
            </div>
          )}
        </div>

        <div className="mb-6">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="appointments">Citas</TabsTrigger>
              <TabsTrigger value="patients">Pacientes</TabsTrigger>
              <TabsTrigger value="inventory">Inventario</TabsTrigger>
              <TabsTrigger value="laboratory">Laboratorio</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {tab === 'appointments' && <AppointmentsTab input={input} />}
        {tab === 'patients' && <PatientsTab input={input} />}
        {tab === 'inventory' && <InventoryTab input={input} />}
        {tab === 'laboratory' && <LaboratoryTab input={input} />}
      </div>
    </div>
  );
}
