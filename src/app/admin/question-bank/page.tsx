'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Question } from '@/lib/question-bank/types';
import { fetchQuestionsFromApi, deleteQuestionApi } from '@/lib/question-bank/api';
import { QuestionStats } from '@/components/question-bank/QuestionStats';
import { QuestionTable } from '@/components/question-bank/QuestionTable';
import { Plus, BookOpen, RefreshCw } from 'lucide-react';

export default function QuestionBankDashboardPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshQuestions = async () => {
    setLoading(true);
    try {
      const data = await fetchQuestionsFromApi(1);
      setQuestions(data);
    } catch (e) {
      console.error('Failed to load questions:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshQuestions();
  }, []);

  const handleDelete = async (id: string) => {
    await deleteQuestionApi(id);
    await refreshQuestions();
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-20">
      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 bg-emerald-600 text-white rounded-xl shadow-xs shadow-emerald-600/20">
                <BookOpen className="w-5 h-5" />
              </div>
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                Question Bank
              </h1>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Author, manage, and curate exam questions.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={refreshQuestions}
              disabled={loading}
              className="flex items-center gap-2 px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 font-bold text-xs rounded-xl transition-all"
              title="Refresh from Database"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh DB
            </button>
            <Link
              href="/admin/question-bank/add"
              className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 transition-all"
            >
              <Plus className="w-4 h-4" />
              Add New Question
            </Link>
            <Link
              href="/admin/question-bank/bulk-upload"
              className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm shadow-emerald-600/20 transition-all"
            >
              Bulk Upload
            </Link>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Statistics Widgets */}
        <QuestionStats questions={questions} />

        {/* Question Management Table */}
        <QuestionTable questions={questions} onDeleteQuestion={handleDelete} />
      </main>
    </div>
  );
}
