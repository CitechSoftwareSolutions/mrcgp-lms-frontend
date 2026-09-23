export type QuestionType = 'sba' | 'emq' | 'mcq' | 'short_answer' | 'essay' | 'true_false';

export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'expert';

export type ExamTarget = 'mrcgp_akt' | 'mrcgp_sca' | 'plab1' | 'general_practice';

export type QuestionStatus = 'draft' | 'under_review' | 'published' | 'archived';

export interface QuestionOption {
  id: string;
  label: string; // e.g. "A", "B", "C", "D", "E"
  text: string;
  isCorrect: boolean;
  explanation?: string;
}

export interface EMQScenario {
  id: string;
  scenarioText: string;
  correctOptionId: string;
  explanation?: string;
}

export interface GuidelineReference {
  id: string;
  title: string;
  url?: string;
  organization: string; // e.g. "NICE", "BNF", "RCGP", "SIGN"
}

export interface QuestionCategory {
  id: string;
  name: string;
  code: string;
  description?: string;
  subtopics: string[];
}

export interface PatientDemographics {
  age?: number;
  gender?: 'Male' | 'Female' | 'Other';
  setting?: string; // e.g. "General Practice", "A&E", "Outpatients"
}

export interface Question {
  id: string;
  title: string;
  type: QuestionType;
  clinicalStem: string;
  patientDemographics?: PatientDemographics;
  imageUrl?: string;
  options: QuestionOption[];
  emqTheme?: string;
  emqScenarios?: EMQScenario[];
  acceptedShortAnswers?: string[];
  isCaseSensitive?: boolean;
  categoryId: string;
  subtopic: string;
  difficulty: DifficultyLevel;
  examTarget: ExamTarget;
  status: QuestionStatus;
  points: number;
  negativePoints: number;
  explanation: string;
  keyLearningPoints: string[];
  guidelineReferences: GuidelineReference[];
  tags: string[];
  author: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuestionFormData extends Omit<Question, 'id' | 'createdAt' | 'updatedAt'> {
  id?: string;
}

export interface ValidationError {
  [key: string]: string;
}

export interface QuestionFilter {
  searchQuery?: string;
  type?: QuestionType | 'all';
  categoryId?: string | 'all';
  difficulty?: DifficultyLevel | 'all';
  status?: QuestionStatus | 'all';
  examTarget?: ExamTarget | 'all';
}
