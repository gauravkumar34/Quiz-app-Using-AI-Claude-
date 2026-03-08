import { Injectable, signal, computed } from '@angular/core';
import { Observable, of, delay } from 'rxjs';

import { Quiz, QuizSession, QuizResult, CategoryCard, QuizCategory } from '../models/quiz.model';
import { Question, UserAnswer } from '../models/question.model';
import { StorageService } from './storage.service';
import { MOCK_QUIZZES, MOCK_QUESTIONS, CATEGORY_META } from '../mock-data/quizzes';

// ─── Storage keys ────────────────────────────────────────────────────────────
const STORAGE_KEYS = {
  HISTORY: 'quiz_history',
  ACTIVE_SESSION: 'active_session',
} as const;

// ─── Rank calculator ─────────────────────────────────────────────────────────
function calculateRank(percentage: number): QuizResult['rank'] {
  if (percentage >= 95) return 'S';
  if (percentage >= 80) return 'A';
  if (percentage >= 65) return 'B';
  if (percentage >= 50) return 'C';
  if (percentage >= 35) return 'D';
  return 'F';
}

@Injectable({ providedIn: 'root' })
export class QuizService {

  // ── Reactive State (Angular 19 Signals) ──────────────────────────────────
  private _activeSession = signal<QuizSession | null>(null);
  private _currentQuestionIndex = signal<number>(0);
  private _history = signal<QuizSession[]>([]);
  private _timerExpired = signal<boolean>(false);

  readonly activeSession = this._activeSession.asReadonly();
  readonly currentQuestionIndex = this._currentQuestionIndex.asReadonly();
  readonly history = this._history.asReadonly();
  readonly timerExpired = this._timerExpired.asReadonly();

  /** Derived: total sessions played */
  readonly totalPlayed = computed(() => this._history().length);

  /** Derived: overall average score */
  readonly overallAverage = computed(() => {
    const sessions = this._history();
    if (!sessions.length) return 0;
    const sum = sessions.reduce((acc, s) => acc + s.percentage, 0);
    return Math.round(sum / sessions.length);
  });

  constructor(private storage: StorageService) {
    // Rehydrate history and any active session from localStorage
    this._history.set(this.storage.get<QuizSession[]>(STORAGE_KEYS.HISTORY, []));
    const saved = this.storage.get<QuizSession | null>(STORAGE_KEYS.ACTIVE_SESSION, null);
    if (saved?.status === 'in-progress') {
      this._activeSession.set(saved);
    }
  }

  // ── Mock API: Quiz Catalogue ───────────────────────────────────────────────

  /** Simulates an HTTP call — returns all quizzes with artificial latency */
  getQuizzes(): Observable<Quiz[]> {
    return of(MOCK_QUIZZES).pipe(delay(300));
  }

  /** Returns quizzes filtered by category */
  getQuizzesByCategory(category: QuizCategory): Observable<Quiz[]> {
    return of(MOCK_QUIZZES.filter(q => q.category === category)).pipe(delay(200));
  }

  /** Returns a single quiz by id */
  getQuizById(id: string): Observable<Quiz | undefined> {
    return of(MOCK_QUIZZES.find(q => q.id === id)).pipe(delay(150));
  }

  /** Returns questions for a quiz */
  getQuestions(quizId: string): Observable<Question[]> {
    return of(MOCK_QUESTIONS[quizId] ?? []).pipe(delay(250));
  }

  // ── Category helpers ──────────────────────────────────────────────────────

  getCategoryCards(): CategoryCard[] {
    const categories = Object.keys(CATEGORY_META) as QuizCategory[];
    return categories.map(cat => ({
      category: cat,
      label: CATEGORY_META[cat].label,
      icon: CATEGORY_META[cat].icon,
      color: CATEGORY_META[cat].color,
      accentColor: CATEGORY_META[cat].accentColor,
      description: CATEGORY_META[cat].description,
      quizCount: MOCK_QUIZZES.filter(q => q.category === cat).length,
    }));
  }

  // ── Session Management ────────────────────────────────────────────────────

