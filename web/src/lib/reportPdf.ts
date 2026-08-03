import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const TEAL: [number, number, number] = [77, 182, 172];
const INK: [number, number, number] = [17, 24, 39];
const MUTED: [number, number, number] = [107, 114, 128];
const BORDER: [number, number, number] = [229, 231, 235];

const PAGE_W = 210;
const MARGIN = 14;
const CONTENT_W = PAGE_W - MARGIN * 2;

export interface PdfCountRow {
  label: string;
  count: number;
}

export interface PdfChart {
  type: 'bar' | 'line';
  title: string;
  data: PdfCountRow[];
}

export interface PdfTable {
  title: string;
  rows: PdfCountRow[];
}

export interface PdfStat {
  label: string;
  value: string | number;
}

export interface ExportReportPdfInput {
  filename: string;
  title: string;
  periodLabel: string;
  stats: PdfStat[];
  charts?: PdfChart[];
  tables?: PdfTable[];
}

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function drawBarChart(doc: jsPDF, y: number, title: string, data: PdfCountRow[]): number {
  const startY = y + 4;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...INK);
  doc.text(title, MARGIN, startY);

  const chartY = startY + 6;
  const chartH = 42;
  const max = Math.max(...data.map((d) => d.count), 1);
  const n = data.length;
  const slot = CONTENT_W / n;
  const barW = Math.min(11, slot * 0.55);

  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.2);
  doc.line(MARGIN, chartY + chartH, MARGIN + CONTENT_W, chartY + chartH);

  data.forEach((d, i) => {
    const cx = MARGIN + slot * i + slot / 2;
    const h = (d.count / max) * chartH;
    doc.setFillColor(...TEAL);
    doc.roundedRect(cx - barW / 2, chartY + chartH - h, barW, h, 1, 1, 'F');

    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...MUTED);
    doc.text(String(d.count), cx, chartY + chartH - h - 1.5, { align: 'center' });

    doc.setFontSize(6);
    doc.text(truncate(d.label, 14), cx, chartY + chartH + 3.5, { align: 'center' });
  });

  return chartY + chartH + 7;
}

function drawLineChart(doc: jsPDF, y: number, title: string, data: PdfCountRow[]): number {
  const startY = y + 4;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...INK);
  doc.text(title, MARGIN, startY);

  const chartY = startY + 6;
  const chartH = 42;
  const max = Math.max(...data.map((d) => d.count), 1);
  const n = data.length;

  const gridLines = 4;
  for (let g = 1; g <= gridLines; g += 1) {
    const gy = chartY + (g / gridLines) * chartH;
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.15);
    doc.setLineDashPattern([1, 1.5], 0);
    doc.line(MARGIN, gy, MARGIN + CONTENT_W, gy);
    doc.setLineDashPattern([], 0);
  }

  const points = data.map((d, i) => ({
    x: MARGIN + (n === 1 ? CONTENT_W / 2 : (i / (n - 1)) * CONTENT_W),
    y: chartY + chartH - (d.count / max) * chartH,
    d,
  }));

  doc.setDrawColor(...TEAL);
  doc.setLineWidth(1.2);
  points.forEach((p, i) => {
    if (i === 0) doc.moveTo(p.x, p.y);
    else doc.lineTo(p.x, p.y);
  });
  doc.stroke();

  const labelEvery = Math.ceil(n / 8);
  points.forEach((p, i) => {
    doc.setFillColor(...TEAL);
    doc.circle(p.x, p.y, 1.1, 'F');
    if (i % labelEvery === 0) {
      doc.setFontSize(6);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...MUTED);
      doc.text(truncate(p.d.label, 10), p.x, chartY + chartH + 4, { align: 'center' });
    }
  });

  return chartY + chartH + 7;
}

function drawChart(doc: jsPDF, y: number, chart: PdfChart): number {
  if (chart.data.length === 0) return y;
  return chart.type === 'bar'
    ? drawBarChart(doc, y, chart.title, chart.data)
    : drawLineChart(doc, y, chart.title, chart.data);
}

function lastFinalY(doc: jsPDF, fallback: number): number {
  const table = (doc as unknown as { lastAutoTable?: { finalY?: number } })
    .lastAutoTable;
  return table?.finalY ?? fallback;
}

function drawStats(doc: jsPDF, y: number, stats: PdfStat[]): number {
  if (stats.length === 0) return y;
  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN, right: MARGIN },
    theme: 'plain',
    styles: { fontSize: 9, cellPadding: 1.6, textColor: INK },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 50, textColor: MUTED },
    },
    body: stats.map((s) => [s.label, String(s.value)]),
  });
  return lastFinalY(doc, y) + 4;
}

function drawTables(doc: jsPDF, startY: number, tables: PdfTable[]): number {
  let y = startY;
  for (const table of tables) {
    if (table.rows.length === 0) continue;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...INK);
    doc.text(table.title, MARGIN, y);
    y += 2.5;

    autoTable(doc, {
      startY: y,
      margin: { left: MARGIN, right: MARGIN },
      head: [['Categoría', 'Cantidad']],
      body: table.rows.map((r) => [r.label, String(r.count)]),
      theme: 'grid',
      headStyles: { fillColor: TEAL, textColor: [255, 255, 255], fontSize: 9 },
      styles: { fontSize: 9, cellPadding: 2, textColor: INK },
      columnStyles: { 1: { halign: 'right' } },
    });
    y = lastFinalY(doc, y) + 8;
  }
  return y;
}

function addPageNumbers(doc: jsPDF): void {
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...MUTED);
    doc.text(
      `Página ${i} de ${pageCount}`,
      PAGE_W - MARGIN,
      292,
      { align: 'right' },
    );
  }
}

export function downloadPdf(input: ExportReportPdfInput): void {
  const doc = new jsPDF();

  // Pintar fondo blanco explícito (jsPDF no lo hace por defecto y algunos
  // visores renderizan la página transparente como negro).
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, PAGE_W, 297, 'F');

  // Header
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...TEAL);
  doc.text('DENTALCORE', MARGIN, 16);
  doc.setTextColor(...INK);
  doc.setFontSize(16);
  doc.text(input.title, MARGIN, 25);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  doc.text(input.periodLabel, MARGIN, 31);
  doc.text(
    `Generado el ${new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' })}`,
    MARGIN,
    35.5,
  );

  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, 39, MARGIN + CONTENT_W, 39);

  let y = 44;
  y = drawStats(doc, y, input.stats) + 2;
  for (const chart of input.charts ?? []) {
    y = drawChart(doc, y, chart);
    y += 4;
  }
  y += 2;
  drawTables(doc, y, input.tables ?? []);

  addPageNumbers(doc);
  doc.save(input.filename);
}
