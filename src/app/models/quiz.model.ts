import { DifficultyLevel, UserAnswer } from './question.model';

export type QuizCategory =
  | 'science'
  | 'history'
  | 'technology'
  | 'sports'
  | 'geography'
  | 'pop-culture'
  | 'mathematics'
  | 'literature';

export interface Quiz {
  id: string;
  title: string;
  description: string;
  category: QuizCategory;
  difficulty: DifficultyLevel;
  timeLimit: number;       // seconds per question
  totalQuestions: number;
  thumbnailIcon: string;   // emoji or icon identifier
  tags: string[];
  createdAt: string;
  isNew?: boolean;
  isFeatured?: boolean;
}

export interface QuizSession {
  sessionId: string;
  quizId: string;
  quizTitle: string;
  quizCategory: QuizCategory;
  startedAt: string;
  completedAt?: string;
  answers: UserAnswer[];
  score: number;
  totalPoints: number;
  percentage: number;
  timeTaken: number;       // total seconds
  status: 'in-progress' | 'completed' | 'abandoned';
}

export interface QuizResult {
  session: QuizSession;
  quiz: Quiz;
  correctAnswers: number;
  wrongAnswers: number;
  skipped: number;
  rank: 'S' | 'A' | 'B' | 'C' | 'D' | 'F';
}

export interface CategoryStats {
  category: QuizCategory;
  totalAttempts: number;
  averageScore: number;
  bestScore: number;
}

export interface CategoryCard {
  category: QuizCategory;
  label: string;
  icon: string;
  color: string;
  accentColor: string;
  quizCount: number;
  description: string;
}
