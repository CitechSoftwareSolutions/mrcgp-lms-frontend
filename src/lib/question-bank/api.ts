import { Question, QuestionFilter, QuestionFormData } from './types';
import { API_BASE } from '@/lib/api';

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
      'NICE Guidelines (NG136 & NG28) state that for patients with Type 2 Diabetes Mellitus of any age or ethnic background, initial antihypertensive treatment should be an Angiotensin-Converting Enzyme (ACE) inhibitor or an Angiotensin II Receptor Blocker (ARB) if ACE-i is not tolerated.',
    keyLearningPoints: [
      'First-line antihypertensive in T2DM is ACEi or ARB regardless of age/ethnicity.',
      'Check renal function (U&Es) and potassium before and 1-2 weeks after starting ACE inhibitors.',
    ],
    guidelineReferences: [
      {
        id: 'ref_1',
        title: 'NICE NG28: Type 2 diabetes in adults: management',
        url: 'https://www.nice.org.uk/guidance/ng28',
        organization: 'NICE',
      },
    ],
    tags: ['Hypertension', 'Diabetes', 'NICE Guidelines'],
    author: 'Dr. Sarah Jenkins MRCGP',
    createdAt: '2026-08-15T10:00:00.000Z',
    updatedAt: '2026-08-20T14:30:00.000Z',
  },
];

export async function fetchQuestionsFromApi(courseId: number = 1): Promise<Question[]> {
  try {
    const res = await fetch(`${API_BASE}/courses/${courseId}/question-bank`);
    const json = await res.json();
    if (res.ok && json.success && Array.isArray(json.data) && json.data.length > 0) {
      return json.data.map((q: any) => normalizeApiQuestion(q));
    }
  } catch (err) {
    console.warn('Backend API fetch failed, falling back to localStorage:', err);
  }
  return getQuestions();
}

function normalizeApiQuestion(q: any): Question {
  return {
    id: String(q.question_id || q.id),
    title: q.title || q.question_text?.substring(0, 60) || `Question #${q.question_id}`,
    type: (q.question_type || q.type || 'sba').toLowerCase(),
    clinicalStem: q.question_text || q.clinicalStem || '',
    options: (q.options || []).map((opt: any, idx: number) => ({
      id: String(opt.option_id || opt.id || idx),
      label: opt.label || String.fromCharCode(65 + idx),
      text: opt.option_text || opt.text || '',
      isCorrect: !!(opt.is_correct || opt.isCorrect),
      explanation: opt.explanation || '',
    })),
    categoryId: q.category || 'cat_general',
    subtopic: q.subtopic || 'General Practice',
    difficulty: q.difficulty || 'medium',
    examTarget: 'mrcgp_akt',
    status: q.status === 'ACTIVE' || q.status === 'published' ? 'published' : 'draft',
    points: q.marks || q.points || 1,
    negativePoints: 0,
    explanation: q.explanation || 'Refer to NICE Guidelines for management steps.',
    keyLearningPoints: q.keyLearningPoints || ['Review clinical guidelines before prescribing.'],
    guidelineReferences: q.guidelineReferences || [
      { id: 'ref_default', title: 'NICE Clinical Guidelines', organization: 'NICE' }
    ],
    tags: q.tags || ['General Practice', 'MRCGP'],
    author: 'Dr. Sarah Jenkins MRCGP',
    createdAt: q.created_at || new Date().toISOString(),
    updatedAt: q.updated_at || new Date().toISOString(),
  };
}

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

export async function deleteQuestionApi(id: string): Promise<void> {
  try {
    const numId = Number(id);
    if (!isNaN(numId)) {
      await fetch(`${API_BASE}/question-bank/${numId}`, { method: 'DELETE' });
    }
  } catch (e) {
    console.warn('Failed to delete question via API, updating local cache:', e);
  }
  deleteQuestion(id);
}

export function deleteQuestion(id: string): void {
  const questions = getQuestions();
  const filtered = questions.filter((q) => q.id !== id);
  saveQuestions(filtered);
}

export async function createQuestionApi(formData: QuestionFormData, courseId: number = 1): Promise<Question> {
  try {
    const res = await fetch(`${API_BASE}/courses/${courseId}/question-bank`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question_text: formData.clinicalStem || formData.title,
        question_type: formData.type === 'sba' ? 'mcq' : formData.type,
        marks: formData.points || 1,
        created_by: 1,
        options: formData.options.map((opt) => ({
          option_text: opt.text,
          is_correct: opt.isCorrect,
        })),
      }),
    });
    const json = await res.json();
    if (res.ok && json.success && json.data) {
      return normalizeApiQuestion(json.data);
    }
  } catch (err) {
    console.warn('API question creation failed, saving to localStorage:', err);
  }
  return createQuestion(formData);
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

export function filterQuestions(questions: Question[], filter: QuestionFilter): Question[] {
  return questions.filter((q) => {
    if (filter.searchQuery && filter.searchQuery.trim()) {
      const qText = `${q.title} ${q.clinicalStem} ${q.tags?.join(' ')} ${q.author}`.toLowerCase();
      if (!qText.includes(filter.searchQuery.toLowerCase().trim())) {
        return false;
      }
    }
    if (filter.type && filter.type !== 'all' && q.type !== filter.type) {
      return false;
    }
    if (filter.categoryId && filter.categoryId !== 'all' && q.categoryId !== filter.categoryId) {
      return false;
    }
    if (filter.difficulty && filter.difficulty !== 'all' && q.difficulty !== filter.difficulty) {
      return false;
    }
    if (filter.status && filter.status !== 'all' && q.status !== filter.status) {
      return false;
    }
    if (filter.examTarget && filter.examTarget !== 'all' && q.examTarget !== filter.examTarget) {
      return false;
    }
    return true;
  });
}
