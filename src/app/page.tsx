import Link from 'next/link';
import { BookOpen, Plus, ShieldCheck, ArrowRight, Layers } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-6">
      <div className="max-w-3xl w-full space-y-8 text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 rounded-full text-xs font-bold border border-blue-200 dark:border-blue-800 shadow-xs">
          <ShieldCheck className="w-4 h-4 text-blue-600" /> MRCGP LMS Administration Platform
        </div>

        {/* Hero Title */}
        <div className="space-y-3">
          <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">
            MRCGP Question Bank Authoring Portal
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-xl mx-auto leading-relaxed">
            Create, manage, and curate high-yield MRCGP AKT & SCA exam questions with evidence-based NICE guideline citations and interactive student preview.
          </p>
        </div>

        {/* Action Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
          <Link
            href="/admin/question-bank/add"
            className="p-6 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl shadow-lg shadow-blue-500/20 transition-all group flex flex-col justify-between"
          >
            <div>
              <div className="p-3 bg-white/20 rounded-xl inline-block mb-4">
                <Plus className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold">Add New Question</h3>
              <p className="text-xs text-blue-100 mt-1 leading-relaxed">
                Author new SBA, EMQ, Short Answer, or MCQ questions with clinical vignette stem editor.
              </p>
            </div>
            <div className="mt-6 flex items-center gap-2 text-xs font-bold text-blue-100 group-hover:translate-x-1 transition-transform">
              Open Question Authoring Form <ArrowRight className="w-4 h-4" />
            </div>
          </Link>

          <Link
            href="/admin/question-bank"
            className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-2xl shadow-xs transition-all group flex flex-col justify-between"
          >
            <div>
              <div className="p-3 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-xl inline-block mb-4">
                <BookOpen className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Question Bank Repository
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                View repository statistics, filter questions by curriculum domain, and preview interactive tests.
              </p>
            </div>
            <div className="mt-6 flex items-center gap-2 text-xs font-bold text-blue-600 dark:text-blue-400 group-hover:translate-x-1 transition-transform">
              Go to Question Repository Dashboard <ArrowRight className="w-4 h-4" />
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
