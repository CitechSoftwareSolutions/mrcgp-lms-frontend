'use client';

import React, { useState } from 'react';
import { QuestionFormData } from '@/lib/question-bank/types';
import { CATEGORIES, DIFFICULTY_LEVELS, EXAM_TARGETS } from '@/lib/question-bank/constants';
import {
  CheckCircle2,
  XCircle,
  HelpCircle,
  BookOpen,
  ExternalLink,
  Award,
  RotateCcw,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';

interface QuestionPreviewProps {
  formData: QuestionFormData;
}

export const QuestionPreview: React.FC<QuestionPreviewProps> = ({ formData }) => {
  // Student answer state
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [emqAnswers, setEmqAnswers] = useState<{ [scenarioId: string]: string }>({});
  const [shortAnswerInput, setShortAnswerInput] = useState('');
  const [essayInput, setEssayInput] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const categoryObj = CATEGORIES.find((c) => c.id === formData.categoryId);
  const difficultyObj = DIFFICULTY_LEVELS.find((d) => d.id === formData.difficulty);
  const targetObj = EXAM_TARGETS.find((t) => t.id === formData.examTarget);

  const handleResetTest = () => {
    setSelectedOptionId(null);
    setEmqAnswers({});
    setShortAnswerInput('');
    setEssayInput('');
    setIsSubmitted(false);
  };

  const handleSubmitAnswer = () => {
    setIsSubmitted(true);
  };

  // Evaluation logic
  const renderEvaluationHeader = () => {
    if (!isSubmitted) return null;

    let isCorrect = false;

    if (formData.type === 'sba' || formData.type === 'mcq' || formData.type === 'true_false') {
      const correctOpt = formData.options.find((o) => o.isCorrect);
      isCorrect = selectedOptionId === correctOpt?.id;
    } else if (formData.type === 'emq') {
      const allScenarios = formData.emqScenarios || [];
      if (allScenarios.length === 0) isCorrect = false;
      else {
        isCorrect = allScenarios.every((scen) => emqAnswers[scen.id] === scen.correctOptionId);
      }
    } else if (formData.type === 'short_answer') {
      const userText = shortAnswerInput.trim();
      const validAnswers = formData.acceptedShortAnswers || [];
      if (formData.isCaseSensitive) {
        isCorrect = validAnswers.includes(userText);
      } else {
        isCorrect = validAnswers.some((a) => a.toLowerCase() === userText.toLowerCase());
      }
    } else if (formData.type === 'essay') {
      // Essay answers are always "submitted" for manual review — show model answer comparison
      isCorrect = essayInput.trim().length >= 20;
    }

    return (
      <div
        className={`p-4 rounded-2xl border transition-all ${
          isCorrect
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
            : 'bg-rose-500/10 border-rose-500/30 text-rose-900 dark:text-rose-200'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {isCorrect ? (
              <div className="p-2 bg-emerald-500 text-white rounded-xl shadow-xs">
                <CheckCircle2 className="w-6 h-6" />
              </div>
            ) : (
              <div className="p-2 bg-rose-500 text-white rounded-xl shadow-xs">
                <XCircle className="w-6 h-6" />
              </div>
            )}
            <div>
              <h3 className="text-base font-bold">
                {isCorrect ? 'Correct Answer!' : 'Incorrect Answer'}
              </h3>
              <p className="text-xs opacity-80">
                {isCorrect
                  ? `Earned full score: ${formData.points} Mark(s)`
                  : `Score: ${formData.negativePoints > 0 ? `-${formData.negativePoints}` : '0'} Marks`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetTest}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white dark:bg-slate-900 rounded-xl border shadow-xs hover:bg-slate-50 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Try Again
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Interactive Mode Banner */}
      <div className="p-4 bg-gradient-to-r from-[#006c49] to-emerald-700 rounded-2xl text-white shadow-md flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-white/20 backdrop-blur-md rounded-xl">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-100">
              Live Student Mode Simulator
            </span>
            <h2 className="text-lg font-bold">Test Interactive MRCGP Exam View</h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs px-3 py-1 bg-white/20 rounded-full font-semibold">
            {targetObj?.badge || 'MRCGP'}
          </span>
          <span className="text-xs px-3 py-1 bg-white/20 rounded-full font-semibold">
            {formData.points} Mark(s)
          </span>
        </div>
      </div>

      {/* Main Question Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
        {/* Header Metadata Pills */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-4">
          <span className="text-xs px-2.5 py-1 bg-emerald-50 dark:bg-emerald-950/60 text-[#006c49] dark:text-emerald-300 font-bold rounded-lg border border-emerald-200 dark:border-emerald-800">
            {categoryObj?.name || 'Curriculum Domain'}
          </span>
          {formData.subtopic && (
            <span className="text-xs px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium rounded-lg">
              {formData.subtopic}
            </span>
          )}
          <span className={`text-xs px-2.5 py-1 font-semibold rounded-lg ${difficultyObj?.color}`}>
            {difficultyObj?.name || 'Medium'}
          </span>
        </div>

        {/* Patient Demographics Callout if present */}
        {formData.patientDemographics && (formData.patientDemographics.age || formData.patientDemographics.gender) && (
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Patient Case Details:
            </span>
            <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
              {formData.patientDemographics.age && <span>Age: {formData.patientDemographics.age} yrs</span>}
              {formData.patientDemographics.gender && <span>Gender: {formData.patientDemographics.gender}</span>}
              {formData.patientDemographics.setting && <span>Setting: {formData.patientDemographics.setting}</span>}
            </div>
          </div>
        )}

        {/* Clinical Vignette Stem */}
        <div className="prose dark:prose-invert max-w-none">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-2">
            {formData.title || 'Question Stem'}
          </h3>
          <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
            {formData.clinicalStem || 'No clinical stem provided yet.'}
          </p>
        </div>

        {/* Clinical Image Attachment if present */}
        {formData.imageUrl && (
          <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 inline-block">
            {/* eslint-disable-next-html-loader */}
            <img
              src={formData.imageUrl}
              alt="Clinical Attachment"
              className="max-h-64 rounded-lg object-contain"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          </div>
        )}

        {/* Options / Answer Area */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
          {/* SBA Format */}
          {(formData.type === 'sba' || formData.type === 'mcq' || formData.type === 'true_false') && (
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Select Single Best Answer Choice:
              </h4>

              {formData.options.map((opt) => {
                const isSelected = selectedOptionId === opt.id;
                const isCorrectOpt = opt.isCorrect;

                let optionStyle = 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-300';
                if (isSelected && !isSubmitted) {
                  optionStyle = 'border-[#006c49] bg-emerald-50/50 dark:bg-emerald-950/40 ring-2 ring-emerald-500/20';
                } else if (isSubmitted) {
                  if (isCorrectOpt) {
                    optionStyle = 'border-[#006c49] bg-emerald-50 dark:bg-emerald-950/40 ring-2 ring-emerald-500/20';
                  } else if (isSelected && !isCorrectOpt) {
                    optionStyle = 'border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/40 ring-2 ring-emerald-600/20';
                  }
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isSubmitted}
                    onClick={() => setSelectedOptionId(opt.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-3.5 ${optionStyle}`}
                  >
                    <span
                      className={`w-7 h-7 flex items-center justify-center rounded-lg text-xs font-bold shrink-0 ${
                        isSelected
                          ? 'bg-[#006c49] text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </span>

                    <div className="flex-1">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {opt.text || '(empty option)'}
                      </p>
                      {isSubmitted && opt.explanation && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 p-2 bg-slate-100/80 dark:bg-slate-800/80 rounded-lg">
                          <strong>Rationale:</strong> {opt.explanation}
                        </p>
                      )}
                    </div>

                    {isSubmitted && isCorrectOpt && (
                      <CheckCircle2 className="w-5 h-5 text-[#006c49] shrink-0 mt-1" />
                    )}
                    {isSubmitted && isSelected && !isCorrectOpt && (
                      <XCircle className="w-5 h-5 text-emerald-800 shrink-0 mt-1" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* EMQ Format */}
          {formData.type === 'emq' && (
            <div className="space-y-6">
              {formData.emqTheme && (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-xl text-xs text-emerald-900 dark:text-emerald-200 font-semibold">
                  EMQ Theme: {formData.emqTheme}
                </div>
              )}

              {/* Options Pool Grid */}
              <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Options List:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {formData.options.map((opt) => (
                    <div key={opt.id} className="flex items-center gap-2">
                      <span className="px-1.5 py-0.5 bg-[#006c49] text-white rounded-md font-bold text-[11px]">
                        {opt.label}
                      </span>
                      <span className="text-slate-800 dark:text-slate-200 font-medium">
                        {opt.text}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Scenarios */}
              <div className="space-y-4">
                {(formData.emqScenarios || []).map((scen, idx) => {
                  const userAns = emqAnswers[scen.id];
                  const isScenCorrect = userAns === scen.correctOptionId;

                  return (
                    <div
                      key={scen.id}
                      className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3"
                    >
                      <h4 className="text-xs font-bold text-[#006c49] dark:text-emerald-400">
                        Scenario #{idx + 1}
                      </h4>
                      <p className="text-sm text-slate-900 dark:text-slate-100">
                        {scen.scenarioText}
                      </p>

                      <div className="pt-2">
                        <select
                          disabled={isSubmitted}
                          value={userAns || ''}
                          onChange={(e) => setEmqAnswers({ ...emqAnswers, [scen.id]: e.target.value })}
                          className="w-full sm:w-auto px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-900 dark:text-slate-100"
                        >
                          <option value="">-- Select Matching Option --</option>
                          {formData.options.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              Option {opt.label}: {opt.text}
                            </option>
                          ))}
                        </select>
                      </div>

                      {isSubmitted && (
                        <div
                          className={`p-2.5 rounded-lg text-xs flex items-center justify-between ${
                            isScenCorrect
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                              : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300'
                          }`}
                        >
                          <span>
                            Correct Choice:{' '}
                            <strong>
                              Option{' '}
                              {formData.options.find((o) => o.id === scen.correctOptionId)?.label}
                            </strong>
                          </span>
                          {isScenCorrect ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-600" />
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Short Answer Format */}
          {formData.type === 'short_answer' && (
            <div className="space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Type Your Short Answer Response:
              </label>
              <input
                type="text"
                disabled={isSubmitted}
                value={shortAnswerInput}
                onChange={(e) => setShortAnswerInput(e.target.value)}
                placeholder="Enter answer (e.g. 48 mmol/mol)..."
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-900 dark:text-slate-100"
              />
            </div>
          )}

          {/* Long Answer / Clinical Essay Format */}
          {formData.type === 'essay' && (
            <div className="space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Write Your Long Answer Response:
              </label>
              <textarea
                disabled={isSubmitted}
                value={essayInput}
                onChange={(e) => setEssayInput(e.target.value)}
                placeholder="Write a structured clinical essay response covering differential diagnosis, investigations, initial management, and safety-netting..."
                rows={8}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed resize-y min-h-[180px]"
              />
              <p className="text-[11px] text-slate-400">
                {essayInput.trim().length} characters written
              </p>
              {isSubmitted && (
                <div className="p-4 bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 rounded-xl space-y-2">
                  <h4 className="text-xs font-bold text-teal-800 dark:text-teal-200">Gold-Standard Model Answer:</h4>
                  <div
                    className="text-sm text-teal-900 dark:text-teal-100 leading-relaxed prose dark:prose-invert max-w-none"
                    dangerouslySetInnerHTML={{ __html: formData.options[0]?.text || 'No model answer provided.' }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Submit Button */}
          {!isSubmitted && (
            <div className="pt-3 flex justify-end">
              <button
                type="button"
                onClick={handleSubmitAnswer}
                className="px-6 py-2.5 bg-[#006c49] hover:bg-[#005a3c] text-white rounded-xl font-bold text-sm shadow-md shadow-emerald-700/20 transition-all flex items-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" /> Submit Answer & Evaluate
              </button>
            </div>
          )}
        </div>

        {/* Evaluation Feedback Header */}
        {renderEvaluationHeader()}

        {/* Post-Submission Rationale & Guidelines */}
        {isSubmitted && (
          <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-5 animate-in fade-in duration-300">
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
              <BookOpen className="w-5 h-5" />
              Educational Rationale & Evidence-Based Guidelines
            </div>

            {/* Explanation text */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
              {formData.explanation || 'No detailed explanation set.'}
            </div>

            {/* Key Learning Takeaways */}
            {formData.keyLearningPoints && formData.keyLearningPoints.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Key Learning Takeaways:
                </h4>
                <ul className="space-y-1.5">
                  {formData.keyLearningPoints.map(
                    (pt, idx) =>
                      pt.trim() && (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-xs text-slate-800 dark:text-slate-200"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{pt}</span>
                        </li>
                      )
                  )}
                </ul>
              </div>
            )}

            {/* Guideline Links */}
            {formData.guidelineReferences && formData.guidelineReferences.length > 0 && (
              <div className="space-y-2 pt-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Official Guideline Citations:
                </h4>
                <div className="flex flex-wrap gap-2">
                  {formData.guidelineReferences.map((ref) => (
                    <a
                      key={ref.id}
                      href={ref.url || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-[#006c49] dark:text-emerald-300 rounded-xl text-xs font-medium border border-emerald-200 dark:border-emerald-800 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>
                        [{ref.organization}] {ref.title}
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
