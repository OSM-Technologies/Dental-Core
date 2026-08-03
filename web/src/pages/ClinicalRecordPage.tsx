import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useClinicalRecord } from '@/hooks/useClinicalRecord';
import type { MedicalHistoryItem, AllergyItem, MedicationItem } from '@/hooks/useClinicalRecord';
import Odontogram, { CONDITION_LABELS } from '@/components/clinical-records/Odontogram';
import type { ToothData } from '@/components/clinical-records/Odontogram';
import { Card, CardContent } from '@/components/ui/card';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormField, FormMessage } from '@/components/ui/form-field';
import { NativeSelect } from '@/components/ui/select';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DatePicker } from '@/components/shared/DatePicker';
import { ErrorAlert } from '@/components/shared/ErrorAlert';
import { hasPermission } from '@/lib/auth';
import { CLINICAL_NOTE_STATUS_LABELS, CLINICAL_NOTE_TYPE_LABELS, CLINICAL_RECORD_STATUS_LABELS, GENDER_LABELS, enumLabel } from '@/lib/labels';
import { AlertTriangle, Phone, Mail, Calendar, Clock, ArrowLeft, FileText, Plus, ChevronDown, ChevronRight } from 'lucide-react';

type ArchiveTarget = {
  type: 'history' | 'allergy' | 'medication' | 'diagnosis' | 'note';
  id: string;
  label: string;
};

// ── Helpers ──

function severityColor(s: string) { return s === 'SEVERE' ? 'text-red-600' : s === 'MODERATE' ? 'text-amber-600' : 'text-gray-500'; }
function SectionHeader({ title, count, open, onToggle, onAdd, canAdd }: { title: string; count: number; open: boolean; onToggle: () => void; onAdd: () => void; canAdd: boolean }) {
  return (
    <div className="flex items-center gap-2 p-3">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex min-w-0 flex-1 items-center gap-2 rounded text-left outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        <span className="font-semibold text-sm">{title}</span>
        <span className="text-xs text-muted-foreground/60">({count})</span>
      </button>
      {canAdd && <Button variant="secondary" type="button" className="text-xs h-7 px-2" onClick={(e) => { e.stopPropagation(); onAdd(); }}><Plus data-icon="inline-start" />Agregar</Button>}
    </div>
  );
}

// ── Inline Forms ──

function useInlineMutation(onSave: (data: any) => Promise<unknown>) {
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const submit = async (
    event: React.FormEvent,
    payload: Record<string, unknown> | null,
  ) => {
    event.preventDefault();
    if (!payload || saving) return;
    setSaving(true);
    setSaveError('');
    try {
      await onSave(payload);
    } catch {
      setSaveError('No se pudo guardar la información clínica.');
    } finally {
      setSaving(false);
    }
  };

  return { saving, saveError, submit };
}

