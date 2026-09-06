import { QuestionCategory, QuestionFormData } from './types';

export const CATEGORIES: QuestionCategory[] = [
  {
    id: 'cat_cardio',
    name: 'Cardiorespiratory & Vascular',
    code: 'CARD',
    description: 'Hypertension, Ischaemic Heart Disease, Heart Failure, Asthma, COPD, Pulmonary Embolism',
    subtopics: [
      'Hypertension & NICE NG136',
      'Heart Failure & Valve Disease',
      'Ischaemic Heart Disease & Angina',
      'Asthma & BTS/SIGN Guidelines',
      'COPD & Pulmonary Rehabilitation',
      'Arrhythmias & Atrial Fibrillation',
    ],
  },
  {
    id: 'cat_endo',
    name: 'Metabolic & Endocrinology',
    code: 'ENDO',
    description: 'Type 1 & 2 Diabetes, Thyroid disorders, Adrenal dysfunction, Osteoporosis',
    subtopics: [
      'Type 2 Diabetes & NICE NG28',
      'Hypothyroidism & Hyperthyroidism',
      'Calcium & Bone Metabolism',
      'Adrenal Insufficiency & Cushing Syndrome',
      'Dyslipidaemia & CVD Risk Assessment',
    ],
  },
  {
    id: 'cat_gastro',
    name: 'Gastroenterology & Hepatology',
    code: 'GASTRO',
    description: 'IBS, Inflammatory Bowel Disease, Dyspepsia, Liver disease, Coeliac disease',
    subtopics: [
      'Gastro-oesophageal Reflux & Dyspepsia',
      'Inflammatory Bowel Disease (Crohn/UC)',
      'Irritable Bowel Syndrome & Red Flags',
      'Coeliac Disease & Malabsorption',
      'Liver Function Tests & Fatty Liver',
    ],
  },
  {
    id: 'cat_women_child',
    name: 'Women & Children Health',
    code: 'WCH',
    description: 'Obstetrics, Gynaecology, Paediatric milestones, Immunisations, Contraception',
    subtopics: [
      'Contraception & UKMEC Guidelines',
      'Menopause & HRT Prescribing',
      'Paediatric Fever & Red Flags',
      'Antenatal Care & Pre-eclampsia',
      'Paediatric Developmental Milestones',
    ],
  },
  {
    id: 'cat_ebm_stats',
    name: 'Clinical Sciences, EBM & Statistics',
    code: 'STATS',
    description: 'Sensitivity, Specificity, NNT, Study Designs, Biostatistics, Audit cycle',
    subtopics: [
      'Diagnostic Test Accuracy (Sensitivity/Specificity)',
      'Number Needed to Treat (NNT) & NNH',
      'Study Designs (RCT, Cohort, Case-Control)',
      'Screening Criteria (Wilson & Jungner)',
      'Odds Ratio & Relative Risk Calculation',
    ],
  },
  {
    id: 'cat_ethics_gov',
    name: 'Ethics, Law & Practice Governance',
    code: 'ETHICS',
    description: 'GMC Good Medical Practice, Capacity, Prescribing safety, DVLA rules',
    subtopics: [
      'Mental Capacity Act & Gillick Competence',
      'DVLA Medical Guidance & Driving Fitness',
      'GMC Confidentiality & Data Protection',
      'Controlled Drug Prescribing Safety',
      'Significant Event Analysis (SEA)',
    ],
  },
  {
    id: 'cat_mental',
    name: 'Mental Health & Psychiatry',
    code: 'MENTAL',
    description: 'Depression, Anxiety, Psychosis, Dementia, Substance misuse',
    subtopics: [
      'Depression & PHQ-9 Management',
      'Anxiety Disorders & GAD-7',
      'Dementia Diagnosis & Cognitive Screening',
      'Bipolar Disorder & Antipsychotics',
      'Substance Misuse & Alcohol Withdrawal',
    ],
  },
  {
    id: 'cat_derma_ent',
    name: 'Dermatology & ENT / Ophthalmology',
    code: 'DERM',
    description: 'Eczema, Psoriasis, Skin Cancers, Otitis, Red Eye, Hearing loss',
    subtopics: [
      'Melanoma & 2-Week-Wait Skin Lesions',
      'Eczema & Topical Corticosteroid Potency',
      'Red Eye & Acute Glaucoma Recognition',
      'Otitis Media & Antibiotic Stewardship',
      'Psoriasis & Systemic Therapies',
    ],
  },
];

