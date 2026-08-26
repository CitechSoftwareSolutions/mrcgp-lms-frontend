'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Question } from '@/lib/question-bank/types';
import { deleteQuestion, getQuestions } from '@/lib/question-bank/api';
import { QuestionStats } from '@/components/question-bank/QuestionStats';
import { QuestionTable } from '@/components/question-bank/QuestionTable';
import { Plus, BookOpen, Layers, ShieldCheck, ArrowRight } from 'lucide-react';

export default function QuestionBankDashboardPage() {
  const [questions, setQuestions] = useState<Question[]>([]);

  const refreshQuestions = () => {
    const data = getQuestions();
    setQuestions(data);
  };

  useEffect(() => {
    refreshQuestions();
  }, []);

  const handleDelete = (id: string) => {
    deleteQuestion(id);
    refreshQuestions();
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-20">
      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 bg-blue-600 text-white rounded-xl shadow-xs">
                <BookOpen className="w-5 h-5" />
              </div>
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                MRCGP Question Bank Repository
              </h1>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Author, manage, and curate exam questions for MRCGP AKT & SCA candidates.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/admin/question-bank/add"
              className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-500/20 transition-all"
            >
              <Plus className="w-4 h-4" />
              Add New Question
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
