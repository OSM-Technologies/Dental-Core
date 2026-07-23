import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTreatmentPlans } from '@/hooks/useTreatmentPlans';
import type { TreatmentPlan } from '@/hooks/useTreatmentPlans';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Plus, ClipboardList } from 'lucide-react';

const STATUS: Record<string, string> = { PROPOSED: 'bg-gray-100 text-gray-600', APPROVED: 'bg-blue-100 text-blue-700', IN_PROGRESS: 'bg-amber-100 text-amber-700', COMPLETED: 'bg-[#E6F5F3] text-[#4DB6AC]', CANCELLED: 'bg-red-100 text-red-600' };

export default function TreatmentPlanListPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const [filter, setFilter] = useState<string>('');
  const { plans, loading, error } = useTreatmentPlans(patientId || '', filter ? { status: filter } : undefined);

  if (loading) return <div className="p-6 animate-pulse space-y-3"><div className="h-6 bg-gray-200 rounded w-1/4" /><div className="h-20 bg-gray-100 rounded" /><div className="h-20 bg-gray-100 rounded" /></div>;
  if (error) return <div className="p-6"><Card><CardContent className="py-8 text-center"><ClipboardList className="mx-auto h-12 w-12 text-gray-300 mb-3" /><p className="text-gray-500 mb-3">{error}</p><Link to="/patients"><Button>Back to Patients</Button></Link></CardContent></Card></div>;

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/patients"><Button variant="outline" className="h-8 w-8 p-0"><ArrowLeft size={16} /></Button></Link>
          <h1 className="text-xl font-bold font-heading">Treatment Plans</h1>
        </div>
        <Link to={`/patients/${patientId}/treatment-plans/new`}><Button><Plus size={16} className="mr-1" />New Plan</Button></Link>
      </div>

      <div className="flex gap-2 flex-wrap">
        {['', 'PROPOSED', 'APPROVED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].map(s => (
          <button key={s} onClick={() => setFilter(s)} className={`text-xs px-3 py-1 rounded-full font-semibold transition-colors ${filter === s ? 'bg-[#4FC3F7] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>{s || 'All'}</button>
        ))}
      </div>

      {plans.length === 0 ? (
        <Card><CardContent className="py-8 text-center"><ClipboardList className="mx-auto h-12 w-12 text-gray-300 mb-3" /><p className="text-gray-500">No treatment plans found.</p></CardContent></Card>
      ) : (
        <div className="space-y-3">
          {plans.map((p: TreatmentPlan) => (
            <Link key={p.id} to={`/patients/${patientId}/treatment-plans/${p.id}`}>
              <Card className="hover:shadow-sm transition-shadow cursor-pointer">
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm">{p.title}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${STATUS[p.status]}`}>{p.status}</span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <span>{p.items?.length || 0} treatments</span>
                    <span>Total: ${p.finalTotal?.toFixed(2)} MXN</span>
                    <span>{p.totalCompletedSessions}/{p.totalPlannedSessions} sessions</span>
                    <span>{p.progressPercentage}%</span>
                  </div>
                  {p.cancellationReason && <p className="text-xs text-red-500">Cancelled: {p.cancellationReason}</p>}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