  /** Start a new quiz session */
  startSession(quiz: Quiz): QuizSession {
    const session: QuizSession = {
      sessionId: crypto.randomUUID(),
      quizId: quiz.id,
      quizTitle: quiz.title,
      quizCategory: quiz.category,
      startedAt: new Date().toISOString(),
      answers: [],
      score: 0,
      totalPoints: 0,
      percentage: 0,
      timeTaken: 0,
      status: 'in-progress',
    };

    this._activeSession.set(session);
    this._currentQuestionIndex.set(0);
    this._timerExpired.set(false);
    this.storage.set(STORAGE_KEYS.ACTIVE_SESSION, session);
    return session;
  }

  /** Record the user's answer for the current question */
  submitAnswer(answer: UserAnswer): void {
    const session = this._activeSession();
    if (!session) return;

    const updated: QuizSession = {
      ...session,
      answers: [...session.answers, answer],
    };

    this._activeSession.set(updated);
    this.storage.set(STORAGE_KEYS.ACTIVE_SESSION, updated);
  }

  /** Move to the next question */
  nextQuestion(): void {
    this._currentQuestionIndex.update(i => i + 1);
    this._timerExpired.set(false);
  }

  /** Mark the timer as expired for the current question */
  onTimerExpired(): void {
    this._timerExpired.set(true);
  }

  /** Complete the session, compute score, persist to history */
  completeSession(quiz: Quiz, questions: Question[]): QuizResult {
    const session = this._activeSession()!;
    const endTime = new Date();
    const startTime = new Date(session.startedAt);
    const totalSeconds = Math.round((endTime.getTime() - startTime.getTime()) / 1000);

    // Calculate score
    const maxPoints = questions.reduce((sum, q) => sum + q.points, 0);
    let earned = 0;
    let correct = 0;

    session.answers.forEach(ans => {
      if (ans.isCorrect) {
        const q = questions.find(q => q.id === ans.questionId);
        earned += q?.points ?? 0;
        correct++;
      }
    });

    const skipped = questions.length - session.answers.length;
    const wrong = session.answers.length - correct;
    const percentage = maxPoints > 0 ? Math.round((earned / maxPoints) * 100) : 0;

    const completed: QuizSession = {
      ...session,
      completedAt: endTime.toISOString(),
      score: earned,
      totalPoints: maxPoints,
      percentage,
      timeTaken: totalSeconds,
      status: 'completed',
    };

    // Persist
    const history = [completed, ...this._history()];
    this._history.set(history);
    this.storage.set(STORAGE_KEYS.HISTORY, history);
    this.storage.remove(STORAGE_KEYS.ACTIVE_SESSION);
    this._activeSession.set(null);

    return {
      session: completed,
      quiz,
      correctAnswers: correct,
      wrongAnswers: wrong,
      skipped,
      rank: calculateRank(percentage),
    };
  }

  /** Abandon current in-progress session */
  abandonSession(): void {
    const session = this._activeSession();
    if (!session) return;

    const abandoned: QuizSession = { ...session, status: 'abandoned', completedAt: new Date().toISOString() };
    const history = [abandoned, ...this._history()];
    this._history.set(history);
    this.storage.set(STORAGE_KEYS.HISTORY, history);
    this.storage.remove(STORAGE_KEYS.ACTIVE_SESSION);
    this._activeSession.set(null);
    this._currentQuestionIndex.set(0);
  }

  // ── History helpers ───────────────────────────────────────────────────────

  getResultById(sessionId: string): QuizSession | undefined {
    return this._history().find(s => s.sessionId === sessionId);
  }

  clearHistory(): void {
    this._history.set([]);
    this.storage.remove(STORAGE_KEYS.HISTORY);
  }

  getRecentSessions(limit = 5): QuizSession[] {
    return this._history().slice(0, limit);
  }

  getCategoryStats() {
    const sessions = this._history().filter(s => s.status === 'completed');
    const map = new Map<QuizCategory, { total: number; sum: number; best: number }>();

    sessions.forEach(s => {
      const existing = map.get(s.quizCategory) ?? { total: 0, sum: 0, best: 0 };
      map.set(s.quizCategory, {
        total: existing.total + 1,
        sum: existing.sum + s.percentage,
        best: Math.max(existing.best, s.percentage),
      });
    });

    return Array.from(map.entries()).map(([category, stats]) => ({
      category,
      totalAttempts: stats.total,
      averageScore: Math.round(stats.sum / stats.total),
      bestScore: stats.best,
    }));
  }
}
