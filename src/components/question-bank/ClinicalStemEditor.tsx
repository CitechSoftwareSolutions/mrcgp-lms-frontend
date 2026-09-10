'use client';

import React from 'react';
import { PatientDemographics } from '@/lib/question-bank/types';
import { User, FileText, Image as ImageIcon, Sparkles, AlertCircle } from 'lucide-react';

interface ClinicalStemEditorProps {
  title: string;
  setTitle: (val: string) => void;
  clinicalStem: string;
  setClinicalStem: (val: string) => void;
  patientDemographics?: PatientDemographics;
  setPatientDemographics: (val: PatientDemographics) => void;
  imageUrl?: string;
  setImageUrl: (val: string) => void;
  errors?: { [key: string]: string };
}

export const ClinicalStemEditor: React.FC<ClinicalStemEditorProps> = ({
  title,
  setTitle,
  clinicalStem,
  setClinicalStem,
  patientDemographics = { age: 50, gender: 'Male', setting: 'General Practice' },
  setPatientDemographics,
  imageUrl = '',
  setImageUrl,
  errors = {},
}) => {
  const insertTemplate = (type: 'standard' | 'vitals' | 'labs') => {
    let snippet = '';
    if (type === 'standard') {
      snippet = `A ${patientDemographics.age || 45}-year-old ${
        patientDemographics.gender?.toLowerCase() || 'male'
      } presents to general practice with a 3-week history of worsening fatigue and persistent headache. On examination...`;
    } else if (type === 'vitals') {
      snippet = `\n\nVital signs on examination:\n- Blood Pressure: 142/88 mmHg\n- Heart Rate: 78 bpm (regular)\n- Respiratory Rate: 16/min\n- Temperature: 36.8 °C\n- O2 Saturation: 98% on room air\n- BMI: 28.5 kg/m²\n`;
    } else if (type === 'labs') {
      snippet = `\n\nBlood investigations result:\n- Hb: 135 g/L (130-170)\n- WCC: 6.8 x 10^9/L (4.0-11.0)\n- Serum Creatinine: 88 μmol/L (60-110)\n- eGFR: >90 mL/min/1.73m²\n- Fasting Glucose: 6.8 mmol/L (3.5-5.5)\n- HbA1c: 54 mmol/mol (20-41)\n`;
    }
    setClinicalStem(clinicalStem ? `${clinicalStem}${snippet}` : snippet);
  };

  return (
    <div className="space-y-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 text-[#006c49] dark:text-emerald-400 rounded-lg">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Clinical Vignette & Case Scenario
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Define the patient history, clinical findings, and examination results.
            </p>
          </div>
        </div>

        {/* Quick Insert Assistant */}
        <div className="hidden sm:flex items-center gap-1.5">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Templates:
          </span>
          <button
            type="button"
            onClick={() => insertTemplate('standard')}
            className="px-2.5 py-1 text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-md font-medium transition-colors"
          >
            + Vignette
          </button>
          <button
            type="button"
            onClick={() => insertTemplate('vitals')}
            className="px-2.5 py-1 text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-md font-medium transition-colors"
          >
            + Vitals
          </button>
          <button
            type="button"
            onClick={() => insertTemplate('labs')}
            className="px-2.5 py-1 text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-md font-medium transition-colors"
          >
            + Labs
          </button>
        </div>
      </div>

      {/* Question Title */}
      <div>
        <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
          Question Title / Key Descriptor <span className="text-[#006c49]">*</span>
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g., First-line antihypertensive in Type 2 Diabetes"
          className={`w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border ${
            errors.title ? 'border-emerald-500 focus:ring-emerald-500' : 'border-slate-200 dark:border-slate-700 focus:ring-[#006c49]'
          } rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-hidden focus:ring-2 transition-all`}
        />
        {errors.title && (
          <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" /> {errors.title}
          </p>
        )}
      </div>

      {/* Demographics Callout Bar */}
      <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-3">
        <div className="flex items-center gap-2">
          <User className="w-4 h-4 text-[#006c49] dark:text-emerald-400" />
          <span className="text-xs font-bold text-slate-900 dark:text-slate-200 uppercase tracking-wider">
            Patient Demographics Callout
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Age (Years)
            </label>
            <input
              type="number"
              value={patientDemographics.age || ''}
              onChange={(e) =>
                setPatientDemographics({
                  ...patientDemographics,
                  age: e.target.value ? parseInt(e.target.value) : undefined,
                })
              }
              placeholder="e.g. 58"
              className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-[#006c49]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Gender
            </label>
            <select
              value={patientDemographics.gender || 'Male'}
              onChange={(e) =>
                setPatientDemographics({
                  ...patientDemographics,
                  gender: e.target.value as 'Male' | 'Female' | 'Other',
                })
              }
              className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-[#006c49]"
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other / Non-specified</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Clinical Setting
            </label>
            <input
              type="text"
              value={patientDemographics.setting || ''}
              onChange={(e) =>
                setPatientDemographics({
                  ...patientDemographics,
                  setting: e.target.value,
                })
              }
              placeholder="e.g. General Practice Consultation"
              className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-[#006c49]"
            />
          </div>
        </div>
      </div>

      {/* Clinical Stem Textarea */}
      <div>
        <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
          Clinical Vignette / Question Stem <span className="text-[#006c49]">*</span>
        </label>
        <textarea
          rows={6}
          value={clinicalStem}
          onChange={(e) => setClinicalStem(e.target.value)}
          placeholder="Write the full clinical narrative, history, examination findings, and lead-in question..."
          className={`w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border ${
            errors.clinicalStem ? 'border-emerald-500 focus:ring-emerald-500' : 'border-slate-200 dark:border-slate-700 focus:ring-[#006c49]'
          } rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-hidden focus:ring-2 leading-relaxed transition-all font-sans`}
        />
        {errors.clinicalStem && (
          <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" /> {errors.clinicalStem}
          </p>
        )}
      </div>

      {/* Image / Attachment Attachment */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
          <ImageIcon className="w-4 h-4 text-slate-500" />
          Clinical Attachment / Media Image URL (Optional)
        </label>
        <input
          type="text"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          placeholder="https://example.com/clinical-images/ecg-atrial-fibrillation.png"
          className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-hidden focus:ring-2 focus:ring-[#006c49]"
        />
        {imageUrl && (
          <div className="mt-2 p-2 bg-slate-100 dark:bg-slate-800 rounded-lg inline-block">
            <p className="text-xs text-slate-500 mb-1">Image Preview:</p>
            {/* eslint-disable-next-html-loader */}
            <img
              src={imageUrl}
              alt="Clinical Attachment Preview"
              className="max-h-36 rounded-md object-contain border border-slate-300 dark:border-slate-700"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};