function HistoryForm({ recordId, onSave, onCancel }: { recordId: string; onSave: (d: any) => Promise<unknown>; onCancel: () => void }) {
  const [c, setC] = useState(''); const [d, setD] = useState(''); const [dt, setDt] = useState('');
  const { saving, saveError, submit } = useInlineMutation(onSave);
  return (
    <form onSubmit={(e) => submit(e, c.trim() ? { clinicalRecordId: recordId, condition: c, description: d || undefined, diagnosedAt: dt || undefined } : null)} className="space-y-2 p-3 border rounded mb-2" aria-busy={saving}>
      <fieldset disabled={saving} className="contents">
        <FormField><Label htmlFor="clinical-history-condition" className="text-xs">Condición *</Label><Input id="clinical-history-condition" value={c} onChange={(e) => setC(e.target.value)} placeholder="Ej. hipertensión" /></FormField>
        <FormField><Label htmlFor="clinical-history-description" className="text-xs">Descripción</Label><Input id="clinical-history-description" value={d} onChange={(e) => setD(e.target.value)} /></FormField>
        <FormField><Label htmlFor="clinical-history-diagnosed-at" className="text-xs">Fecha de diagnóstico</Label><DatePicker id="clinical-history-diagnosed-at" value={dt ? new Date(`${dt}T00:00:00`) : null} onChange={(date) => setDt(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`)} disableFuture placeholder="Seleccionar fecha" /></FormField>
        <div className="flex gap-2"><Button type="submit" className="text-xs h-7">{saving ? 'Guardando...' : 'Guardar'}</Button><Button type="button" variant="outline" className="text-xs h-7" onClick={onCancel}>Cancelar</Button></div>
      </fieldset>
      {saveError && <FormMessage role="alert">{saveError}</FormMessage>}
    </form>
  );
}

function AllergyForm({ recordId, onSave, onCancel }: { recordId: string; onSave: (d: any) => Promise<unknown>; onCancel: () => void }) {
  const [a, setA] = useState(''); const [r, setR] = useState(''); const [s, setS] = useState('UNKNOWN'); const [n, setN] = useState('');
  const { saving, saveError, submit } = useInlineMutation(onSave);
  return (
    <form onSubmit={(e) => submit(e, a.trim() ? { clinicalRecordId: recordId, allergen: a, reaction: r || undefined, severity: s, notes: n || undefined } : null)} className="space-y-2 p-3 border rounded mb-2" aria-busy={saving}>
      <fieldset disabled={saving} className="contents">
        <FormField><Label htmlFor="clinical-allergy-allergen" className="text-xs">Alérgeno *</Label><Input id="clinical-allergy-allergen" value={a} onChange={(e) => setA(e.target.value)} placeholder="Ej. penicilina" /></FormField>
        <FormField><Label htmlFor="clinical-allergy-reaction" className="text-xs">Reacción</Label><Input id="clinical-allergy-reaction" value={r} onChange={(e) => setR(e.target.value)} placeholder="Ej. urticaria" /></FormField>
        <FormField>
          <Label htmlFor="clinical-allergy-severity" className="text-xs">Gravedad</Label>
          <NativeSelect id="clinical-allergy-severity" value={s} onChange={(e) => setS(e.target.value)}>
            <option value="UNKNOWN">Desconocida</option><option value="MILD">Leve</option><option value="MODERATE">Moderada</option><option value="SEVERE">Grave</option>
          </NativeSelect>
        </FormField>
        <FormField><Label htmlFor="clinical-allergy-notes" className="text-xs">Notas</Label><Input id="clinical-allergy-notes" value={n} onChange={(e) => setN(e.target.value)} /></FormField>
        <div className="flex gap-2"><Button type="submit" className="text-xs h-7">{saving ? 'Guardando...' : 'Guardar'}</Button><Button type="button" variant="outline" className="text-xs h-7" onClick={onCancel}>Cancelar</Button></div>
      </fieldset>
      {saveError && <FormMessage role="alert">{saveError}</FormMessage>}
    </form>
  );
}

function MedicationForm({ recordId, onSave, onCancel }: { recordId: string; onSave: (d: any) => Promise<unknown>; onCancel: () => void }) {
  const [nm, setNm] = useState(''); const [dos, setDos] = useState(''); const [freq, setFreq] = useState(''); const [rt, setRt] = useState(''); const [st, setSt] = useState(''); const [nt, setNt] = useState('');
  const { saving, saveError, submit } = useInlineMutation(onSave);
  return (
    <form onSubmit={(e) => submit(e, nm.trim() ? { clinicalRecordId: recordId, name: nm, dosage: dos || undefined, frequency: freq || undefined, route: rt || undefined, startedAt: st || undefined, notes: nt || undefined } : null)} className="space-y-2 p-3 border rounded mb-2" aria-busy={saving}>
      <fieldset disabled={saving} className="contents">
      <FormField><Label htmlFor="clinical-medication-name" className="text-xs">Nombre *</Label><Input id="clinical-medication-name" value={nm} onChange={(e) => setNm(e.target.value)} placeholder="Ej. amoxicilina" /></FormField>
      <div className="grid gap-2 md:grid-cols-2">
        <FormField><Label htmlFor="clinical-medication-dosage" className="text-xs">Dosis</Label><Input id="clinical-medication-dosage" value={dos} onChange={(e) => setDos(e.target.value)} placeholder="500 mg" /></FormField>
        <FormField><Label htmlFor="clinical-medication-frequency" className="text-xs">Frecuencia</Label><Input id="clinical-medication-frequency" value={freq} onChange={(e) => setFreq(e.target.value)} placeholder="Cada 8 horas" /></FormField>
      </div>
      <FormField><Label htmlFor="clinical-medication-route" className="text-xs">Vía</Label><Input id="clinical-medication-route" value={rt} onChange={(e) => setRt(e.target.value)} placeholder="Oral" /></FormField>
      <FormField><Label htmlFor="clinical-medication-started-at" className="text-xs">Fecha de inicio</Label><DatePicker id="clinical-medication-started-at" value={st ? new Date(`${st}T00:00:00`) : null} onChange={(date) => setSt(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`)} disableFuture placeholder="Seleccionar fecha" /></FormField>
      <FormField><Label htmlFor="clinical-medication-notes" className="text-xs">Notas</Label><Input id="clinical-medication-notes" value={nt} onChange={(e) => setNt(e.target.value)} /></FormField>
      <div className="flex gap-2"><Button type="submit" className="text-xs h-7">{saving ? 'Guardando...' : 'Guardar'}</Button><Button type="button" variant="outline" className="text-xs h-7" onClick={onCancel}>Cancelar</Button></div>
      </fieldset>
      {saveError && <FormMessage role="alert">{saveError}</FormMessage>}
    </form>
  );
}

// ── Note Form ──

