import {
  Component, OnInit, OnDestroy, signal, computed, effect
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';

import { QuizService } from '../../services/quiz.service';
import { Quiz } from '../../models/quiz.model';
import { Question, UserAnswer } from '../../models/question.model';

@Component({
  selector: 'app-quiz',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Loading -->
    <div *ngIf="isLoading()" class="loading">
      <div class="spinner"></div>
      <p>Loading quiz…</p>
    </div>

    <!-- Error -->
    <div *ngIf="!isLoading() && !quiz()" class="error-state">
      <span>😕</span><p>Quiz not found.</p>
      <button class="btn btn--primary" (click)="goHome()">Back to Home</button>
    </div>

    <!-- Pre-start screen -->
    <div *ngIf="!isLoading() && quiz() && !sessionStarted()" class="pre-start">
      <div class="pre-start__icon">{{ quiz()!.thumbnailIcon }}</div>
      <h1 class="pre-start__title">{{ quiz()!.title }}</h1>
      <p class="pre-start__desc">{{ quiz()!.description }}</p>
      <div class="pre-start__meta">
        <div class="meta-item">
          <span class="meta-item__label">Questions</span>
          <span class="meta-item__val">{{ questions().length }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-item__label">Time/Question</span>
          <span class="meta-item__val">{{ quiz()!.timeLimit }}s</span>
        </div>
        <div class="meta-item">
          <span class="meta-item__label">Difficulty</span>
          <span class="meta-item__val meta-item__val--{{ quiz()!.difficulty }}">{{ quiz()!.difficulty }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-item__label">Category</span>
          <span class="meta-item__val">{{ quiz()!.category }}</span>
        </div>
      </div>
      <button class="btn btn--primary btn--lg" (click)="startQuiz()">Start Quiz ⚡</button>
      <button class="btn btn--ghost" (click)="goHome()">← Back</button>
    </div>

    <!-- Active Quiz -->
    <div *ngIf="!isLoading() && sessionStarted() && currentQuestion()" class="quiz-layout">

      <!-- Progress bar -->
      <div class="quiz-header">
        <button class="abandon-btn" (click)="confirmAbandon()">✕ Quit</button>

        <div class="progress-section">
          <div class="progress-bar">
            <div class="progress-bar__fill" [style.width.%]="progressPercent()"></div>
          </div>
          <span class="progress-text">{{ quizService.currentQuestionIndex() + 1 }} / {{ questions().length }}</span>
        </div>

        <!-- Timer -->
        <div class="timer" [class.timer--warning]="timerValue() <= 5" [class.timer--critical]="timerValue() <= 2">
          <div class="timer__ring">
            <svg viewBox="0 0 40 40">
              <circle cx="20" cy="20" r="17" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="3"/>
              <circle
                cx="20" cy="20" r="17" fill="none"
                [attr.stroke]="timerValue() <= 5 ? '#f87171' : '#a78bfa'"
                stroke-width="3" stroke-linecap="round"
                stroke-dasharray="106.8"
                [attr.stroke-dashoffset]="timerDashOffset()"
                transform="rotate(-90 20 20)"
              />
            </svg>
            <span class="timer__val">{{ timerValue() }}</span>
          </div>
        </div>
      </div>

      <!-- Question card -->
      <div class="question-card" [class.question-card--answered]="selectedOption()">
        <div class="question-card__num">Question {{ quizService.currentQuestionIndex() + 1 }}</div>
        <h2 class="question-card__text">{{ currentQuestion()!.text }}</h2>

        <div class="options">
          <button
            *ngFor="let opt of currentQuestion()!.options; let i = index"
            class="option"
            [class.option--selected]="selectedOption() === opt.id"
            [class.option--correct]="answered() && opt.id === currentQuestion()!.correctOptionId"
            [class.option--wrong]="answered() && selectedOption() === opt.id && opt.id !== currentQuestion()!.correctOptionId"
            [disabled]="answered()"
            (click)="selectOption(opt.id)"
          >
            <span class="option__letter">{{ letters[i] }}</span>
            <span class="option__text">{{ opt.text }}</span>
            <span class="option__icon">
              {{ answered() && opt.id === currentQuestion()!.correctOptionId ? '✓'
               : answered() && selectedOption() === opt.id && opt.id !== currentQuestion()!.correctOptionId ? '✗'
               : '' }}
            </span>
          </button>
        </div>

        <!-- Explanation -->
        <div *ngIf="answered()" class="explanation">
          <strong>{{ isCorrect() ? '✅ Correct!' : '❌ Incorrect' }}</strong>
          <p>{{ currentQuestion()!.explanation }}</p>
        </div>
      </div>

      <!-- Next / Finish -->
      <div class="quiz-footer" *ngIf="answered()">
        <button
          class="btn btn--primary"
          (click)="nextQuestion()"
        >
          {{ isLastQuestion() ? 'See Results 🎉' : 'Next Question →' }}
        </button>
      </div>

    </div>
  `,
  styles: [`
    /* ── Loading / Error ── */
    .loading, .error-state {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 1rem; min-height: 60vh; color: rgba(255,255,255,0.5);
    }
    .spinner {
      width: 48px; height: 48px; border: 3px solid rgba(167,139,250,0.2);
      border-top-color: #a78bfa; border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .error-state span { font-size: 3rem; }

    /* ── Pre-start ── */
    .pre-start {
      max-width: 560px; margin: 3rem auto; text-align: center;
      display: flex; flex-direction: column; align-items: center; gap: 1.5rem;
    }
    .pre-start__icon { font-size: 4rem; }
    .pre-start__title {
      font-family: 'Space Mono', monospace;
      font-size: 2rem; font-weight: 700; color: #fff; margin: 0;
    }
    .pre-start__desc { color: rgba(255,255,255,0.5); margin: 0; line-height: 1.6; }
    .pre-start__meta {
      display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; width: 100%;
    }
    .meta-item {
      display: flex; flex-direction: column; gap: 0.3rem; align-items: center;
      padding: 1rem; border-radius: 12px;
      background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.07);
    }
    .meta-item__label { font-size: 0.75rem; color: rgba(255,255,255,0.4); text-transform: uppercase; letter-spacing: 0.05em; }
    .meta-item__val { font-size: 1.1rem; font-weight: 700; color: #fff; text-transform: capitalize; }
    .meta-item__val--easy   { color: #34d399; }
    .meta-item__val--medium { color: #fbbf24; }
    .meta-item__val--hard   { color: #f87171; }

    /* ── Buttons ── */
    .btn {
      padding: 0.75rem 2rem; border-radius: 12px; border: none; cursor: pointer;
      font-size: 1rem; font-weight: 600; transition: all 0.2s;
    }
    .btn--primary {
      background: linear-gradient(135deg, #7c3aed, #2563eb);
      color: #fff; box-shadow: 0 4px 20px rgba(124,58,237,0.4);
    }
    .btn--primary:hover { transform: translateY(-2px); box-shadow: 0 8px 32px rgba(124,58,237,0.5); }
    .btn--ghost { background: transparent; border: 1px solid rgba(255,255,255,0.15); color: rgba(255,255,255,0.6); }
    .btn--ghost:hover { color: #fff; border-color: rgba(255,255,255,0.3); }
    .btn--lg { padding: 1rem 3rem; font-size: 1.1rem; width: 100%; max-width: 320px; }

    /* ── Quiz Layout ── */
    .quiz-layout { max-width: 700px; margin: 0 auto; display: flex; flex-direction: column; gap: 1.5rem; }

    .quiz-header {
      display: flex; align-items: center; gap: 1rem;
    }
    .abandon-btn {
      padding: 0.4rem 0.8rem; border-radius: 8px; border: 1px solid rgba(248,113,113,0.3);
      background: rgba(248,113,113,0.08); color: #f87171; cursor: pointer;
      font-size: 0.8rem; font-weight: 600; transition: all 0.2s; flex-shrink: 0;
    }
    .abandon-btn:hover { background: rgba(248,113,113,0.15); }

    .progress-section { flex: 1; display: flex; flex-direction: column; gap: 0.4rem; }
    .progress-bar {
      height: 6px; border-radius: 3px; background: rgba(255,255,255,0.08); overflow: hidden;
    }
    .progress-bar__fill {
      height: 100%; border-radius: 3px;
      background: linear-gradient(90deg, #7c3aed, #38bdf8);
      transition: width 0.4s ease;
    }
    .progress-text { font-size: 0.8rem; color: rgba(255,255,255,0.4); align-self: flex-end; }

    /* ── Timer ── */
    .timer { flex-shrink: 0; }
    .timer__ring { position: relative; width: 56px; height: 56px; }
    .timer__ring svg { width: 100%; height: 100%; }
    .timer__ring circle { transition: stroke-dashoffset 1s linear, stroke 0.3s; }
    .timer__val {
      position: absolute; inset: 0;
      display: flex; align-items: center; justify-content: center;
      font-size: 1rem; font-weight: 700; color: #fff;
    }
    .timer--warning .timer__val { color: #fbbf24; }
    .timer--critical .timer__val { color: #f87171; animation: pulse 0.5s ease infinite alternate; }
    @keyframes pulse { from { transform: scale(1); } to { transform: scale(1.2); } }

    /* ── Question Card ── */
    .question-card {
      padding: 2rem; border-radius: 20px;
      background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08);
      display: flex; flex-direction: column; gap: 1.5rem;
    }
    .question-card--answered { border-color: rgba(167,139,250,0.2); }
    .question-card__num { font-size: 0.8rem; color: #a78bfa; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; }
    .question-card__text { font-size: 1.25rem; font-weight: 600; color: #fff; margin: 0; line-height: 1.5; }

    /* ── Options ── */
    .options { display: flex; flex-direction: column; gap: 0.75rem; }
    .option {
      display: flex; align-items: center; gap: 1rem;
      padding: 1rem 1.25rem; border-radius: 12px; cursor: pointer;
      background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08);
      text-align: left; color: rgba(255,255,255,0.8);
      transition: all 0.2s;
    }
    .option:hover:not(:disabled) { border-color: #a78bfa; background: rgba(167,139,250,0.08); color: #fff; }
    .option:disabled { cursor: default; }
    .option--selected { border-color: #a78bfa; background: rgba(167,139,250,0.12); color: #fff; }
    .option--correct  { border-color: #34d399 !important; background: rgba(52,211,153,0.12) !important; color: #fff !important; }
    .option--wrong    { border-color: #f87171 !important; background: rgba(248,113,113,0.12) !important; }

    .option__letter {
      width: 28px; height: 28px; border-radius: 8px;
      background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1);
      display: flex; align-items: center; justify-content: center;
      font-size: 0.8rem; font-weight: 700; flex-shrink: 0;
    }
    .option__text  { flex: 1; font-size: 0.95rem; }
    .option__icon  { font-size: 1.1rem; flex-shrink: 0; }

    /* ── Explanation ── */
    .explanation {
      padding: 1rem 1.25rem; border-radius: 12px;
      background: rgba(167,139,250,0.06); border: 1px solid rgba(167,139,250,0.2);
      color: rgba(255,255,255,0.7); font-size: 0.9rem; line-height: 1.6;
    }
    .explanation strong { color: #fff; display: block; margin-bottom: 0.4rem; }

    /* ── Footer ── */
    .quiz-footer { display: flex; justify-content: flex-end; }
    .quiz-footer .btn { min-width: 200px; }

    @media (max-width: 600px) {
      .pre-start__meta { grid-template-columns: 1fr 1fr; }
      .question-card { padding: 1.25rem; }
      .option { padding: 0.8rem 1rem; }
    }
  `],
})
export class QuizComponent implements OnInit, OnDestroy {
  readonly letters = ['A', 'B', 'C', 'D', 'E'];

  quiz          = signal<Quiz | null>(null);
  questions     = signal<Question[]>([]);
  isLoading     = signal(true);
  sessionStarted = signal(false);
  selectedOption = signal<string | null>(null);
  answered       = signal(false);
  timerValue     = signal(0);

  private timerInterval: ReturnType<typeof setInterval> | null = null;
  private questionStartTime = 0;

  readonly currentQuestion = computed(() => {
    const qs = this.questions();
    const idx = this.quizService.currentQuestionIndex();
    return qs[idx] ?? null;
  });

  readonly isLastQuestion = computed(() =>
    this.quizService.currentQuestionIndex() === this.questions().length - 1
  );

  readonly progressPercent = computed(() => {
    const total = this.questions().length;
    if (!total) return 0;
    return ((this.quizService.currentQuestionIndex()) / total) * 100;
  });

  readonly isCorrect = computed(() =>
    this.selectedOption() === this.currentQuestion()?.correctOptionId
  );

  readonly timerDashOffset = computed(() => {
    const max = this.quiz()?.timeLimit ?? 30;
    const remaining = this.timerValue();
    const ratio = remaining / max;
    return 106.8 * (1 - ratio);
  });

  constructor(
    readonly quizService: QuizService,
    private route: ActivatedRoute,
    private router: Router,
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.quizService.getQuizById(id).subscribe(quiz => {
      if (!quiz) { this.isLoading.set(false); return; }
      this.quiz.set(quiz);
      this.quizService.getQuestions(id).subscribe(qs => {
        this.questions.set(qs);
        this.isLoading.set(false);
      });
    });
  }

  ngOnDestroy(): void {
    this.clearTimer();
  }

  startQuiz(): void {
    this.quizService.startSession(this.quiz()!);
    this.sessionStarted.set(true);
    this.startTimer();
  }

  selectOption(optId: string): void {
    if (this.answered()) return;
    this.clearTimer();
    this.selectedOption.set(optId);
    this.answered.set(true);

    const timeTaken = Math.round((Date.now() - this.questionStartTime) / 1000);
    const answer: UserAnswer = {
      questionId: this.currentQuestion()!.id,
      selectedOptionId: optId,
      isCorrect: optId === this.currentQuestion()!.correctOptionId,
      timeTaken,
    };
    this.quizService.submitAnswer(answer);
  }

  nextQuestion(): void {
    if (this.isLastQuestion()) {
      const result = this.quizService.completeSession(this.quiz()!, this.questions());
      this.router.navigate(['/result', result.session.sessionId]);
      return;
    }
    this.quizService.nextQuestion();
    this.selectedOption.set(null);
    this.answered.set(false);
    this.startTimer();
  }

  confirmAbandon(): void {
    if (confirm('Are you sure you want to quit this quiz?')) {
      this.quizService.abandonSession();
      this.router.navigate(['/']);
    }
  }

  goHome(): void {
    this.router.navigate(['/']);
  }

  private startTimer(): void {
    this.clearTimer();
    const limit = this.quiz()!.timeLimit;
    this.timerValue.set(limit);
    this.questionStartTime = Date.now();

    this.timerInterval = setInterval(() => {
      const val = this.timerValue() - 1;
      if (val <= 0) {
        this.timerValue.set(0);
        this.clearTimer();
        this.onTimeUp();
      } else {
        this.timerValue.set(val);
      }
    }, 1000);
  }

  private clearTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  private onTimeUp(): void {
    if (this.answered()) return;
    // Record as unanswered (no selection)
    this.answered.set(true);
    this.quizService.onTimerExpired();
  }
}
