import { Question, QuestionFilter, QuestionFormData } from './types';

const STORAGE_KEY = 'mrcgp_lms_questions_v1';

export const INITIAL_SEED_QUESTIONS: Question[] = [
  {
    id: 'q_001',
    title: 'First-line Antihypertensive in Type 2 Diabetes Mellitus',
    type: 'sba',
    clinicalStem:
      'A 58-year-old male with a 4-year history of Type 2 Diabetes Mellitus attends for routine annual review. Clinic blood pressure measurement is 146/92 mmHg. Ambulatory Blood Pressure Monitoring (ABPM) average daytime reading is 142/88 mmHg. Urinary albumin-to-creatinine ratio (ACR) is normal at 1.8 mg/mmol, and serum creatinine is 82 μmol/L (eGFR >90 mL/min/1.73m²). According to NICE NG28/NG136 guidelines, which of the following is the most appropriate first-line pharmacological treatment for his hypertension?',
    patientDemographics: {
      age: 58,
      gender: 'Male',
      setting: 'General Practice Annual Review',
    },
    options: [
      {
        id: 'opt_1a',
        label: 'A',
        text: 'ACE Inhibitor (e.g., Ramipril 2.5 mg daily)',
        isCorrect: true,
        explanation: 'Correct. NICE NG28 & NG136 recommend an ACE inhibitor or ARB as first-line antihypertensive therapy for adults with Type 2 Diabetes regardless of age or ethnicity.',
      },
      {
        id: 'opt_1b',
        label: 'B',
        text: 'Calcium Channel Blocker (e.g., Amlodipine 5 mg daily)',
        isCorrect: false,
        explanation: 'Incorrect. Amlodipine is first-line for patients over 55 or of Black African/Afro-Caribbean origin who DO NOT have type 2 diabetes.',
      },
      {
        id: 'opt_1c',
        label: 'C',
        text: 'Thiazide-like Diuretic (e.g., Indapamide 1.5 mg MR daily)',
        isCorrect: false,
        explanation: 'Incorrect. Indapamide is step 3 or alternative step 2 therapy when ACE-i/ARB and CCB are not tolerated.',
      },
      {
        id: 'opt_1d',
        label: 'D',
        text: 'Beta-Blocker (e.g., Bisoprolol 2.5 mg daily)',
        isCorrect: false,
        explanation: 'Incorrect. Beta-blockers are no longer routine first-line for uncomplicated hypertension.',
      },
      {
        id: 'opt_1e',
        label: 'E',
        text: 'Alpha-Blocker (e.g., Doxazosin 1 mg daily)',
        isCorrect: false,
        explanation: 'Incorrect. Doxazosin is reserved for step 4 resistant hypertension.',
      },
    ],
    categoryId: 'cat_endo',
    subtopic: 'Type 2 Diabetes & NICE NG28',
    difficulty: 'medium',
    examTarget: 'mrcgp_akt',
    status: 'published',
    points: 1,
    negativePoints: 0,
    explanation:
      'NICE Guidelines (NG136 & NG28) state that for patients with Type 2 Diabetes Mellitus of any age or ethnic background, initial antihypertensive treatment should be an Angiotensin-Converting Enzyme (ACE) inhibitor or an Angiotensin II Receptor Blocker (ARB) if ACE-i is not tolerated (e.g. due to cough). ACE inhibitors offer reno-protective benefits in diabetic nephropathy.',
    keyLearningPoints: [
      'First-line antihypertensive in T2DM is ACEi or ARB regardless of age/ethnicity.',
      'Check renal function (U&Es) and potassium before and 1-2 weeks after starting ACE inhibitors.',
      'Target clinic BP for adults with T2DM without end-organ damage is <140/90 mmHg (<135/85 mmHg for ABPM).',
    ],
    guidelineReferences: [
      {
        id: 'ref_1',
        title: 'NICE NG28: Type 2 diabetes in adults: management',
        url: 'https://www.nice.org.uk/guidance/ng28',
        organization: 'NICE',
      },
      {
        id: 'ref_2',
        title: 'NICE NG136: Hypertension in adults: diagnosis and management',
        url: 'https://www.nice.org.uk/guidance/ng136',
        organization: 'NICE',
      },
    ],
    tags: ['Hypertension', 'Diabetes', 'NICE Guidelines', 'Prescribing'],
    author: 'Dr. Sarah Jenkins MRCGP',
    createdAt: '2026-08-15T10:00:00.000Z',
    updatedAt: '2026-08-20T14:30:00.000Z',
  },
  {
    id: 'q_002',
    title: 'Acute Management of Breathlessness in Primary Care',
    type: 'emq',
    clinicalStem:
      'Select the most appropriate initial management option from the list below for each patient presenting with acute dyspnoea in general practice. Each option may be used once, more than once, or not at all.',
    emqTheme: 'Management Options for Acute Breathlessness in Primary Care',
    options: [
      { id: 'opt_2a', label: 'A', text: 'Oral Prednisolone 40mg daily for 5 days & SABA inhaler', isCorrect: false },
      { id: 'opt_2b', label: 'B', text: 'Urgent 999 Ambulance Transfer to Hospital Emergency Department', isCorrect: false },
      { id: 'opt_2c', label: 'C', text: 'Sublingual Glyceryl Trinitrate (GTN) & High-dose Furosemide', isCorrect: false },
      { id: 'opt_2d', label: 'D', text: 'Immediate Amoxicillin 500mg TDS for 5 days', isCorrect: false },
      { id: 'opt_2e', label: 'E', text: 'DOAC (Apixaban) & Wells Score Calculation', isCorrect: false },
      { id: 'opt_2f', label: 'F', text: 'Low Dose Oral Morphine & Anxiolytic Support', isCorrect: false },
    ],
    emqScenarios: [
      {
        id: 'scen_1',
        scenarioText:
          'A 24-year-old woman with known asthma presents with increased wheeze and cough. Peak Expiratory Flow Rate (PEFR) is 65% of her predicted best value. Respiratory rate is 20/min, oxygen saturation is 97% on room air, and she can complete full sentences in one breath.',
        correctOptionId: 'opt_2a',
        explanation: 'Moderate asthma exacerbation (PEFR 50-75% predicted, RR <25, pulse <110). Managed in primary care with high dose SABA and 5-day course of oral Prednisolone 40mg.',
      },
      {
        id: 'scen_2',
        scenarioText:
          'A 62-year-old male presenting with sudden onset right-sided pleuritic chest pain and shortness of breath following a 10-hour flight yesterday. PEFR is normal. Pulse rate is 118 bpm, blood pressure is 100/65 mmHg, and oxygen saturation is 91% on room air. Hemoptysis noted.',
        correctOptionId: 'opt_2b',
        explanation: 'High probability Pulmonary Embolism with hypoxia and tachycardia. Requires emergency 999 transfer to A&E for immediate CTPA and resuscitation.',
      },
      {
        id: 'scen_3',
        scenarioText:
          'A 76-year-old female with ischaemic cardiomyopathy presenting with worsening dyspnoea on lying flat (orthopnoea), bilateral lower limb edema, and lung crepitations halfway up both lung fields. BP 164/98 mmHg, HR 92 bpm.',
        correctOptionId: 'opt_2c',
        explanation: 'Acute Decompensated Heart Failure (Pulmonary Edema). Initial treatment includes loop diuretics (furosemide) and nitrates to reduce pre-load.',
      },
    ],
    categoryId: 'cat_cardio',
    subtopic: 'Asthma & BTS/SIGN Guidelines',
    difficulty: 'hard',
    examTarget: 'mrcgp_akt',
    status: 'published',
    points: 3,
    negativePoints: 0,
    explanation:
      'Distinguishing acute respiratory emergencies in general practice requires rapid risk stratification based on clinical physiological parameters (BTS/SIGN Asthma guidelines, NICE Pulmonary Embolism guidelines, and NICE Heart Failure guidelines).',
    keyLearningPoints: [
      'Moderate asthma PEFR is 50-75% best; acute severe PEFR is 33-50%; life-threatening PEFR <33%.',
      'High-risk PE signs (hypoxia, tachycardia, hypotension) necessitate urgent emergency hospital admission.',
    ],
    guidelineReferences: [
      {
        id: 'ref_3',
        title: 'BTS/SIGN British Guideline on the Management of Asthma (2019/2023 update)',
        url: 'https://www.brit-thoracic.org.uk',
        organization: 'BTS/SIGN',
      },
    ],
    tags: ['Respiratory', 'Emergency', 'BTS Guidelines', 'EMQ'],
    author: 'Dr. Michael Chen FRCGP',
    createdAt: '2026-08-18T14:20:00.000Z',
    updatedAt: '2026-08-22T09:15:00.000Z',
  },
  {
    id: 'q_003',
    title: 'Target HbA1c in Type 2 Diabetes on Metformin Monotherapy',
    type: 'short_answer',
    clinicalStem:
      'According to NICE NG28 guidelines, what is the standard target HbA1c level (in mmol/mol) for an adult with Type 2 Diabetes Mellitus whose diabetes is managed by lifestyle advice and Metformin monotherapy, without hypoglycaemia-inducing medication?',
    acceptedShortAnswers: ['48', '48 mmol/mol', '48mmol/mol'],
    isCaseSensitive: false,
    options: [],
    categoryId: 'cat_endo',
    subtopic: 'Type 2 Diabetes & NICE NG28',
    difficulty: 'easy',
    examTarget: 'mrcgp_akt',
    status: 'published',
    points: 1,
    negativePoints: 0,
    explanation:
      'NICE NG28 recommends a target HbA1c of 48 mmol/mol (6.5%) for patients managed by lifestyle and diet, or lifestyle combined with a single antidiabetic drug that does not cause hypoglycaemia (e.g. Metformin, SGLT2 inhibitor, DPP-4 inhibitor, or Pioglitazone). If treatment includes a drug associated with hypoglycaemia (e.g. Sulfonylurea), the target is 53 mmol/mol (7.0%).',
    keyLearningPoints: [
      'Standard target HbA1c on non-hypo monotherapy: 48 mmol/mol.',
      'Target HbA1c when taking sulfonylureas or on dual therapy if initial target missed: 53 mmol/mol.',
    ],
    guidelineReferences: [
      {
        id: 'ref_4',
        title: 'NICE NG28: Type 2 diabetes in adults: target HbA1c levels',
        url: 'https://www.nice.org.uk/guidance/ng28/chapter/Recommendations#hba1c-targets',
        organization: 'NICE',
      },
    ],
    tags: ['Diabetes', 'HbA1c', 'NICE Guidelines'],
    author: 'Dr. Sarah Jenkins MRCGP',
    createdAt: '2026-08-22T11:00:00.000Z',
    updatedAt: '2026-08-24T16:45:00.000Z',
  },
];