function NoteForm({ recordId, onSave, onCancel }: { recordId: string; onSave: (d: any) => Promise<unknown>; onCancel: () => void }) {
  const [nt, setNt] = useState('GENERAL'); const [s, setS] = useState(''); const [o, setO] = useState(''); const [a, setA] = useState(''); const [p, setP] = useState(''); const [gn, setGn] = useState('');
  const { saving, saveError, submit } = useInlineMutation(onSave);
  return (
    <form onSubmit={(e) => submit(e, { clinicalRecordId: recordId, noteType: nt, subjective: s || undefined, objective: o || undefined, assessment: a || undefined, plan: p || undefined, generalNote: gn || undefined })} className="space-y-2 p-3 border rounded mb-2" aria-busy={saving}>
      <fieldset disabled={saving} className="contents">
      <FormField>
        <Label htmlFor="clinical-note-type" className="text-xs">Tipo</Label>
        <NativeSelect id="clinical-note-type" value={nt} onChange={(e) => setNt(e.target.value)}>
          <option value="GENERAL">General</option><option value="INITIAL">Inicial</option><option value="FOLLOW_UP">Seguimiento</option><option value="EVOLUTION">Evolución</option><option value="EMERGENCY">Emergencia</option>
        </NativeSelect>
      </FormField>
      <FormField><Label htmlFor="clinical-note-subjective" className="text-xs">Subjetivo</Label><Input id="clinical-note-subjective" value={s} onChange={(e) => setS(e.target.value)} placeholder="Lo que refiere el paciente..." /></FormField>
      <FormField><Label htmlFor="clinical-note-objective" className="text-xs">Objetivo</Label><Input id="clinical-note-objective" value={o} onChange={(e) => setO(e.target.value)} placeholder="Hallazgos de exploración..." /></FormField>
      <FormField><Label htmlFor="clinical-note-assessment" className="text-xs">Evaluación</Label><Input id="clinical-note-assessment" value={a} onChange={(e) => setA(e.target.value)} placeholder="Diagnóstico..." /></FormField>
      <FormField><Label htmlFor="clinical-note-plan" className="text-xs">Plan</Label><Input id="clinical-note-plan" value={p} onChange={(e) => setP(e.target.value)} placeholder="Plan de tratamiento..." /></FormField>
      <FormField><Label htmlFor="clinical-note-general" className="text-xs">Nota general</Label><Input id="clinical-note-general" value={gn} onChange={(e) => setGn(e.target.value)} /></FormField>
      <div className="flex gap-2"><Button type="submit" className="text-xs h-7">{saving ? 'Guardando...' : 'Guardar'}</Button><Button type="button" variant="outline" className="text-xs h-7" onClick={onCancel}>Cancelar</Button></div>
      </fieldset>
      {saveError && <FormMessage role="alert">{saveError}</FormMessage>}
    </form>
  );
}

// ── Diagnosis Form ──

function DiagnosisForm({ recordId, onSave, onCancel }: { recordId: string; onSave: (d: any) => Promise<unknown>; onCancel: () => void }) {
  const [title, setTitle] = useState(''); const [desc, setDesc] = useState(''); const [toothNum, setToothNum] = useState('');
  const { saving, saveError, submit } = useInlineMutation(onSave);
  return (
    <form onSubmit={(e) => submit(e, title.trim() ? { clinicalRecordId: recordId, title, description: desc || undefined, toothNumber: toothNum ? parseInt(toothNum) : undefined } : null)} className="space-y-2 p-3 border rounded mb-2" aria-busy={saving}>
      <fieldset disabled={saving} className="contents">
        <FormField><Label htmlFor="clinical-diagnosis-title" className="text-xs">Título *</Label><Input id="clinical-diagnosis-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej. caries inicial" /></FormField>
        <FormField><Label htmlFor="clinical-diagnosis-description" className="text-xs">Descripción</Label><Input id="clinical-diagnosis-description" value={desc} onChange={(e) => setDesc(e.target.value)} /></FormField>
        <FormField><Label htmlFor="clinical-diagnosis-tooth" className="text-xs">Diente (opcional)</Label><Input id="clinical-diagnosis-tooth" type="number" value={toothNum} onChange={(e) => setToothNum(e.target.value)} /></FormField>
        <div className="flex gap-2"><Button type="submit" className="text-xs h-7">{saving ? 'Guardando...' : 'Guardar'}</Button><Button type="button" variant="outline" className="text-xs h-7" onClick={onCancel}>Cancelar</Button></div>
      </fieldset>
      {saveError && <FormMessage role="alert">{saveError}</FormMessage>}
    </form>
  );
}

// ── Main Page ──

