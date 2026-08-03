import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTreatmentPlans } from '@/hooks/useTreatmentPlans';
import type { TreatmentPlan } from '@/hooks/useTreatmentPlans';
import { Card, CardContent } from '@/components/ui/card';
import { buttonVariants } from '@/components/ui/button';
import { ArrowLeft, Plus } from 'lucide-react';
import { CardListSkeleton } from '@/components/shared/CardListSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorAlert } from '@/components/shared/ErrorAlert';
import { hasPermission } from '@/lib/auth';
import { enumLabel, TREATMENT_PLAN_STATUS_LABELS } from '@/lib/labels';

const STATUS: Record<string, string> = { PROPOSED: 'bg-gray-100 text-gray-600', APPROVED: 'bg-blue-100 text-blue-700', IN_PROGRESS: 'bg-amber-100 text-amber-700', COMPLETED: 'bg-muted text-secondary', CANCELLED: 'bg-red-100 text-red-600' };

export default function TreatmentPlanListPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const [filter, setFilter] = useState<string>('');
  const { plans, loading, error } = useTreatmentPlans(patientId || '', filter ? { status: filter } : undefined);
  const canCreate = hasPermission('treatment_plan.create');
  const canReadFinancials = hasPermission('treatment_plan.financial.read');

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/patients"
            className={buttonVariants({ variant: 'outline', className: 'h-8 w-8 p-0' })}
            aria-label="Volver a pacientes"
          >
            <ArrowLeft size={16} />
          </Link>
          <h1 className="text-xl font-bold font-heading">Planes de tratamiento</h1>
        </div>
        {canCreate && (
          <Link to={`/patients/${patientId}/treatment-plans/new`} className={buttonVariants()}>
            <Plus data-icon="inline-start" />Nuevo plan
          </Link>
        )}
      </div>

      <div className="flex gap-2 flex-wrap">
        {['', 'PROPOSED', 'APPROVED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].map(s => (
          <button type="button" key={s} onClick={() => setFilter(s)} className={`text-xs px-3 py-1 rounded-full font-semibold transition-colors ${filter === s ? 'bg-primary text-primary-foreground' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>{s ? enumLabel(TREATMENT_PLAN_STATUS_LABELS, s) : 'Todos'}</button>
        ))}
      </div>

      {error && !loading && <ErrorAlert error={error} />}

      {loading && plans.length === 0 ? (
        <CardListSkeleton count={3} />
      ) : !loading && plans.length === 0 ? (
        <EmptyState message="No se encontraron planes de tratamiento." />
      ) : (
        <div className="space-y-3">
          {plans.map((p: TreatmentPlan) => (
            <Link key={p.id} to={`/patients/${patientId}/treatment-plans/${p.id}`}>
              <Card className="hover:shadow-sm transition-shadow cursor-pointer">
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm">{p.title}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${STATUS[p.status]}`}>{enumLabel(TREATMENT_PLAN_STATUS_LABELS, p.status)}</span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <span>{p.items?.length || 0} tratamientos</span>
                    {canReadFinancials && (
                      <span>Total: ${p.finalTotal?.toFixed(2)} MXN</span>
                    )}
                    <span>{p.totalCompletedSessions}/{p.totalPlannedSessions} sesiones</span>
                    <span>{p.progressPercentage}%</span>
                  </div>
                  {p.cancellationReason && <p className="text-xs text-red-500">Cancelado: {p.cancellationReason}</p>}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
