"use client";

import React from "react";
import { CheckCircle2, XCircle } from "lucide-react";

interface FeedbackBoxProps {
  isCorrect: boolean | null;
  explanation?: string | null;
}

export const FeedbackBox: React.FC<FeedbackBoxProps> = ({ isCorrect, explanation }) => {
  const isTrue = isCorrect === true;
  const isFalse = isCorrect === false;
  const isNeutral = isCorrect === null;

  return (
    <div
      className={`p-lg rounded-2xl border transition-all animate-in fade-in duration-300 ${
        isTrue
          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200"
          : isFalse
          ? "bg-rose-500/10 border-rose-500/30 text-rose-900 dark:text-rose-200"
          : "bg-emerald-500/10 border-emerald-500/30 text-emerald-950 dark:text-emerald-200"
      }`}
      role="alert"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        {isFalse ? (
          <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
        ) : (
          <CheckCircle2
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              isTrue
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-[#006c49] dark:text-emerald-400"
            }`}
          />
        )}
        <div className="space-y-1">
          <h4 className="text-sm font-bold tracking-tight">
            {isTrue ? "Correct!" : isFalse ? "Incorrect" : "Submitted & Reviewed"}
          </h4>
          {explanation && explanation.trim().length > 0 && (
            <p className="text-xs sm:text-sm opacity-90 leading-relaxed font-body-md">
              {explanation}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default FeedbackBox;