export default function ClinicalRecordPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const data = useClinicalRecord(patientId || '');
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({ history: false, allergies: false, medications: false, odontogram: true, diagnoses: false, notes: false, timeline: false });
  const [selectedTooth, setSelectedTooth] = useState<number | null>(null);
  const [toothCondition, setToothCondition] = useState('HEALTHY');
  const [toothNotes, setToothNotes] = useState('');
  const [savingTooth, setSavingTooth] = useState(false);
  const [toothError, setToothError] = useState('');
  const [creatingRecord, setCreatingRecord] = useState(false);
  const [createRecordError, setCreateRecordError] = useState('');
  const [showForm, setShowForm] = useState<string | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<ArchiveTarget | null>(null);
  const [pendingAction, setPendingAction] = useState('');
  const [actionError, setActionError] = useState('');
  const canCreateRecord = hasPermission('clinical_record.create');
  const canCreateHistory = hasPermission('medical_history.create');
  const canArchiveHistory = hasPermission('medical_history.archive');
  const canCreateAllergy = hasPermission('patient_allergy.create');
  const canArchiveAllergy = hasPermission('patient_allergy.archive');
  const canCreateMedication = hasPermission('patient_medication.create');
  const canEndMedication = hasPermission('patient_medication.end');
  const canArchiveMedication = hasPermission('patient_medication.archive');
  const canUpdateOdontogram = hasPermission('odontogram.update');
  const canCreateDiagnosis = hasPermission('diagnosis.create');
  const canArchiveDiagnosis = hasPermission('diagnosis.archive');
  const canCreateNote = hasPermission('clinical_note.create');
  const canFinalizeNote = hasPermission('clinical_note.finalize');
  const canArchiveNote = hasPermission('clinical_note.archive');
  const canReadLab = hasPermission('laboratory_order.read');

  const toggle = (s: string) => setOpenSections((p) => ({ ...p, [s]: !p[s] }));
  const confirmArchive = async () => {
    if (!archiveTarget) return;
    if (archiveTarget.type === 'history') await data.archiveHistoryItem(archiveTarget.id);
    if (archiveTarget.type === 'allergy') await data.archiveAllergyItem(archiveTarget.id);
    if (archiveTarget.type === 'medication') await data.archiveMedicationItem(archiveTarget.id);
    if (archiveTarget.type === 'diagnosis') await data.archiveDiagnosisItem(archiveTarget.id);
    if (archiveTarget.type === 'note') await data.archiveNoteItem(archiveTarget.id);
  };
  const saveTooth = async () => {
    if (!selectedTooth || savingTooth) return;
    setSavingTooth(true);
    setToothError('');
    try {
      await data.updateToothRecord(data.record?.id || '', {
        toothNumber: selectedTooth,
        condition: toothCondition,
        notes: toothNotes || undefined,
      });
      setSelectedTooth(null);
    } catch {
      setToothError('No se pudo guardar el diente.');
    } finally {
      setSavingTooth(false);
    }
  };
  const createRecord = async () => {
    if (!patientId || creatingRecord) return;
    setCreatingRecord(true);
    setCreateRecordError('');
    try {
      await data.create({ patientId });
    } catch {
      setCreateRecordError('No se pudo crear el expediente clínico.');
    } finally {
      setCreatingRecord(false);
    }
  };
  const runAction = async (
    key: string,
    action: () => Promise<unknown>,
    failureMessage: string,
  ) => {
    if (pendingAction) return;
    setPendingAction(key);
    setActionError('');
    try {
      await action();
    } catch {
      setActionError(failureMessage);
    } finally {
      setPendingAction('');
    }
  };

  if (!patientId) return <div className="p-6 text-center text-muted-foreground">No se indicó el paciente.</div>;
  if (data.error) return (
    <div className="p-6"><Card><CardContent className="py-8 text-center"><FileText className="mx-auto h-12 w-12 text-muted-foreground/30 mb-3" /><p className="text-muted-foreground mb-3">{data.error}</p><Link to="/patients" className={buttonVariants()}>Volver a pacientes</Link></CardContent></Card></div>
  );
  if (!data.loading && !data.summary) return (
    <div className="p-6"><Card><CardContent className="py-8 text-center"><FileText className="mx-auto h-12 w-12 text-muted-foreground/30 mb-3" /><p className="text-muted-foreground">Expediente clínico no disponible.</p></CardContent></Card></div>
  );

  const { summary, record, historyItems, allergyItems, medicationItems, toothData, diagnosisItems, noteItems, timelineEvents } = data;
  const recordId = record?.id || '';

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          to="/patients"
          className={buttonVariants({ variant: 'outline', className: 'h-8 w-8 p-0' })}
          aria-label="Volver a pacientes"
        >
          <ArrowLeft size={16} />
        </Link>
        {data.loading ? (
          <div className="animate-pulse space-y-1"><div className="h-6 bg-gray-200 rounded w-32" /><div className="h-3 bg-gray-200 rounded w-20" /></div>
        ) : summary ? (
          <div><h1 className="text-xl font-bold font-heading text-foreground">{summary.patientName}</h1><p className="text-xs text-muted-foreground">ID: #{patientId.slice(0, 8).toUpperCase()}</p></div>
        ) : null}
        {canReadLab && (
          <Link
            to={`/lab?patientId=${patientId}`}
            className={buttonVariants({ variant: 'secondary', className: 'ml-auto h-8 text-xs' })}
          >
            Órdenes lab
          </Link>
        )}
      </div>

      {actionError && <ErrorAlert message={actionError} />}

      {summary && !record ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <FileText className="h-12 w-12 text-muted-foreground/30" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-base font-semibold">Expediente clínico no creado</h2>
              <p className="text-sm text-muted-foreground">
                Este paciente todavía no tiene un expediente clínico.
              </p>
            </div>
            {createRecordError && (
              <FormMessage role="alert">{createRecordError}</FormMessage>
            )}
            {canCreateRecord ? (
              <Button
                type="button"
                onClick={createRecord}
                disabled={creatingRecord}
              >
                <Plus aria-hidden="true" />
                {creatingRecord ? 'Creando expediente...' : 'Crear expediente clínico'}
              </Button>
            ) : (
              <p className="text-sm text-muted-foreground">
                No tienes permiso para crear este expediente.
              </p>
            )}
          </CardContent>
        </Card>
      ) : summary ? (<>

        {/* Allergy Alert */}
      {allergyItems.filter((a: AllergyItem) => a.severity === 'SEVERE' && a.isActive).length > 0 && (
        <div className="flex items-start gap-3 p-3 rounded border border-red-200 bg-red-50 text-red-800 text-sm">
          <AlertTriangle size={20} className="shrink-0 mt-0.5" />
          <div><p className="font-semibold">Alerta de alergia grave</p><p>{allergyItems.filter((a: AllergyItem) => a.severity === 'SEVERE' && a.isActive).map((a: AllergyItem) => a.allergen).join(', ')}</p></div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Card><CardContent className="p-4 space-y-2 text-sm">
          <h2 className="font-semibold text-muted-foreground text-xs uppercase tracking-wide">Información personal</h2>
          <div className="space-y-1">
            {summary.age != null && <p>Edad: <span className="font-medium">{summary.age} años</span></p>}
            {summary.gender && <p>Género: <span className="font-medium">{enumLabel(GENDER_LABELS, summary.gender)}</span></p>}
            {record?.bloodType && <p>Tipo sanguíneo: <span className="font-medium">{record.bloodType}</span></p>}
          </div>
        </CardContent></Card>
        <Card><CardContent className="p-4 space-y-2 text-sm">
          <h2 className="font-semibold text-muted-foreground text-xs uppercase tracking-wide">Contacto</h2>
          <div className="space-y-1">
            {summary.phone && <p className="flex items-center gap-2"><Phone size={14} className="text-muted-foreground/60" />{summary.phone}</p>}
            {summary.email && <p className="flex items-center gap-2"><Mail size={14} className="text-muted-foreground/60" />{summary.email}</p>}
            {summary.emergencyContact && <p className="text-xs text-muted-foreground">Emergencia: {summary.emergencyContact}</p>}
          </div>
        </CardContent></Card>
        <Card><CardContent className="p-4 space-y-2 text-sm">
          <h2 className="font-semibold text-muted-foreground text-xs uppercase tracking-wide">Citas</h2>
          <div className="space-y-1">
            {summary.lastVisit && <p className="flex items-center gap-2"><Clock size={14} className="text-muted-foreground/60" />Última visita: {new Date(summary.lastVisit).toLocaleDateString('es-MX')}</p>}
            {summary.nextAppointment && <p className="flex items-center gap-2 text-secondary font-medium"><Calendar size={14} />Próxima: {new Date(summary.nextAppointment).toLocaleDateString('es-MX')}</p>}
          </div>
        </CardContent></Card>
        <Card><CardContent className="p-4 space-y-2 text-sm">
          <h2 className="font-semibold text-muted-foreground text-xs uppercase tracking-wide">Estado del expediente</h2>
          <span className={`font-semibold px-2 py-0.5 rounded-full text-xs ${summary.recordStatus === 'ACTIVE' ? 'bg-secondary/10 text-secondary' : 'bg-muted text-muted-foreground'}`}>{enumLabel(CLINICAL_RECORD_STATUS_LABELS, summary.recordStatus || 'NONE')}</span>
        </CardContent></Card>
      </div>

      {/* Medical History Section */}
      {recordId && (
        <Card>
          <SectionHeader title="Antecedentes médicos" count={historyItems.filter((h: MedicalHistoryItem) => h.isActive).length} open={openSections.history} onToggle={() => toggle('history')} onAdd={() => setShowForm(showForm === 'history' ? null : 'history')} canAdd={canCreateHistory} />
          {showForm === 'history' && <HistoryForm recordId={recordId} onSave={(d) => data.addHistoryItem(d).then(() => setShowForm(null))} onCancel={() => setShowForm(null)} />}
          {openSections.history && (
            <div className="px-3 pb-3 space-y-2">
              {historyItems.length === 0 && <p className="text-xs text-muted-foreground/60">No hay antecedentes médicos registrados.</p>}
              {historyItems.map((h: MedicalHistoryItem) => (
                <div key={h.id} className={`flex items-start justify-between p-2 rounded text-sm ${h.isActive ? '' : 'opacity-50'}`}>
                  <div>
                    <p className="font-medium">{h.condition}</p>
                    {h.description && <p className="text-xs text-muted-foreground">{h.description}</p>}
                    {h.diagnosedAt && <p className="text-xs text-muted-foreground/60">Diagnosticado el: {new Date(h.diagnosedAt).toLocaleDateString('es-MX')}</p>}
                  </div>
                  {canArchiveHistory && h.isActive && <Button variant="destructive" size="xs" onClick={() => setArchiveTarget({ type: 'history', id: h.id, label: h.condition })}>Archivar</Button>}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Allergies Section */}
      {recordId && (
        <Card>
          <SectionHeader title="Alergias" count={allergyItems.filter((a: AllergyItem) => a.isActive).length} open={openSections.allergies} onToggle={() => toggle('allergies')} onAdd={() => setShowForm(showForm === 'allergies' ? null : 'allergies')} canAdd={canCreateAllergy} />
          {showForm === 'allergies' && <AllergyForm recordId={recordId} onSave={(d) => data.addAllergyItem(d).then(() => setShowForm(null))} onCancel={() => setShowForm(null)} />}
          {openSections.allergies && (
            <div className="px-3 pb-3 space-y-2">
              {allergyItems.length === 0 && <p className="text-xs text-muted-foreground/60">No hay alergias registradas.</p>}
              {allergyItems.map((a: AllergyItem) => (
                <div key={a.id} className={`flex items-start justify-between p-2 rounded text-sm ${a.isActive ? '' : 'opacity-50'}`}>
                  <div className="flex items-center gap-2">
                    <span className={`font-medium ${a.isActive ? severityColor(a.severity) : ''}`}>{a.allergen}</span>
                    <span className="text-xs px-1.5 py-0.5 rounded-full bg-gray-100">{a.severity}</span>
                    {a.reaction && <span className="text-xs text-muted-foreground">— {a.reaction}</span>}
                  </div>
                  {canArchiveAllergy && a.isActive && <Button variant="destructive" size="xs" onClick={() => setArchiveTarget({ type: 'allergy', id: a.id, label: a.allergen })}>Archivar</Button>}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Medications Section */}
      {recordId && (
        <Card>
          <SectionHeader title="Medicamentos" count={medicationItems.filter((m: MedicationItem) => m.isActive).length} open={openSections.medications} onToggle={() => toggle('medications')} onAdd={() => setShowForm(showForm === 'medications' ? null : 'medications')} canAdd={canCreateMedication} />
          {showForm === 'medications' && <MedicationForm recordId={recordId} onSave={(d) => data.addMedicationItem(d).then(() => setShowForm(null))} onCancel={() => setShowForm(null)} />}
          {openSections.medications && (
            <div className="px-3 pb-3 space-y-2">
              {medicationItems.length === 0 && <p className="text-xs text-muted-foreground/60">No hay medicamentos registrados.</p>}
              {medicationItems.map((m: MedicationItem) => (
                <div key={m.id} className={`flex items-start justify-between p-2 rounded text-sm ${m.isActive ? '' : 'opacity-50'}`}>
                  <div>
                    <p className="font-medium">{m.name}{m.dosage ? ` — ${m.dosage}` : ''}</p>
                    <p className="text-xs text-muted-foreground">
                      {[m.frequency, m.route].filter(Boolean).join(' · ')}
                      {m.startedAt && ` · Desde ${new Date(m.startedAt).toLocaleDateString('es-MX')}`}
                      {m.endedAt && ` · Hasta ${new Date(m.endedAt).toLocaleDateString('es-MX')}`}
                    </p>
                    {m.notes && <p className="text-xs text-muted-foreground/60">{m.notes}</p>}
                  </div>
                  <div className="flex gap-1">
                    {canEndMedication && m.isActive && !m.endedAt && <Button variant="outline" className="text-xs h-6 px-2" onClick={() => runAction(`medication-${m.id}`, () => data.endMedicationItem(m.id), 'No se pudo finalizar el medicamento.')} disabled={!!pendingAction}>Finalizar</Button>}
                    {canArchiveMedication && m.isActive && <Button variant="destructive" size="xs" onClick={() => setArchiveTarget({ type: 'medication', id: m.id, label: m.name })}>Archivar</Button>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Odontogram Section */}
      {recordId && (
        <Card>
          <button type="button" onClick={() => toggle('odontogram')} className="flex items-center justify-between w-full p-3 text-left hover:bg-gray-50 rounded transition-colors">
            <div className="flex items-center gap-2">
              {openSections.odontogram ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              <span className="font-semibold text-sm">Odontograma</span>
            </div>
          </button>
          {openSections.odontogram && (
            <div className="px-3 pb-3">
              <Odontogram teeth={toothData as ToothData[]} selectedTooth={selectedTooth} readOnly={!canUpdateOdontogram} onSelect={(n) => { setSelectedTooth(n); setToothError(''); const t = (toothData as ToothData[]).find((x: ToothData) => x.toothNumber === n); setToothCondition(t?.condition || 'HEALTHY'); setToothNotes(t?.notes || ''); }} />
              {selectedTooth && (
                <div className="mt-3 p-3 border rounded space-y-2">
                  <p className="font-semibold text-sm">Diente #{selectedTooth}</p>
                  <FormField>
                    <Label htmlFor="clinical-tooth-condition" className="text-xs">Condición</Label>
                    <NativeSelect id="clinical-tooth-condition" value={toothCondition} onChange={(e) => setToothCondition(e.target.value)} disabled={savingTooth}>
                      {Object.entries(CONDITION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </NativeSelect>
                  </FormField>
                  <FormField>
                    <Label htmlFor="clinical-tooth-notes" className="text-xs">Notas</Label>
                    <Input id="clinical-tooth-notes" value={toothNotes} onChange={(e) => setToothNotes(e.target.value)} disabled={savingTooth} />
                  </FormField>
                  {toothError && <FormMessage role="alert">{toothError}</FormMessage>}
                  <div className="flex gap-2">
                    <Button size="xs" onClick={saveTooth} disabled={savingTooth}>{savingTooth ? 'Guardando...' : 'Guardar'}</Button>
                    <Button type="button" variant="outline" size="xs" onClick={() => setSelectedTooth(null)} disabled={savingTooth}>Cancelar</Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      {/* Diagnoses Section */}
      {recordId && (
        <Card>
          <SectionHeader title="Diagnósticos" count={diagnosisItems.filter((d: any) => d.isActive).length} open={openSections.diagnoses} onToggle={() => toggle('diagnoses')} onAdd={() => setShowForm(showForm === 'diagnosis' ? null : 'diagnosis')} canAdd={canCreateDiagnosis} />
          {showForm === 'diagnosis' && (
            <DiagnosisForm recordId={recordId} onSave={(d: any) => data.addDiagnosis(d).then(() => setShowForm(null))} onCancel={() => setShowForm(null)} />
          )}
          {openSections.diagnoses && (
            <div className="px-3 pb-3 space-y-2">
              {diagnosisItems.length === 0 && <p className="text-xs text-muted-foreground/60">No hay diagnósticos registrados.</p>}
              {diagnosisItems.map((d: any) => (
                <div key={d.id} className={`flex items-start justify-between p-2 rounded text-sm ${d.isActive ? '' : 'opacity-50'}`}>
                  <div>
                    <p className="font-medium">{d.title}{d.toothNumber ? ` (#${d.toothNumber})` : ''}</p>
                    {d.description && <p className="text-xs text-muted-foreground">{d.description}</p>}
                  </div>
                  {canArchiveDiagnosis && d.isActive && <Button variant="destructive" size="xs" onClick={() => setArchiveTarget({ type: 'diagnosis', id: d.id, label: d.title })}>Archivar</Button>}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Timeline Section */}
      <Card>
        <button type="button" onClick={() => toggle('timeline')} className="flex items-center justify-between w-full p-3 text-left hover:bg-gray-50 rounded transition-colors">
          <div className="flex items-center gap-2">
            {openSections.timeline || false ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            <span className="font-semibold text-sm">Línea de tiempo clínica</span>
            <span className="text-xs text-muted-foreground/60">({timelineEvents.length})</span>
          </div>
          <span className="text-xs text-muted-foreground/40 italic">generada automáticamente</span>
        </button>
        {(openSections.timeline || false) && (
          <div className="px-3 pb-3 space-y-0">
            {timelineEvents.length === 0 && <p className="text-xs text-muted-foreground/60 py-2">No hay eventos registrados.</p>}
            {timelineEvents.map((e: any, i: number) => (
              <div key={e.id} className="flex gap-3 py-2">
                <div className="flex flex-col items-center">
                  <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${e.eventType === 'APPOINTMENT' ? 'bg-primary' : e.eventType === 'NOTE' ? 'bg-green-500' : e.eventType === 'DIAGNOSIS' ? 'bg-purple-500' : e.eventType === 'ODONTOGRAM' ? 'bg-amber-500' : e.eventType === 'ALLERGY' ? 'bg-red-500' : e.eventType === 'MEDICATION' ? 'bg-blue-500' : 'bg-gray-400'}`} />
                  {i < timelineEvents.length - 1 && <div className="w-px flex-1 bg-[rgba(29,43,46,0.12)]" />}
                </div>
                <div className="flex-1 min-w-0 pb-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs px-1.5 py-0.5 rounded-full bg-gray-100 font-medium">{e.eventType}</span>
                    <span className="text-xs text-muted-foreground/60">{new Date(e.date).toLocaleDateString()}</span>
                  </div>
                  <p className="text-sm font-medium mt-0.5">{e.title}</p>
                  {e.summary && <p className="text-xs text-muted-foreground truncate">{e.summary}</p>}
                  {e.authorName && <p className="text-xs text-muted-foreground/40">{e.authorName}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Clinical Notes Section */}
      {recordId && (
        <Card>
          <SectionHeader title="Notas clínicas" count={noteItems.length} open={openSections.notes || false} onToggle={() => toggle('notes')} onAdd={() => setShowForm(showForm === 'notes' ? null : 'notes')} canAdd={canCreateNote} />
          {showForm === 'notes' && (
            <NoteForm recordId={recordId} onSave={(d: any) => data.addNote(d).then(() => setShowForm(null))} onCancel={() => setShowForm(null)} />
          )}
          {(openSections.notes || false) && (
            <div className="px-3 pb-3 space-y-2">
              {noteItems.length === 0 && <p className="text-xs text-muted-foreground/60">No hay notas clínicas.</p>}
              {noteItems.map((n: any) => (
                <div key={n.id} className={`p-2 rounded text-sm ${n.status === 'ARCHIVED' ? 'opacity-50' : ''} ${n.status === 'DRAFT' ? 'border-l-2 border-amber-400 pl-3' : ''}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-xs">{enumLabel(CLINICAL_NOTE_TYPE_LABELS, n.noteType)}{n.appointmentId ? ' · Cita' : ''}</span>
                    <div className="flex items-center gap-1">
                      <span className={`text-xs px-1.5 py-0.5 rounded-full ${n.status === 'DRAFT' ? 'bg-amber-100 text-amber-700' : n.status === 'FINAL' ? 'bg-green-100 text-green-700' : n.status === 'AMENDED' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'}`}>{enumLabel(CLINICAL_NOTE_STATUS_LABELS, n.status)}</span>
                      {canFinalizeNote && n.status === 'DRAFT' && <Button className="text-xs h-6 px-2" onClick={() => runAction(`note-${n.id}`, () => data.finalizeNoteItem(n.id), 'No se pudo finalizar la nota clínica.')} disabled={!!pendingAction}>Finalizar</Button>}
                      {canArchiveNote && n.status !== 'ARCHIVED' && <Button variant="destructive" size="xs" onClick={() => setArchiveTarget({ type: 'note', id: n.id, label: n.noteType })}>Archivar</Button>}
                    </div>
                  </div>
                  {(n.subjective || n.objective || n.assessment || n.plan || n.generalNote) && (
                    <div className="mt-1 space-y-1 text-xs text-muted-foreground">
                      {n.subjective && <p><strong>S:</strong> {n.subjective.slice(0, 120)}</p>}
                      {n.objective && <p><strong>O:</strong> {n.objective.slice(0, 120)}</p>}
                      {n.assessment && <p><strong>A:</strong> {n.assessment.slice(0, 120)}</p>}
                      {n.plan && <p><strong>P:</strong> {n.plan.slice(0, 120)}</p>}
                      {n.generalNote && <p>{n.generalNote.slice(0, 120)}</p>}
                    </div>
                  )}
                  {n.amendedAt && <p className="text-xs text-muted-foreground/40 mt-1">Modificada: {new Date(n.amendedAt).toLocaleString('es-MX')}{n.amendmentReason ? ` — ${n.amendmentReason}` : ''}</p>}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* General Notes */}
      {record?.generalNotes && (
        <Card><CardContent className="p-4"><h2 className="font-semibold text-muted-foreground text-xs uppercase tracking-wide mb-2">Notas clínicas</h2><p className="text-sm whitespace-pre-wrap">{record.generalNotes}</p></CardContent></Card>
      )}

      </>) : null}

      {archiveTarget && (
        <ConfirmDialog
          open
          onClose={() => setArchiveTarget(null)}
          onConfirm={confirmArchive}
          title="Archivar elemento clínico"
          description={`Se archivará ${archiveTarget.label}. El elemento dejará de mostrarse como activo.`}
          confirmLabel="Archivar"
          pendingLabel="Archivando..."
          errorMessage="No se pudo archivar el elemento clínico."
        />
      )}
    </div>
  );
}
