import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { QuizService } from '../../services/quiz.service';
import { QuizResult } from '../../models/quiz.model';
import { MOCK_QUIZZES, MOCK_QUESTIONS } from '../../mock-data/quizzes';

@Component({
  selector: 'app-result',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div *ngIf="!result()" class="not-found">
      <span>😕</span>
      <p>Result not found.</p>
      <a routerLink="/" class="btn btn--primary">Home</a>
    </div>

    <div *ngIf="result()" class="result-page">

      <!-- Rank Badge -->
      <div class="rank-badge rank--{{ result()!.rank }}">
        <div class="rank-badge__letter">{{ result()!.rank }}</div>
        <div class="rank-badge__label">{{ rankLabel(result()!.rank) }}</div>
      </div>

      <h1 class="result-title">{{ result()!.quiz.title }}</h1>
      <p class="result-sub">{{ result()!.quiz.category | titlecase }} · {{ result()!.quiz.difficulty }}</p>

      <!-- Score ring -->
      <div class="score-ring">
        <svg viewBox="0 0 120 120" class="score-ring__svg">
          <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="8"/>
          <circle
            cx="60" cy="60" r="52" fill="none"
            [attr.stroke]="ringColor(result()!.rank)"
            stroke-width="8" stroke-linecap="round"
            stroke-dasharray="326.7"
            [attr.stroke-dashoffset]="326.7 * (1 - result()!.session.percentage / 100)"
            transform="rotate(-90 60 60)"
            style="transition: stroke-dashoffset 1.2s ease"
          />
        </svg>
        <div class="score-ring__inner">
          <span class="score-ring__pct">{{ result()!.session.percentage }}%</span>
          <span class="score-ring__pts">{{ result()!.session.score }} pts</span>
        </div>
      </div>

      <!-- Stats grid -->
      <div class="stats-grid">
        <div class="stat-card stat-card--green">
          <div class="stat-card__icon">✅</div>
          <div class="stat-card__val">{{ result()!.correctAnswers }}</div>
          <div class="stat-card__lbl">Correct</div>
        </div>
        <div class="stat-card stat-card--red">
          <div class="stat-card__icon">❌</div>
          <div class="stat-card__val">{{ result()!.wrongAnswers }}</div>
          <div class="stat-card__lbl">Wrong</div>
        </div>
        <div class="stat-card stat-card--yellow">
          <div class="stat-card__icon">⏭</div>
          <div class="stat-card__val">{{ result()!.skipped }}</div>
          <div class="stat-card__lbl">Skipped</div>
        </div>
        <div class="stat-card stat-card--blue">
          <div class="stat-card__icon">⏱</div>
          <div class="stat-card__val">{{ formatTime(result()!.session.timeTaken) }}</div>
          <div class="stat-card__lbl">Time</div>
        </div>
      </div>

      <!-- Answer Review -->
      <div class="review-section">
        <h2 class="review-title">Answer Review</h2>
        <div class="review-list">
          <div
            *ngFor="let q of questions(); let i = index"
            class="review-item"
            [class.review-item--correct]="wasCorrect(q.id)"
            [class.review-item--skipped]="wasSkipped(q.id)"
            [class.review-item--wrong]="wasWrong(q.id)"
          >
            <div class="review-item__header">
              <span class="review-item__num">Q{{ i + 1 }}</span>
              <span class="review-item__icon">
                {{ wasCorrect(q.id) ? '✅' : wasSkipped(q.id) ? '⏭' : '❌' }}
              </span>
            </div>
            <p class="review-item__q">{{ q.text }}</p>
            <div class="review-item__answers">
              <span class="answer-tag answer-tag--correct">
                ✓ {{ getOptionText(q, q.correctOptionId) }}
              </span>
              <span
                *ngIf="wasWrong(q.id)"
                class="answer-tag answer-tag--wrong"
              >
                ✗ {{ getOptionText(q, getUserAnswer(q.id)!) }}
              </span>
            </div>
            <p class="review-item__explanation">{{ q.explanation }}</p>
          </div>
        </div>
      </div>

      <!-- Actions -->
      <div class="actions">
        <a [routerLink]="['/quiz', result()!.quiz.id]" class="btn btn--primary">🔁 Retry Quiz</a>
        <a routerLink="/" class="btn btn--ghost">🏠 Home</a>
        <a routerLink="/history" class="btn btn--ghost">📋 History</a>
      </div>
    </div>
  `,
  styles: [`
    .not-found {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 1rem; min-height: 60vh; color: rgba(255,255,255,0.4);
    }
    .not-found span { font-size: 3rem; }

    .result-page {
      max-width: 720px; margin: 0 auto;
      display: flex; flex-direction: column; align-items: center; gap: 2rem;
      padding: 2rem 0 4rem;
    }

    /* ── Rank ── */
    .rank-badge {
      display: flex; flex-direction: column; align-items: center;
      padding: 1rem 2.5rem; border-radius: 16px; border: 2px solid;
    }
    .rank-badge__letter { font-size: 3rem; font-weight: 900; font-family: 'Space Mono', monospace; line-height: 1; }
    .rank-badge__label  { font-size: 0.8rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; opacity: 0.7; }

    .rank--S { border-color: #fbbf24; color: #fbbf24; background: rgba(251,191,36,0.1); }
    .rank--A { border-color: #34d399; color: #34d399; background: rgba(52,211,153,0.1); }
    .rank--B { border-color: #60a5fa; color: #60a5fa; background: rgba(96,165,250,0.1); }
    .rank--C { border-color: #a78bfa; color: #a78bfa; background: rgba(167,139,250,0.1); }
    .rank--D { border-color: #fbbf24; color: #fbbf24; background: rgba(251,191,36,0.1); opacity: 0.7; }
    .rank--F { border-color: #f87171; color: #f87171; background: rgba(248,113,113,0.1); }

    .result-title { font-family: 'Space Mono', monospace; font-size: 1.8rem; color: #fff; margin: 0; text-align: center; }
    .result-sub   { color: rgba(255,255,255,0.4); margin: 0; text-transform: capitalize; }

    /* ── Score Ring ── */
    .score-ring { position: relative; width: 160px; height: 160px; }
    .score-ring__svg { width: 100%; height: 100%; }
    .score-ring__inner {
      position: absolute; inset: 0;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
    }
    .score-ring__pct { font-size: 2rem; font-weight: 800; color: #fff; }
    .score-ring__pts { font-size: 0.8rem; color: rgba(255,255,255,0.4); }

    /* ── Stats grid ── */
    .stats-grid {
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem; width: 100%;
    }
    .stat-card {
      display: flex; flex-direction: column; align-items: center; gap: 0.3rem;
      padding: 1.25rem 0.5rem; border-radius: 14px; border: 1px solid;
    }
    .stat-card__icon { font-size: 1.25rem; }
    .stat-card__val  { font-size: 1.4rem; font-weight: 800; }
    .stat-card__lbl  { font-size: 0.72rem; opacity: 0.6; text-transform: uppercase; letter-spacing: 0.05em; }

    .stat-card--green  { border-color: rgba(52,211,153,0.3); background: rgba(52,211,153,0.07);  color: #34d399; }
    .stat-card--red    { border-color: rgba(248,113,113,0.3); background: rgba(248,113,113,0.07); color: #f87171; }
    .stat-card--yellow { border-color: rgba(251,191,36,0.3);  background: rgba(251,191,36,0.07);  color: #fbbf24; }
    .stat-card--blue   { border-color: rgba(96,165,250,0.3);  background: rgba(96,165,250,0.07);  color: #60a5fa; }

    /* ── Review ── */
    .review-section { width: 100%; }
    .review-title { font-size: 1.1rem; font-weight: 700; color: #fff; margin: 0 0 1rem; }
    .review-list  { display: flex; flex-direction: column; gap: 0.75rem; }

    .review-item {
      padding: 1.25rem; border-radius: 14px;
      background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07);
      display: flex; flex-direction: column; gap: 0.6rem;
    }
    .review-item--correct { border-left: 3px solid #34d399; }
    .review-item--wrong   { border-left: 3px solid #f87171; }
    .review-item--skipped { border-left: 3px solid #fbbf24; }

    .review-item__header { display: flex; align-items: center; justify-content: space-between; }
    .review-item__num  { font-size: 0.75rem; font-weight: 700; color: rgba(255,255,255,0.4); text-transform: uppercase; letter-spacing: 0.08em; }
    .review-item__q    { font-size: 0.95rem; font-weight: 600; color: #fff; margin: 0; }
    .review-item__answers { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .review-item__explanation { font-size: 0.82rem; color: rgba(255,255,255,0.4); margin: 0; line-height: 1.5; }

    .answer-tag {
      padding: 0.25rem 0.7rem; border-radius: 8px; font-size: 0.8rem; font-weight: 600;
    }
    .answer-tag--correct { background: rgba(52,211,153,0.12); color: #34d399; border: 1px solid rgba(52,211,153,0.25); }
    .answer-tag--wrong   { background: rgba(248,113,113,0.12); color: #f87171; border: 1px solid rgba(248,113,113,0.25); }

    /* ── Actions ── */
    .actions { display: flex; flex-wrap: wrap; gap: 1rem; justify-content: center; }
    .btn {
      padding: 0.75rem 1.75rem; border-radius: 12px; border: none; cursor: pointer;
      font-size: 0.95rem; font-weight: 600; transition: all 0.2s; text-decoration: none;
      display: inline-flex; align-items: center; gap: 0.4rem;
    }
    .btn--primary {
      background: linear-gradient(135deg, #7c3aed, #2563eb);
      color: #fff; box-shadow: 0 4px 20px rgba(124,58,237,0.4);
    }
    .btn--primary:hover { transform: translateY(-2px); }
    .btn--ghost {
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.12);
      color: rgba(255,255,255,0.7);
    }
    .btn--ghost:hover { color: #fff; background: rgba(255,255,255,0.08); }

    @media (max-width: 600px) {
      .stats-grid { grid-template-columns: repeat(2, 1fr); }
      .result-title { font-size: 1.4rem; }
    }
  `],
})
export class ResultComponent implements OnInit {
  result   = signal<QuizResult | null>(null);
  questions = signal<import('../../models/question.model').Question[]>([]);

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private quizService: QuizService,
  ) {}

  ngOnInit(): void {
    const sessionId = this.route.snapshot.paramMap.get('sessionId')!;
    const session = this.quizService.getResultById(sessionId);
    if (!session) return;

    const quiz = MOCK_QUIZZES.find(q => q.id === session.quizId)!;
    const qs   = MOCK_QUESTIONS[session.quizId] ?? [];
    this.questions.set(qs);

    const correctAnswers = session.answers.filter(a => a.isCorrect).length;
    const wrongAnswers   = session.answers.filter(a => !a.isCorrect).length;
    const skipped        = qs.length - session.answers.length;

    const pct  = session.percentage;
    const rank: QuizResult['rank'] =
      pct >= 95 ? 'S' : pct >= 80 ? 'A' : pct >= 65 ? 'B' :
      pct >= 50 ? 'C' : pct >= 35 ? 'D' : 'F';

    this.result.set({ session, quiz, correctAnswers, wrongAnswers, skipped, rank });
  }

  rankLabel(rank: string): string {
    const labels: Record<string, string> = {
      S: 'Legendary', A: 'Excellent', B: 'Good', C: 'Average', D: 'Needs Work', F: 'Try Again',
    };
    return labels[rank] ?? '';
  }

  ringColor(rank: string): string {
    const colors: Record<string, string> = {
      S: '#fbbf24', A: '#34d399', B: '#60a5fa', C: '#a78bfa', D: '#fbbf24', F: '#f87171',
    };
    return colors[rank] ?? '#a78bfa';
  }

  formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  }

  wasCorrect(questionId: string): boolean {
    return this.result()?.session.answers.find(a => a.questionId === questionId)?.isCorrect === true;
  }

  wasSkipped(questionId: string): boolean {
    return !this.result()?.session.answers.find(a => a.questionId === questionId);
  }

  wasWrong(questionId: string): boolean {
    const ans = this.result()?.session.answers.find(a => a.questionId === questionId);
    return !!ans && !ans.isCorrect;
  }

  getUserAnswer(questionId: string): string | undefined {
    return this.result()?.session.answers.find(a => a.questionId === questionId)?.selectedOptionId;
  }

  getOptionText(q: import('../../models/question.model').Question, optId: string): string {
    return q.options.find(o => o.id === optId)?.text ?? '—';
  }
}
