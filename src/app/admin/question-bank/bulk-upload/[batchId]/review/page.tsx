'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AlertTriangle, Check, CheckCircle2, ChevronLeft, ChevronRight, Loader2, X } from 'lucide-react';
import { ClinicalStemEditor } from '@/components/question-bank/ClinicalStemEditor';
import { ExplanationEditor } from '@/components/question-bank/ExplanationEditor';
import { OptionEditorEMQ } from '@/components/question-bank/OptionEditorEMQ';
import { OptionEditorSBA } from '@/components/question-bank/OptionEditorSBA';
import { OptionEditorShortAnswer } from '@/components/question-bank/OptionEditorShortAnswer';
import { QuestionTypeSelector } from '@/components/question-bank/QuestionTypeSelector';
import { getCourseModules } from '@/lib/api';
import { BulkUploadItem, discardBulkUpload, fetchAllBulkUploadItems, publishBulkUpload, setBulkUploadItemIncluded, updateBulkUploadItem } from '@/lib/question-bank/bulkUpload';
import { EMQScenario, GuidelineReference, QuestionOption, QuestionType } from '@/lib/question-bank/types';

const emptyRef: GuidelineReference[] = [];
const toEditorOptions = (options: BulkUploadItem['options']): QuestionOption[] => options.map((option, index) => ({ id: `bulk_${index}`, label: String.fromCharCode(65 + index), text: option.option_text, isCorrect: option.is_correct, explanation: option.explanation || '' }));

