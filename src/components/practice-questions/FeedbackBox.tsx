"use client";

import React from "react";
import { CheckCircle2, XCircle, AlertTriangle, BookOpen, Lightbulb } from "lucide-react";

interface FeedbackBoxProps {
  isCorrect: boolean | null;
  explanation?: string | null;
  selectedOptionText?: string | null;
  selectedOptionExplanation?: string | null;
  correctOptionText?: string | null;
}

export const FeedbackBox: React.FC<FeedbackBoxProps> = ({
  isCorrect,
  explanation,
  selectedOptionText,
  selectedOptionExplanation,
  correctOptionText,
}) => {
  const isTrue = isCorrect === true;
  const isFalse = isCorrect === false;

  return (
    <div
      className={`p-5 sm:p-6 rounded-2xl border transition-all animate-in fade-in duration-300 space-y-4 ${
        isTrue
          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-950 dark:text-emerald-100"
          : isFalse
          ? "bg-rose-500/10 border-rose-500/30 text-rose-950 dark:text-rose-100"
          : "bg-slate-500/10 border-slate-500/30 text-slate-900 dark:text-slate-100"
      }`}
      role="alert"
      aria-live="polite"
    >
      {/* Top Header Banner */}
      <div className="flex items-center gap-3 pb-3 border-b border-current/10">
        {isFalse ? (
          <div className="w-8 h-8 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <XCircle className="w-5 h-5" />
          </div>
        ) : (
          <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        )}
        <div>
          <h4 className="text-base font-bold tracking-tight">
            {isTrue ? "Correct Answer!" : isFalse ? "Incorrect Answer" : "Question Submitted & Reviewed"}
          </h4>
          <p className="text-xs opacity-80">
            {isTrue
              ? "Great job! Review the clinical rationale below to reinforce your knowledge."
              : isFalse
              ? "Here is the clinical reasoning for why your choice was incorrect, along with the right management."
              : "Review the question explanation and key learning points."}
          </p>
        </div>
      </div>

      {/* When Incorrect: Prominently explain why the selected answer is wrong */}
      {isFalse && selectedOptionExplanation && selectedOptionExplanation.trim().length > 0 && (
        <div className="p-4 rounded-xl bg-rose-100/90 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 text-rose-950 dark:text-rose-200 space-y-1.5 shadow-2xs">
          <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300 font-bold text-xs sm:text-sm">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>Why your selected answer is incorrect:</span>
            {selectedOptionText && (
              <span className="hidden sm:inline-block font-medium opacity-80 truncate max-w-xs">
                ({selectedOptionText})
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm leading-relaxed font-body-md pl-6">
            {selectedOptionExplanation}
          </p>
        </div>
      )}

      {/* Correct Option & Main Learning Point / Guideline Explanation */}
      {explanation && explanation.trim().length > 0 && (
        <div
          className={`p-4 rounded-xl border space-y-1.5 shadow-2xs ${
            isFalse
              ? "bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-300/80 dark:border-emerald-800/80 text-emerald-950 dark:text-emerald-200"
              : "bg-emerald-100/70 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200"
          }`}
        >
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold text-xs sm:text-sm">
            {isFalse ? (
              <Lightbulb className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <BookOpen className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            )}
            <span>
              {isFalse ? "Correct Answer Rationale & Key Learning Point:" : "Clinical Explanation & NICE Guidance:"}
            </span>
            {correctOptionText && isFalse && (
              <span className="hidden sm:inline-block font-semibold bg-emerald-200/80 dark:bg-emerald-900/60 text-emerald-900 dark:text-emerald-200 px-2 py-0.5 rounded-md text-[11px]">
                {correctOptionText}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm leading-relaxed font-body-md pl-6">
            {explanation}
          </p>
        </div>
      )}
    </div>
  );
};

export default FeedbackBox;
