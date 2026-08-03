import { useMemo, useState } from 'react';
import {
  Eye,
  Filter,
  FileSearch,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { useQueryParams } from '@/hooks/useQueryParams';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/shared/DatePicker';
import { NativeSelect } from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAuditLogById, useAuditLogs, type AuditLog } from '@/hooks/useAuditLogs';
import {
  abbreviateUuid,
  AUDIT_ACTION_OPTIONS,
  actorLabel,
  asRecord,
  auditActionLabel,
  auditResourceLabel,
  extractChanges,
  formatAuditDateTime,
  metadataDisplayValue,
  summarizeAuditLog,
} from '@/lib/auditLogLabels';
import { hasPermission } from '@/lib/auth';

const PAGE_SIZE = 20;

function dateStart(value?: string): string | undefined {
  return value ? `${value}T00:00:00.000Z` : undefined;
}

function dateEnd(value?: string): string | undefined {
  return value ? `${value}T23:59:59.999Z` : undefined;
}

function resourceSubtitle(log: AuditLog): string {
  const label = auditResourceLabel(log.resourceType);
  const short = abbreviateUuid(log.resourceId);
  return short ? `${label} · ${short}` : label;
}

interface FilterControlsProps {
  search: string;
  action: string;
  resourceType: string;
  resourceId: string;
  userId: string;
  fromDate: string;
  toDate: string;
  onChange: (key: string, value?: string) => void;
  onClear: () => void;
  dateRangeError?: string;
  compact?: boolean;
}