export default function BulkReviewPage() {
  const params = useParams<{ batchId: string }>();
  const router = useRouter();
  const batchId = Number(params.batchId);
  const [items, setItems] = useState<BulkUploadItem[]>([]);
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState<BulkUploadItem | null>(null);
  const [modules, setModules] = useState<{ module_id: number; module_name: string }[]>([]);
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => { fetchAllBulkUploadItems(batchId).then((data) => { setItems(data.items); setDraft(data.items[0] || null); }).catch((err) => setMessage(err.message)).finally(() => setBusy(false)); }, [batchId]);
  useEffect(() => { if (draft?.course_id) getCourseModules(draft.course_id).then(setModules).catch(() => undefined); }, [draft?.course_id]);
  const validCount = items.filter((item) => item.is_included && item.validation_errors.length === 0).length;
  const invalidCount = items.filter((item) => item.is_included && item.validation_errors.length > 0).length;
  const setField = <K extends keyof BulkUploadItem>(key: K, value: BulkUploadItem[K]) => setDraft((current) => current ? { ...current, [key]: value } : current);
  const payload = (item: BulkUploadItem) => ({ question_type: item.question_type, category: item.category, module_id: item.module_id, module_name: item.module_name, question_text: item.question_text, marks: item.marks, difficulty: item.difficulty, options: item.options, model_answer: item.model_answer, explanation: item.explanation });
  const saveCurrent = async () => { if (!draft) return draft; setSaving(true); try { const updated = await updateBulkUploadItem(draft.item_id, payload(draft)); setItems((current) => current.map((item) => item.item_id === updated.item_id ? updated : item)); setDraft(updated); setSaved(true); setTimeout(() => setSaved(false), 1600); return updated; } catch (err) { setMessage(err instanceof Error ? err.message : 'Could not save changes'); return draft; } finally { setSaving(false); } };
  const goTo = async (nextIndex: number) => { await saveCurrent(); const next = items[nextIndex]; if (next) { setIndex(nextIndex); setDraft(next); } };
  const toggleIncluded = async () => { if (!draft) return; const updated = await setBulkUploadItemIncluded(draft.item_id, !draft.is_included); setDraft(updated); setItems((current) => current.map((item) => item.item_id === updated.item_id ? updated : item)); };
  const publish = async () => { await saveCurrent(); try { await publishBulkUpload(batchId); router.push('/admin/question-bank'); } catch (err: any) { const rows: number[] = err?.data?.row_numbers || []; setMessage(rows.length ? `${rows.length} questions still need fixes: rows ${rows.join(', ')}` : (err.message || 'Publish failed')); if (rows.length) { const first = items.findIndex((item) => rows.includes(item.row_number)); if (first >= 0) { setIndex(first); setDraft(items[first]); } } } };
  const discard = async () => { await discardBulkUpload(batchId); router.push('/admin/question-bank/bulk-upload'); };

  if (busy) return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-[#006c49]" /></div>;
  if (!draft) return <div className="p-8">{message || 'No questions found.'}</div>;
  const editorOptions = toEditorOptions(draft.options);
  const setOptions = (options: QuestionOption[]) => setField('options', options.map((option) => ({ option_text: option.text, is_correct: option.isCorrect, explanation: option.explanation || '' })));
  const type = draft.question_type as QuestionType;

  return <main className="min-h-screen bg-slate-50 px-4 py-6 pb-32 text-slate-900 dark:bg-slate-950 dark:text-slate-100"><div className="mx-auto max-w-5xl">
    <header className="flex flex-col gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-semibold text-[#006c49]">Question Bulk Review</p><h1 className="text-2xl font-bold">Question {index + 1} of {items.length}</h1><p className="mt-1 text-sm text-slate-500">{validCount} valid · {invalidCount} need review</p></div><div className="flex gap-2"><button onClick={() => setConfirmDiscard(true)} className="rounded-xl border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-600">Discard Batch</button><button onClick={publish} disabled={saving} className="rounded-xl bg-[#006c49] hover:bg-[#005a3c] px-4 py-2 text-sm font-bold text-white disabled:opacity-50 transition-colors">Publish All</button></div></header>
    {message && <div className="mt-5 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"><AlertTriangle className="h-5 w-5 shrink-0" />{message}<button className="ml-auto" onClick={() => setMessage('')}><X className="h-4 w-4" /></button></div>}
    <section className={`mt-6 space-y-6 rounded-2xl border bg-white p-5 shadow-sm dark:bg-slate-900 sm:p-8 ${draft.is_included ? 'border-slate-200 dark:border-slate-800' : 'border-slate-300 opacity-60 dark:border-slate-700'}`}>
      {draft.validation_errors.length > 0 && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"><strong>Needs attention</strong><ul className="mt-1 list-disc pl-5">{draft.validation_errors.map((error) => <li key={error}>{error}</li>)}</ul></div>}
      {draft.validation_warnings.length > 0 && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">{draft.validation_warnings.join(' ')}</div>}
      <div className="flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Spreadsheet row {draft.row_number}</span><button onClick={toggleIncluded} className="rounded-lg border px-3 py-2 text-sm font-semibold">{draft.is_included ? 'Exclude this question' : 'Include this question'}</button></div>
      <QuestionTypeSelector selectedType={type} onChangeType={(value) => setField('question_type', value)} />
      <div className="grid gap-4 border-y border-slate-100 py-5 dark:border-slate-800 md:grid-cols-3"><label className="text-sm font-semibold">Category<select value={draft.category} onChange={(e) => setField('category', e.target.value)} className="mt-2 w-full rounded-lg border p-2"><option value="modular">Modular</option><option value="final">Final</option></select></label><label className="text-sm font-semibold">Module<select value={draft.module_id || ''} onChange={(e) => setField('module_id', e.target.value ? Number(e.target.value) : null)} className="mt-2 w-full rounded-lg border p-2"><option value="">Select module</option>{modules.map((module) => <option key={module.module_id} value={module.module_id}>{module.module_name}</option>)}</select></label><label className="text-sm font-semibold">Difficulty<select value={draft.difficulty || ''} onChange={(e) => setField('difficulty', (e.target.value || null) as BulkUploadItem['difficulty'])} className="mt-2 w-full rounded-lg border p-2"><option value="">Not set</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label></div>
      <ClinicalStemEditor title={draft.question_text.slice(0, 60)} setTitle={() => undefined} clinicalStem={draft.question_text} setClinicalStem={(value) => setField('question_text', value)} setPatientDemographics={() => undefined} setImageUrl={() => undefined} />
      {(type === 'sba' || type === 'mcq' || type === 'true_false') && <OptionEditorSBA options={editorOptions} setOptions={setOptions} />}
      {type === 'emq' && <OptionEditorEMQ emqTheme="" setEmqTheme={() => undefined} options={editorOptions} setOptions={setOptions} emqScenarios={[] as EMQScenario[]} setEmqScenarios={() => undefined} />}
      {(type === 'short_answer' || type === 'essay') && <OptionEditorShortAnswer acceptedShortAnswers={[draft.model_answer || '']} setAcceptedShortAnswers={(answers) => setField('model_answer', answers[0] || '')} setIsCaseSensitive={() => undefined} />}
      <ExplanationEditor explanation={draft.explanation || ''} setExplanation={(value) => setField('explanation', value)} keyLearningPoints={['']} setKeyLearningPoints={() => undefined} guidelineReferences={emptyRef} setGuidelineReferences={() => undefined} />
    </section>
    <footer className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white/95 p-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95"><div className="mx-auto flex max-w-5xl items-center justify-between"><button disabled={index === 0 || saving} onClick={() => goTo(index - 1)} className="flex items-center gap-1 rounded-xl border px-4 py-2 text-sm font-semibold disabled:opacity-40"><ChevronLeft className="h-4 w-4" /> Back</button><span className="text-sm font-semibold text-slate-500">{saving ? 'Saving...' : saved ? <span className="text-[#006c49]"><Check className="mr-1 inline h-4 w-4" />Saved</span> : `${validCount} included and valid`}</span><button disabled={index === items.length - 1 || saving} onClick={() => goTo(index + 1)} className="flex items-center gap-1 rounded-xl bg-[#006c49] hover:bg-[#005a3c] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40 transition-colors">Next <ChevronRight className="h-4 w-4" /></button></div></footer>
    {confirmDiscard && <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-950/40 p-4"><div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"><h2 className="text-lg font-bold">Discard this batch?</h2><p className="mt-2 text-sm text-slate-500">All staged questions will be removed. Nothing published is affected.</p><div className="mt-5 flex justify-end gap-2"><button onClick={() => setConfirmDiscard(false)} className="rounded-lg border px-3 py-2 text-sm">Cancel</button><button onClick={discard} className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-bold text-white">Discard</button></div></div></div>}
  </div></main>;
}