export function getQuestions(): Question[] {
  if (typeof window === 'undefined') return INITIAL_SEED_QUESTIONS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_SEED_QUESTIONS));
      return INITIAL_SEED_QUESTIONS;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Error reading questions from localStorage', e);
    return INITIAL_SEED_QUESTIONS;
  }
}

export function saveQuestions(questions: Question[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(questions));
  } catch (e) {
    console.error('Error saving questions to localStorage', e);
  }
}

export function getQuestionById(id: string): Question | undefined {
  const questions = getQuestions();
  return questions.find((q) => q.id === id);
}

export function createQuestion(formData: QuestionFormData): Question {
  const questions = getQuestions();
  const newQuestion: Question = {
    ...formData,
    id: `q_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const updated = [newQuestion, ...questions];
  saveQuestions(updated);
  return newQuestion;
}

export function updateQuestion(id: string, formData: QuestionFormData): Question {
  const questions = getQuestions();
  const index = questions.findIndex((q) => q.id === id);
  if (index === -1) {
    throw new Error(`Question with id ${id} not found.`);
  }

  const updatedQuestion: Question = {
    ...questions[index],
    ...formData,
    id,
    updatedAt: new Date().toISOString(),
  };

  questions[index] = updatedQuestion;
  saveQuestions(questions);
  return updatedQuestion;
}

export function deleteQuestion(id: string): void {
  const questions = getQuestions();
  const filtered = questions.filter((q) => q.id !== id);
  saveQuestions(filtered);
}

export function filterQuestions(questions: Question[], filter: QuestionFilter): Question[] {
  return questions.filter((q) => {
    // Search query match
    if (filter.searchQuery && filter.searchQuery.trim()) {
      const qText = `${q.title} ${q.clinicalStem} ${q.tags.join(' ')} ${q.author}`.toLowerCase();
      if (!qText.includes(filter.searchQuery.toLowerCase().trim())) {
        return false;
      }
    }
    // Type match
    if (filter.type && filter.type !== 'all' && q.type !== filter.type) {
      return false;
    }
    // Category match
    if (filter.categoryId && filter.categoryId !== 'all' && q.categoryId !== filter.categoryId) {
      return false;
    }
    // Difficulty match
    if (filter.difficulty && filter.difficulty !== 'all' && q.difficulty !== filter.difficulty) {
      return false;
    }
    // Status match
    if (filter.status && filter.status !== 'all' && q.status !== filter.status) {
      return false;
    }
    // Exam target match
    if (filter.examTarget && filter.examTarget !== 'all' && q.examTarget !== filter.examTarget) {
      return false;
    }
    return true;
  });
}
