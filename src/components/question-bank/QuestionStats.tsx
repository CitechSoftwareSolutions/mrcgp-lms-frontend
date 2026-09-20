'use client';

import React from 'react';
import { Question } from '@/lib/question-bank/types';
import { HelpCircle, CheckCircle2, FileText, Layers, TrendingUp } from 'lucide-react';

interface QuestionStatsProps {
  questions: Question[];
}

export const QuestionStats: React.FC<QuestionStatsProps> = ({ questions }) => {
  const total = questions.length;
  const publishedCount = questions.filter((q) => q.status === 'published').length;
  const draftCount = questions.filter((q) => q.status === 'draft').length;
  const sbaCount = questions.filter((q) => q.type === 'sba').length;
  const emqCount = questions.filter((q) => q.type === 'emq').length;

  const stats = [
    {
      title: 'Total Question Bank',
      value: total,
      subtext: `${publishedCount} Published, ${draftCount} Drafts`,
      icon: HelpCircle,
      color: 'bg-emerald-600 text-white shadow-emerald-600/20',
      badge: 'All Items',
    },
    {
      title: 'Single Best Answer (SBA)',
      value: sbaCount,
      subtext: 'Standard 5-choice format',
      icon: FileText,
      color: 'bg-emerald-600 text-white shadow-emerald-600/20',
      badge: `${total > 0 ? Math.round((sbaCount / total) * 100) : 0}% of Total`,
    },
    {
      title: 'Extended Matching (EMQ)',
      value: emqCount,
      subtext: 'Theme & multi-scenario stems',
      icon: Layers,
      color: 'bg-emerald-700 text-white shadow-emerald-700/20',
      badge: 'High Yield',
    },
    {
      title: 'Publication Readiness',
      value: `${total > 0 ? Math.round((publishedCount / total) * 100) : 0}%`,
      subtext: 'Active in Student QB Tests',
      icon: CheckCircle2,
      color: 'bg-emerald-800 text-white shadow-emerald-800/20',
      badge: 'Quality Score',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((item, idx) => {
        const Icon = item.icon;
        return (
          <div
            key={idx}
            className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {item.title}
              </span>
              <div className={`p-2 rounded-xl ${item.color} shadow-xs`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>

            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                {item.value}
              </span>
              <span className="text-[11px] font-bold px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-md border border-slate-200 dark:border-slate-700">
                {item.badge}
              </span>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800/80 pt-2">
              {item.subtext}
            </p>
          </div>
        );
      })}
    </div>
  );
};