export const QUESTION_TYPES = [
  {
    id: 'sba',
    name: 'Single Best Answer (SBA)',
    shortName: 'SBA',
    description: '5 options (A-E) with 1 single best correct answer. Standard MRCGP AKT format.',
    badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    icon: 'CheckCircle2',
  },
  {
    id: 'emq',
    name: 'Extended Matching Question (EMQ)',
    shortName: 'EMQ',
    description: 'Theme lead-in with 8-12 options and multiple clinical scenario stems.',
    badgeColor: 'bg-emerald-50 text-[#006c49] dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
    icon: 'ListFilter',
  },
  {
    id: 'essay',
    name: 'Long Answer / Clinical Essay',
    description: 'Extended open-ended clinical scenario, comprehensive management plan, or case discussion.',
    shortName: 'Essay / Long Ans',
    badgeColor: 'bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-300 border-teal-200 dark:border-teal-800',
    icon: 'FileText',
  },
  {
    id: 'short_answer',
    name: 'Short Answer / Fill in Blank',
    shortName: 'Short Ans',
    description: 'Free text entry matching exact keywords or accepted variations (e.g. calculation, drug dose).',
    badgeColor: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    icon: 'Text',
  },
  {
    id: 'mcq',
    name: 'Multiple Choice (MCQ)',
    shortName: 'MCQ',
    description: 'Multiple selection options where more than one choice can be marked correct.',
    badgeColor: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
    icon: 'ListChecks',
  },
  {
    id: 'true_false',
    name: 'True / False Statements',
    shortName: 'T/F',
    description: 'Series of statements evaluated as True or False.',
    badgeColor: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    icon: 'ToggleLeft',
  },
] as const;

export const DIFFICULTY_LEVELS = [
  { id: 'easy', name: 'Easy (Foundational)', color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' },
  { id: 'medium', name: 'Medium (Standard AKT)', color: 'bg-emerald-100 text-[#006c49] dark:bg-emerald-900/60 dark:text-emerald-300' },
  { id: 'hard', name: 'Hard (Challenging)', color: 'bg-emerald-200 text-emerald-900 dark:bg-emerald-800/60 dark:text-emerald-200' },
  { id: 'expert', name: 'Expert (High-Yield / Edge Case)', color: 'bg-[#006c49] text-white dark:bg-[#005a3c] dark:text-emerald-100' },
] as const;

export const EXAM_TARGETS = [
  { id: 'mrcgp_akt', name: 'MRCGP AKT (Applied Knowledge Test)', badge: 'AKT' },
  { id: 'mrcgp_sca', name: 'MRCGP SCA (Simulated Consultation)', badge: 'SCA' },
  { id: 'plab1', name: 'PLAB 1 / UKMLA', badge: 'UKMLA' },
  { id: 'general_practice', name: 'GP Trainee Continuous Prep', badge: 'GP' },
] as const;

export const STATUS_OPTIONS = [
  { id: 'draft', name: 'Draft', color: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
  { id: 'under_review', name: 'Under Review', color: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200' },
  { id: 'published', name: 'Published', color: 'bg-emerald-100 text-[#006c49] dark:bg-emerald-950 dark:text-emerald-300 font-bold' },
  { id: 'archived', name: 'Archived', color: 'bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400' },
] as const;

export const DEFAULT_QUESTION_FORM: QuestionFormData = {
  title: '',
  type: 'sba',
  clinicalStem: '',
  patientDemographics: {
    age: 58,
    gender: 'Male',
    setting: 'General Practice Consultation',
  },
  imageUrl: '',
  options: [
    { id: 'opt_1', label: 'A', text: '', isCorrect: true, explanation: '' },
    { id: 'opt_2', label: 'B', text: '', isCorrect: false, explanation: '' },
    { id: 'opt_3', label: 'C', text: '', isCorrect: false, explanation: '' },
    { id: 'opt_4', label: 'D', text: '', isCorrect: false, explanation: '' },
    { id: 'opt_5', label: 'E', text: '', isCorrect: false, explanation: '' },
  ],
  emqTheme: '',
  emqScenarios: [
    { id: 'emq_1', scenarioText: '', correctOptionId: 'opt_1', explanation: '' },
  ],
  acceptedShortAnswers: [''],
  isCaseSensitive: false,
  categoryId: 'cat_cardio',
  subtopic: 'Hypertension & NICE NG136',
  difficulty: 'medium',
  examTarget: 'mrcgp_akt',
  status: 'draft',
  points: 1,
  negativePoints: 0,
  explanation: '',
  keyLearningPoints: [''],
  guidelineReferences: [
    { id: 'ref_1', title: 'NICE NG136: Hypertension in adults: diagnosis and management', url: 'https://www.nice.org.uk/guidance/ng136', organization: 'NICE' },
  ],
  tags: ['Hypertension', 'Primary Care', 'Prescribing'],
  author: 'Dr. Admin Reviewer',
};
