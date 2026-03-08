import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

import { QuizService } from '../../services/quiz.service';
import { QuizSession } from '../../models/quiz.model';
import { CATEGORY_META } from '../../mock-data/quizzes';

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="history-page">

      <div class="page-header">
        <div>
          <h1 class="page-title">Quiz History</h1>
          <p class="page-sub">{{ quizService.totalPlayed() }} quizzes completed</p>
        </div>
        <button
          *ngIf="quizService.history().length"
          class="clear-btn"
          (click)="confirmClear()"
        >🗑 Clear History</button>
      </div>

      <!-- Global stats -->
      <div class="global-stats" *ngIf="quizService.totalPlayed() > 0">
        <div class="g-stat">
          <span class="g-stat__val">{{ completedCount() }}</span>
          <span class="g-stat__lbl">Completed</span>
        </div>
        <div class="g-stat">
          <span class="g-stat__val">{{ quizService.overallAverage() }}%</span>
          <span class="g-stat__lbl">Avg Score</span>
        </div>
        <div class="g-stat">
          <span class="g-stat__val">{{ bestScore() }}%</span>
          <span class="g-stat__lbl">Best Score</span>
        </div>
        <div class="g-stat">
          <span class="g-stat__val">{{ categoriesPlayed() }}</span>
          <span class="g-stat__lbl">Categories</span>
        </div>
      </div>

      <!-- Category stats -->
      <div class="cat-stats" *ngIf="categoryStats().length">
        <h2 class="section-title">By Category</h2>
        <div class="cat-stats-grid">
          <div
            *ngFor="let stat of categoryStats()"
            class="cat-stat-card"
            [style.--cat-color]="getCatColor(stat.category)"
          >
            <span class="cat-stat-card__icon">{{ getCatIcon(stat.category) }}</span>
            <div class="cat-stat-card__info">
              <span class="cat-stat-card__name">{{ getCatLabel(stat.category) }}</span>
              <div class="cat-stat-card__bars">
                <div class="mini-bar">
                  <div class="mini-bar__fill" [style.width.%]="stat.averageScore"></div>
                </div>
                <span class="cat-stat-card__pct">{{ stat.averageScore }}% avg</span>
              </div>
            </div>
            <div class="cat-stat-card__meta">
              <span>{{ stat.totalAttempts }}x</span>
              <span class="best">🏆 {{ stat.bestScore }}%</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Session list -->
      <div class="sessions-section">
        <h2 class="section-title">All Sessions</h2>

        <div *ngIf="!quizService.history().length" class="empty-history">
          <span>📋</span>
          <p>No quiz history yet. <a routerLink="/">Start your first quiz!</a></p>
        </div>

        <div class="session-list">
          <div
            *ngFor="let session of quizService.history()"
            class="session-card"
            [class.session-card--completed]="session.status === 'completed'"
            [class.session-card--abandoned]="session.status === 'abandoned'"
          >
            <div class="session-card__left">
              <span class="session-card__icon">{{ getCatIcon(session.quizCategory) }}</span>
              <div class="session-card__info">
                <h3 class="session-card__title">{{ session.quizTitle }}</h3>
                <span class="session-card__meta">
                  {{ getCatLabel(session.quizCategory) }} ·
                  {{ session.status === 'abandoned' ? '⚠️ Abandoned' : formatDate(session.completedAt!) }}
                </span>
              </div>
            </div>

            <div class="session-card__right" *ngIf="session.status === 'completed'">
              <div class="score-badge score-badge--{{ getRank(session.percentage) }}">
                {{ session.percentage }}%
              </div>
              <span class="time-label">⏱ {{ formatTime(session.timeTaken) }}</span>
              <a [routerLink]="['/result', session.sessionId]" class="view-btn">View →</a>
            </div>

            <div class="session-card__right" *ngIf="session.status === 'abandoned'">
              <a [routerLink]="['/quiz', session.quizId]" class="retry-btn">Retry →</a>
            </div>
          </div>
        </div>
      </div>

    </div>
  `,
  styles: [`
    .history-page { max-width: 800px; margin: 0 auto; display: flex; flex-direction: column; gap: 2.5rem; }

    .page-header {
      display: flex; justify-content: space-between; align-items: flex-start;
      padding-bottom: 1.5rem; border-bottom: 1px solid rgba(255,255,255,0.06);
    }
    .page-title { font-family: 'Space Mono', monospace; font-size: 2rem; font-weight: 700; color: #fff; margin: 0 0 0.25rem; }
    .page-sub   { color: rgba(255,255,255,0.4); margin: 0; }

    .clear-btn {
      padding: 0.5rem 1rem; border-radius: 10px; cursor: pointer;
      background: rgba(248,113,113,0.08); border: 1px solid rgba(248,113,113,0.25);
      color: #f87171; font-size: 0.85rem; font-weight: 600; transition: all 0.2s;
    }
    .clear-btn:hover { background: rgba(248,113,113,0.15); }

    /* ── Global stats ── */
    .global-stats {
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem;
    }
    .g-stat {
      display: flex; flex-direction: column; align-items: center; gap: 0.3rem;
      padding: 1.25rem; border-radius: 14px;
      background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07);
    }
    .g-stat__val { font-size: 1.8rem; font-weight: 800; color: #fff; }
    .g-stat__lbl { font-size: 0.75rem; color: rgba(255,255,255,0.4); text-transform: uppercase; letter-spacing: 0.05em; }

    /* ── Section title ── */
    .section-title { font-size: 1.1rem; font-weight: 700; color: #fff; margin: 0 0 1rem; }

    /* ── Cat stats ── */
    .cat-stats-grid { display: flex; flex-direction: column; gap: 0.6rem; }
    .cat-stat-card {
      display: flex; align-items: center; gap: 1rem;
      padding: 0.9rem 1.25rem; border-radius: 12px;
      background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06);
      border-left: 3px solid var(--cat-color);
    }
    .cat-stat-card__icon  { font-size: 1.4rem; flex-shrink: 0; }
    .cat-stat-card__info  { flex: 1; display: flex; flex-direction: column; gap: 0.4rem; }
    .cat-stat-card__name  { font-size: 0.9rem; font-weight: 600; color: #fff; }
    .cat-stat-card__bars  { display: flex; align-items: center; gap: 0.75rem; }
    .mini-bar {
      flex: 1; height: 4px; border-radius: 2px;
      background: rgba(255,255,255,0.07); overflow: hidden;
    }
    .mini-bar__fill {
      height: 100%; border-radius: 2px;
      background: linear-gradient(90deg, #7c3aed, #38bdf8);
      transition: width 1s ease;
    }
    .cat-stat-card__pct  { font-size: 0.75rem; color: rgba(255,255,255,0.4); white-space: nowrap; }
    .cat-stat-card__meta { display: flex; flex-direction: column; align-items: flex-end; gap: 0.2rem; font-size: 0.78rem; color: rgba(255,255,255,0.3); }
    .cat-stat-card__meta .best { color: #fbbf24; }

    /* ── Session list ── */
    .empty-history {
      text-align: center; padding: 3rem 1rem; color: rgba(255,255,255,0.3);
    }
    .empty-history span { font-size: 2.5rem; display: block; margin-bottom: 0.75rem; }
    .empty-history a    { color: #a78bfa; text-decoration: none; }

    .session-list { display: flex; flex-direction: column; gap: 0.6rem; }
    .session-card {
      display: flex; justify-content: space-between; align-items: center; gap: 1rem;
      padding: 1rem 1.25rem; border-radius: 14px;
      background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07);
      transition: border-color 0.2s;
    }
    .session-card:hover { border-color: rgba(255,255,255,0.14); }
    .session-card--abandoned { opacity: 0.6; }

    .session-card__left  { display: flex; align-items: center; gap: 1rem; flex: 1; min-width: 0; }
    .session-card__icon  { font-size: 1.6rem; flex-shrink: 0; }
    .session-card__info  { min-width: 0; }
    .session-card__title { font-size: 0.95rem; font-weight: 600; color: #fff; margin: 0 0 0.2rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .session-card__meta  { font-size: 0.78rem; color: rgba(255,255,255,0.35); }

    .session-card__right { display: flex; align-items: center; gap: 0.75rem; flex-shrink: 0; }

    .score-badge {
      padding: 0.3rem 0.75rem; border-radius: 8px; font-weight: 800; font-size: 0.9rem; border: 1px solid;
    }
    .score-badge--S, .score-badge--A { border-color: rgba(52,211,153,0.4); color: #34d399; background: rgba(52,211,153,0.1); }
    .score-badge--B                  { border-color: rgba(96,165,250,0.4); color: #60a5fa; background: rgba(96,165,250,0.1); }
    .score-badge--C                  { border-color: rgba(167,139,250,0.4); color: #a78bfa; background: rgba(167,139,250,0.1); }
    .score-badge--D                  { border-color: rgba(251,191,36,0.4); color: #fbbf24; background: rgba(251,191,36,0.1); }
    .score-badge--F                  { border-color: rgba(248,113,113,0.4); color: #f87171; background: rgba(248,113,113,0.1); }

    .time-label { font-size: 0.78rem; color: rgba(255,255,255,0.35); }

    .view-btn, .retry-btn {
      padding: 0.35rem 0.9rem; border-radius: 8px; font-size: 0.82rem; font-weight: 600;
      text-decoration: none; transition: all 0.2s;
    }
    .view-btn  { background: rgba(167,139,250,0.1); color: #a78bfa; border: 1px solid rgba(167,139,250,0.25); }
    .view-btn:hover  { background: rgba(167,139,250,0.2); }
    .retry-btn { background: rgba(56,189,248,0.1); color: #38bdf8; border: 1px solid rgba(56,189,248,0.25); }
    .retry-btn:hover { background: rgba(56,189,248,0.2); }

    @media (max-width: 600px) {
      .global-stats { grid-template-columns: repeat(2, 1fr); }
      .time-label { display: none; }
    }
  `],
})
export class HistoryComponent {

  readonly completedCount = computed(() =>
    this.quizService.history().filter(s => s.status === 'completed').length
  );

  readonly bestScore = computed(() => {
    const completed = this.quizService.history().filter(s => s.status === 'completed');
    return completed.length ? Math.max(...completed.map(s => s.percentage)) : 0;
  });

  readonly categoriesPlayed = computed(() => {
    const cats = new Set(this.quizService.history().map(s => s.quizCategory));
    return cats.size;
  });

  readonly categoryStats = computed(() => this.quizService.getCategoryStats());

  constructor(readonly quizService: QuizService) {}

  confirmClear(): void {
    if (confirm('Clear all quiz history? This cannot be undone.')) {
      this.quizService.clearHistory();
    }
  }

  getCatIcon(cat: string): string {
    return (CATEGORY_META as any)[cat]?.icon ?? '📋';
  }

  getCatLabel(cat: string): string {
    return (CATEGORY_META as any)[cat]?.label ?? cat;
  }

  getCatColor(cat: string): string {
    return (CATEGORY_META as any)[cat]?.accentColor ?? '#a78bfa';
  }

  getRank(pct: number): string {
    if (pct >= 95) return 'S';
    if (pct >= 80) return 'A';
    if (pct >= 65) return 'B';
    if (pct >= 50) return 'C';
    if (pct >= 35) return 'D';
    return 'F';
  }

  formatDate(isoString: string): string {
    return new Date(isoString).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  }

  formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  }
}