function FilterControls({
  search,
  action,
  resourceType,
  resourceId,
  userId,
  fromDate,
  toDate,
  onChange,
  onClear,
  dateRangeError,
  compact = false,
}: FilterControlsProps) {
  return (
    <>
      <div
        className={
          compact
            ? 'flex flex-col gap-3'
            : 'grid gap-3 lg:grid-cols-[minmax(220px,1.3fr)_minmax(180px,1fr)_repeat(4,minmax(140px,1fr))_auto]'
        }
      >
      <div className="relative">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Buscar registros de auditoría"
          className="pl-9"
          placeholder="Buscar actor, acción o recurso"
          value={search}
          onChange={(event) => onChange('search', event.target.value)}
        />
      </div>
      <NativeSelect
        aria-label="Acción"
        value={action}
        onChange={(event) => onChange('action', event.target.value || undefined)}
      >
        <option value="">Todas las acciones</option>
        {AUDIT_ACTION_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </NativeSelect>
      <Input
        aria-label="Entidad"
        placeholder="Entidad"
        value={resourceType}
        onChange={(event) => onChange('resourceType', event.target.value)}
      />
      <Input
        aria-label="Recurso"
        placeholder="ID recurso"
        value={resourceId}
        onChange={(event) => onChange('resourceId', event.target.value)}
      />
      <Input
        aria-label="Usuario"
        placeholder="ID usuario"
        value={userId}
        onChange={(event) => onChange('userId', event.target.value)}
      />
      <div className="grid grid-cols-2 gap-2">
        <DatePicker
          ariaLabel="Desde"
          value={fromDate ? new Date(`${fromDate}T00:00:00`) : null}
          onChange={(date) =>
            onChange('fromDate', `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`)
          }
          placeholder="Seleccionar fecha"
        />
        <DatePicker
          ariaLabel="Hasta"
          value={toDate ? new Date(`${toDate}T00:00:00`) : null}
          onChange={(date) =>
            onChange('toDate', `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`)
          }
          placeholder="Seleccionar fecha"
        />
      </div>
        <Button type="button" variant="outline" onClick={onClear}>
          <RotateCcw className="size-4" />
          Limpiar
        </Button>
      </div>
      {dateRangeError && <p role="alert" className="mt-2 text-sm text-destructive">{dateRangeError}</p>}
    </>
  );
}

function TableRowSkeleton() {
  return (
    <TableRow>
      <TableCell><Skeleton className="h-4 w-36" /></TableCell>
      <TableCell>
        <Skeleton className="mb-1 h-4 w-28" />
        <Skeleton className="h-3 w-36" />
      </TableCell>
      <TableCell><Skeleton className="h-5 w-32 rounded-full" /></TableCell>
      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
      <TableCell><Skeleton className="h-4 w-40" /></TableCell>
      <TableCell className="text-right"><Skeleton className="ml-auto h-8 w-20" /></TableCell>
    </TableRow>
  );
}

function AuditLogTable({
  logs,
  onOpen,
}: {
  logs: AuditLog[];
  onOpen: (id: string) => void;
}) {
  return (
    <div className="hidden md:block">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Fecha</TableHead>
            <TableHead>Usuario</TableHead>
            <TableHead>Acción</TableHead>
            <TableHead>Entidad</TableHead>
            <TableHead>Resumen</TableHead>
            <TableHead className="w-24 text-right">Detalle</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {logs.map((log) => (
            <TableRow key={log.id}>
              <TableCell>{formatAuditDateTime(log.createdAt)}</TableCell>
              <TableCell>
                <div className="max-w-48 whitespace-normal">
                  <p className="font-medium">{actorLabel(log)}</p>
                  <p className="text-xs text-muted-foreground">{log.user?.email}</p>
                </div>
              </TableCell>
              <TableCell>
                <Badge variant="outline">{auditActionLabel(log.action)}</Badge>
              </TableCell>
              <TableCell>
                <p className="max-w-60 whitespace-normal break-words text-sm">
                  {resourceSubtitle(log)}
                </p>
              </TableCell>
              <TableCell className="max-w-xs whitespace-normal text-muted-foreground">
                {summarizeAuditLog(log)}
              </TableCell>
              <TableCell className="text-right">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onOpen(log.id)}
                >
                  <Eye className="size-4" />
                  Detalle
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function AuditLogCards({
  logs,
  onOpen,
}: {
  logs: AuditLog[];
  onOpen: (id: string) => void;
}) {
  return (
    <div className="space-y-3 md:hidden">
      {logs.map((log) => (
        <Card key={log.id} size="sm">
          <CardContent className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">
                  {formatAuditDateTime(log.createdAt)}
                </p>
                <p className="font-medium">{actorLabel(log)}</p>
                {log.user?.email && (
                  <p className="text-xs text-muted-foreground">{log.user.email}</p>
                )}
              </div>
              <Badge variant="outline" className="shrink-0">
                {auditActionLabel(log.action)}
              </Badge>
            </div>
            <p className="break-words text-sm">{resourceSubtitle(log)}</p>
            <p className="text-sm text-muted-foreground">{summarizeAuditLog(log)}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpen(log.id)}
            >
              <Eye className="size-4" />
              Detalle
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function ChangesSection({ log }: { log: AuditLog }) {
  const changes = extractChanges(log.metadata);
  if (!changes) return null;
  const fields = Object.keys({ ...changes.before, ...changes.after });
  if (fields.length === 0) return null;

  return (
    <section className="space-y-2">
      <h3 className="font-heading text-sm font-semibold">Antes / Después</h3>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Campo</TableHead>
            <TableHead>Antes</TableHead>
            <TableHead>Después</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {fields.map((field) => (
            <TableRow key={field}>
              <TableCell className="font-medium">{field}</TableCell>
              <TableCell className="max-w-64 whitespace-normal break-words">
                {metadataDisplayValue(changes.before[field])}
              </TableCell>
              <TableCell className="max-w-64 whitespace-normal break-words">
                {metadataDisplayValue(changes.after[field])}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
}

function MetadataSection({ log }: { log: AuditLog }) {
  const metadata = asRecord(log.metadata);
  const entries = metadata
    ? Object.entries(metadata).filter(([key]) => key !== 'changes')
    : [];

  return (
    <section className="space-y-3">
      <h3 className="font-heading text-sm font-semibold">Metadata</h3>
      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sin metadata adicional.</p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {entries.map(([key, value]) => (
            <div key={key} className="rounded-lg border border-border p-3">
              <p className="text-xs uppercase text-muted-foreground">{key}</p>
              <pre className="mt-1 whitespace-pre-wrap break-words font-sans text-sm">
                {metadataDisplayValue(value)}
              </pre>
            </div>
          ))}
        </div>
      )}
      <details className="rounded-lg border border-border p-3">
        <summary className="cursor-pointer text-sm font-medium">
          Ver metadata completa
        </summary>
        <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-md bg-muted p-3 text-xs">
          {JSON.stringify(log.metadata, null, 2)}
        </pre>
      </details>
    </section>
  );
}

function AuditLogDetail({
  log,
  loading,
  error,
}: {
  log: AuditLog | null;
  loading: boolean;
  error: string | null;
}) {
  if (loading) return <Skeleton className="h-80 rounded-lg" />;
  if (error) {
    return (
      <Alert variant="destructive">
        <ShieldAlert className="size-4" />
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }
  if (!log) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        Registro no encontrado.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className="text-xs text-muted-foreground">Actor</p>
          <p className="font-medium">{actorLabel(log)}</p>
          <p className="text-sm text-muted-foreground">{log.user?.email}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Fecha</p>
          <p>{formatAuditDateTime(log.createdAt)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Acción</p>
          <Badge variant="outline">{auditActionLabel(log.action)}</Badge>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Entidad</p>
          <p>{resourceSubtitle(log)}</p>
        </div>
      </div>
      <ChangesSection log={log} />
      <MetadataSection log={log} />
    </div>
  );
}

export default function AuditLogsPage() {
  const { get, set, clear } = useQueryParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);
  const [dateRangeError, setDateRangeError] = useState('');
  const page = Number(get('page') || '0');
  const search = get('search') || '';
  const action = get('action') || '';
  const resourceType = get('resourceType') || '';
  const resourceId = get('resourceId') || '';
  const userId = get('userId') || '';
  const fromDate = get('fromDate') || '';
  const toDate = get('toDate') || '';
  const handleFilterChange = (key: string, value?: string) => {
    const nextFromDate = key === 'fromDate' ? value || '' : fromDate;
    const nextToDate = key === 'toDate' ? value || '' : toDate;
    if (nextFromDate && nextToDate && nextFromDate > nextToDate) {
      setDateRangeError('La fecha inicial debe ser anterior o igual a la fecha final.');
      return;
    }
    setDateRangeError('');
    set(key, value);
  };
  const clearFilters = () => {
    setDateRangeError('');
    clear();
  };
  const filter = useMemo(
    () => ({
      search: search || undefined,
      action: action || undefined,
      resourceType: resourceType || undefined,
      resourceId: resourceId || undefined,
      userId: userId || undefined,
      fromDate: dateStart(fromDate),
      toDate: dateEnd(toDate),
    }),
    [action, fromDate, resourceId, resourceType, search, toDate, userId],
  );
  const { logs, total, loading, error } = useAuditLogs(
    filter,
    page * PAGE_SIZE,
    PAGE_SIZE,
  );
  const detail = useAuditLogById(selectedLogId);
  const hasAuditAccess = hasPermission('audit_log.read');
  const activeFilterCount = [
    search,
    action,
    resourceType,
    resourceId,
    userId,
    fromDate,
    toDate,
  ].filter(Boolean).length;
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const from = total === 0 ? 0 : page * PAGE_SIZE + 1;
  const to = Math.min((page + 1) * PAGE_SIZE, total);

  if (!hasAuditAccess) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <ShieldAlert className="size-10 text-muted-foreground" />
            <p className="text-muted-foreground">
              Sin permisos para ver auditoría.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-4 p-4 md:p-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="flex items-center gap-2 font-heading text-2xl font-bold">
            <ShieldCheck className="size-6" />
            Auditoría
          </h1>
          <p className="text-sm text-muted-foreground">
            Eventos de seguridad, accesos y cambios operativos.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeFilterCount > 0 && (
            <Badge variant="secondary" className="hidden min-[1400px]:inline-flex">
              {activeFilterCount} filtro{activeFilterCount !== 1 ? 's' : ''} activo{activeFilterCount !== 1 ? 's' : ''}
            </Badge>
          )}
          <Button
            type="button"
            variant="outline"
            className="min-[1400px]:hidden"
            onClick={() => setFiltersOpen(true)}
          >
            <SlidersHorizontal className="size-4" />
            Filtros
            {activeFilterCount > 0 && (
              <Badge variant="secondary" className="ml-1">{activeFilterCount}</Badge>
            )}
          </Button>
        </div>
      </div>

      <Card className="hidden min-[1400px]:block">
        <CardContent>
          <FilterControls
            search={search}
            action={action}
            resourceType={resourceType}
            resourceId={resourceId}
            userId={userId}
            fromDate={fromDate}
            toDate={toDate}
            onChange={handleFilterChange}
            onClear={clearFilters}
            dateRangeError={dateRangeError}
          />
        </CardContent>
      </Card>

      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent side="right" className="w-full p-0 sm:max-w-md">
          <SheetHeader className="border-b border-border">
            <SheetTitle className="flex items-center gap-2">
              <Filter className="size-4" />
              Filtros
            </SheetTitle>
            <SheetDescription>Refina el visor de auditoría.</SheetDescription>
          </SheetHeader>
          <div className="p-4">
            <FilterControls
              search={search}
              action={action}
              resourceType={resourceType}
              resourceId={resourceId}
              userId={userId}
              fromDate={fromDate}
              toDate={toDate}
              onChange={handleFilterChange}
              onClear={clearFilters}
              dateRangeError={dateRangeError}
              compact
            />
          </div>
        </SheetContent>
      </Sheet>

      <Card>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {loading
                ? 'Cargando registros…'
                : `${total} registro${total !== 1 ? 's' : ''} encontrado${total !== 1 ? 's' : ''}`}
            </p>
          </div>

          {loading && (
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Usuario</TableHead>
                    <TableHead>Acción</TableHead>
                    <TableHead>Entidad</TableHead>
                    <TableHead>Resumen</TableHead>
                    <TableHead className="w-24" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Array.from({ length: 5 }).map((_, index) => (
                    <TableRowSkeleton key={index} />
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {error && (
            <Alert variant="destructive">
              <ShieldAlert className="size-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {!error && logs.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <FileSearch className="size-10 text-muted-foreground" />
              <p className="text-muted-foreground">
                {activeFilterCount > 0
                  ? 'Sin resultados con los filtros actuales.'
                  : 'No hay registros de auditoría.'}
              </p>
              {activeFilterCount > 0 && (
                <Button variant="outline" size="sm" onClick={clear}>
                  <RotateCcw className="size-4" />
                  Limpiar filtros
                </Button>
              )}
            </div>
          )}

          {!error && logs.length > 0 && (
            <>
              <AuditLogTable logs={logs} onOpen={setSelectedLogId} />
              <AuditLogCards logs={logs} onOpen={setSelectedLogId} />
            </>
          )}
        </CardContent>
      </Card>

      {total > PAGE_SIZE && (
        <div className="flex items-center justify-center gap-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page === 0}
            onClick={() => set('page', String(page - 1))}
          >
            Anterior
          </Button>
          <p className="text-sm text-muted-foreground">
            {from}–{to} de {total}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page >= totalPages - 1}
            onClick={() => set('page', String(page + 1))}
          >
            Siguiente
          </Button>
        </div>
      )}

      <Dialog
        open={Boolean(selectedLogId)}
        onOpenChange={(open) => {
          if (!open) setSelectedLogId(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Detalle de auditoría</DialogTitle>
            <DialogDescription>
              Registro sanitizado para revisión operativa.
            </DialogDescription>
          </DialogHeader>
          <AuditLogDetail
            log={detail.log}
            loading={detail.loading}
            error={detail.error}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
