'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { QuestionForm } from '@/components/question-bank/QuestionForm';
import { createQuestion, getQuestionById, updateQuestion } from '@/lib/question-bank/api';
import { QuestionFormData } from '@/lib/question-bank/types';

function AddQuestionContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const idParam = searchParams.get('id');

  const [initialData, setInitialData] = useState<QuestionFormData | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(!!idParam);

  useEffect(() => {
    if (idParam) {
      const existing = getQuestionById(idParam);
      if (existing) {
        setInitialData(existing);
      }
      setLoading(false);
    }
  }, [idParam]);

  const handleSave = (data: QuestionFormData, publishStatus: 'draft' | 'published') => {
    const finalData = { ...data, status: publishStatus };
    if (idParam) {
      updateQuestion(idParam, finalData);
    } else {
      createQuestion(finalData);
    }
    // Navigate back to Question Bank after save
    setTimeout(() => {
      router.push('/admin/question-bank');
    }, 600);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-500 font-medium">Loading Question Editor...</p>
        </div>
      </div>
    );
  }

  return (
    <QuestionForm
      initialData={initialData}
      isEditing={!!idParam}
      questionId={idParam || undefined}
      onSave={handleSave}
    />
  );
}

export default function AddQuestionPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
          <div className="text-center space-y-3">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-slate-500 font-medium">Loading Question Editor...</p>
          </div>
        </div>
      }
    >
      <AddQuestionContent />
    </Suspense>
  );
}
