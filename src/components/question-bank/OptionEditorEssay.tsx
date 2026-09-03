'use client';

import React from 'react';
import { RichTextEditor } from '@/components/common/RichTextEditor';
import { FileText, Sparkles, CheckCircle, Info } from 'lucide-react';

interface OptionEditorEssayProps {
  modelAnswer: string;
  setModelAnswer: (val: string) => void;
  errors?: Record<string, string>;
}

export const OptionEditorEssay: React.FC<OptionEditorEssayProps> = ({
  modelAnswer,
  setModelAnswer,
  errors = {},
}) => {
  return (
    <div className="space-y-6">
      {/* Informational Guidance */}
      <div className="p-4 bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 rounded-2xl flex items-start gap-3">
        <div className="p-2 bg-teal-600 text-white rounded-xl shrink-0 mt-0.5 shadow-xs">
          <FileText className="w-5 h-5" />
        </div>
        <div className="space-y-1 text-xs">
          <h4 className="font-bold text-teal-900 dark:text-teal-200">
            Long Answer / Clinical Essay Configuration
          </h4>
          <p className="text-teal-700 dark:text-teal-400 leading-relaxed">
            Students will be provided with an integrated rich-text workspace to write structured clinical plans, case evaluations, or referral letters. Provide a comprehensive model answer and key scoring criteria below.
          </p>
        </div>
      </div>

      {/* Model Answer Rich Text Canvas */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <label className="block text-sm font-bold text-slate-900 dark:text-slate-100">
              Gold-Standard Model Answer & Marking Scheme <span className="text-rose-500">*</span>
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Include structured clinical points, diagnostic reasoning, and management actions.
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 rounded-lg border border-teal-200 dark:border-teal-800">
            Rich Text Enabled
          </span>
        </div>

        <RichTextEditor
          content={modelAnswer || ''}
          onChange={setModelAnswer}
          placeholder="Type the ideal clinical model answer, bullet points, investigations, and patient safety criteria..."
          minHeight="220px"
        />

        {errors.options && (
          <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold mt-1">
            {errors.options}
          </p>
        )}
      </div>
    </div>
  );
};
