'use client';

import { DragEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Upload, FileSpreadsheet, Download, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { getCourses } from '@/lib/api';
import { downloadBulkUploadTemplate, uploadBulkQuestions } from '@/lib/question-bank/bulkUpload';

type Course = { course_id: number; course_name: string };

export default function BulkUploadPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState<{ batch_id: number; total_rows: number; valid_rows: number; invalid_rows: number } | null>(null);

  useEffect(() => { getCourses().then(setCourses).catch(() => setCourses([])); }, []);

  const chooseFile = (selected: File | undefined) => {
    if (!selected) return;
    const valid = /\.(xlsx|xls|csv)$/i.test(selected.name);
    setError(valid ? '' : 'Only .xlsx, .xls, or .csv files are supported.');
    if (valid) { setFile(selected); setSummary(null); }
  };

  const dropFile = (event: DragEvent<HTMLDivElement>) => { event.preventDefault(); chooseFile(event.dataTransfer.files[0]); };
  const upload = async () => {
    if (!courseId || !file) { setError('Select a course and upload a file before continuing.'); return; }
    setLoading(true); setError('');
    try { setSummary(await uploadBulkQuestions(Number(courseId), file)); }
    catch (err) { setError(err instanceof Error ? err.message : 'Upload failed. Please try again.'); }
    finally { setLoading(false); }
  };

  return <main className="min-h-screen bg-slate-50 dark:bg-slate-950 px-4 py-8 text-slate-900 dark:text-slate-100">
    <div className="mx-auto max-w-3xl">
      <Link href="/admin/question-bank" className="text-sm font-semibold text-[#006c49] hover:underline">← Question Bank</Link>
      <div className="mt-6 flex items-start justify-between gap-4"><div><h1 className="text-3xl font-bold">Bulk Question Upload</h1><p className="mt-2 text-sm text-slate-500">Stage spreadsheet questions for review before they enter the question bank.</p></div><button onClick={downloadBulkUploadTemplate} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold shadow-sm"><Download className="h-4 w-4" /> Template</button></div>
      <section className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <label className="block text-sm font-semibold">Course <span className="text-rose-500">*</span><select value={courseId} onChange={(e) => setCourseId(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm dark:border-slate-700 dark:bg-slate-800"><option value="">Select a course</option>{courses.map((course) => <option key={course.course_id} value={course.course_id}>{course.course_name}</option>)}</select></label>
        <div onDragOver={(e) => e.preventDefault()} onDrop={dropFile} onClick={() => inputRef.current?.click()} className="cursor-pointer rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/50 p-12 text-center hover:border-emerald-400 dark:border-emerald-900 dark:bg-emerald-950/20"><input ref={inputRef} hidden type="file" accept=".xlsx,.xls,.csv" onChange={(e) => chooseFile(e.target.files?.[0])} /><FileSpreadsheet className="mx-auto h-12 w-12 text-[#006c49]" />{file ? <><p className="mt-3 font-semibold">{file.name}</p><p className="mt-1 text-xs text-slate-500">Ready to upload</p></> : <><p className="mt-3 font-semibold">Drop your spreadsheet here</p><p className="mt-1 text-sm text-slate-500">Excel or CSV, maximum 5 MB</p></>}</div>
        {error && <div className="flex gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><AlertCircle className="h-5 w-5 shrink-0" />{error}</div>}
        <button disabled={loading || !file || !courseId} onClick={upload} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#006c49] hover:bg-[#005a3c] px-4 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50 transition-colors">{loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Parsing file...</> : <><Upload className="h-4 w-4" /> Upload for Review</>}</button>
      </section>
      {summary && <section className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 dark:border-emerald-900 dark:bg-emerald-950/20"><div className="flex items-center gap-2 text-lg font-bold text-emerald-800 dark:text-emerald-300"><CheckCircle2 className="h-5 w-5" /> {summary.total_rows} questions found</div><p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{summary.valid_rows} valid · {summary.invalid_rows} need review</p><button onClick={() => router.push(`/admin/question-bank/bulk-upload/${summary.batch_id}/review`)} className="mt-5 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white">Start Review</button></section>}
    </div>
  </main>;
}
