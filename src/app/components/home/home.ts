import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { QuizService } from '../../services/quiz.service';
import { Quiz, CategoryCard, QuizCategory } from '../../models/quiz.model';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
    <section class="hero">
      <div class="hero__badge">🚀 10 Categories · 50+ Questions</div>
      <h1 class="hero__title">
        Test Your<br>
        <span class="hero__title--accent">Knowledge</span>
      </h1>
      <p class="hero__sub">Choose a category below and challenge yourself with expertly crafted quizzes.</p>

      <div class="stats-row" *ngIf="quizService.totalPlayed() > 0">
        <div class="stat-pill">
          <span class="stat-pill__val">{{ quizService.totalPlayed() }}</span>
          <span class="stat-pill__lbl">Quizzes Played</span>
        </div>
        <div class="stat-pill">
          <span class="stat-pill__val">{{ quizService.overallAverage() }}%</span>
          <span class="stat-pill__lbl">Avg Score</span>
        </div>
      </div>
    </section>

    <!-- Search + Filter -->
    <div class="toolbar">
      <div class="search-wrap">
        <span class="search-icon">🔍</span>
        <input
          class="search"
          type="text"
          placeholder="Search quizzes..."
          [(ngModel)]="searchQuery"
          (ngModelChange)="onSearch($event)"
        />
      </div>

      <div class="filter-tabs">
        <button
          class="filter-tab"
          [class.filter-tab--active]="activeCategory() === null"
          (click)="filterByCategory(null)"
        >All</button>
        <button
          *ngFor="let cat of categories()"
          class="filter-tab"
          [class.filter-tab--active]="activeCategory() === cat.category"
          (click)="filterByCategory(cat.category)"
        >{{ cat.icon }} {{ cat.label }}</button>
      </div>
    </div>

    <!-- Category Cards -->
    <section class="section" *ngIf="!activeCategory() && !searchQuery">
      <h2 class="section__title">Browse Categories</h2>
      <div class="categories-grid">
        <button
          *ngFor="let cat of categories()"
          class="cat-card"
          [style.--cat-color]="cat.color"
          [style.--cat-accent]="cat.accentColor"
          (click)="filterByCategory(cat.category)"
        >
          <div class="cat-card__icon">{{ cat.icon }}</div>
          <div class="cat-card__info">
            <h3 class="cat-card__name">{{ cat.label }}</h3>
            <p class="cat-card__desc">{{ cat.description }}</p>
            <span class="cat-card__count">{{ cat.quizCount }} quizzes</span>
          </div>
        </button>
      </div>
    </section>

    <!-- Quiz Listing -->
    <section class="section">
      <h2 class="section__title">
        {{ activeCategory() ? getCategoryLabel(activeCategory()!) : searchQuery ? 'Search Results' : '✨ Featured Quizzes' }}
      </h2>

      <div class="quiz-grid" *ngIf="filteredQuizzes().length; else emptyState">
        <a
          *ngFor="let quiz of filteredQuizzes()"
          class="quiz-card"
          [routerLink]="['/quiz', quiz.id]"
        >
          <div class="quiz-card__header">
            <span class="quiz-card__icon">{{ quiz.thumbnailIcon }}</span>
            <span class="quiz-card__badge quiz-card__badge--{{ quiz.difficulty }}">{{ quiz.difficulty }}</span>
            <span *ngIf="quiz.isNew" class="quiz-card__new">NEW</span>
            <span *ngIf="quiz.isFeatured" class="quiz-card__featured">⭐</span>
          </div>
          <h3 class="quiz-card__title">{{ quiz.title }}</h3>
          <p class="quiz-card__desc">{{ quiz.description }}</p>
          <div class="quiz-card__meta">
            <span>❓ {{ quiz.totalQuestions }} questions</span>
            <span>⏱ {{ quiz.timeLimit }}s each</span>
          </div>
          <div class="quiz-card__tags">
            <span *ngFor="let tag of quiz.tags.slice(0,3)" class="tag">{{ tag }}</span>
          </div>
          <div class="quiz-card__cta">Start Quiz →</div>
        </a>
      </div>

      <ng-template #emptyState>
        <div class="empty-state">
          <span>🔍</span>
          <p>No quizzes found. Try a different search or category.</p>
        </div>
      </ng-template>
    </section>
  `,
  styles: [`
    /* ── Hero ── */
    .hero {
      text-align: center; padding: 4rem 1rem 3rem;
    }
    .hero__badge {
      display: inline-block;
      padding: 0.3rem 1rem; border-radius: 20px;
      background: rgba(167,139,250,0.12); border: 1px solid rgba(167,139,250,0.3);
      color: #a78bfa; font-size: 0.8rem; letter-spacing: 0.05em;
      margin-bottom: 1.5rem;
    }
    .hero__title {
      font-family: 'Space Mono', monospace;
      font-size: clamp(2.5rem, 6vw, 4.5rem);
      font-weight: 700; line-height: 1.1;
      color: #fff; margin: 0 0 1rem;
    }
    .hero__title--accent {
      background: linear-gradient(135deg, #a78bfa 0%, #38bdf8 100%);
      -webkit-background-clip: text; -webkit-text-fill-color: transparent;
      background-clip: text;
    }
    .hero__sub { color: rgba(255,255,255,0.5); font-size: 1.1rem; margin-bottom: 2rem; }

    .stats-row { display: flex; justify-content: center; gap: 1rem; margin-top: 1.5rem; }
    .stat-pill {
      display: flex; flex-direction: column; align-items: center;
      padding: 0.75rem 1.5rem; border-radius: 12px;
      background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08);
    }
    .stat-pill__val { font-size: 1.5rem; font-weight: 700; color: #a78bfa; }
    .stat-pill__lbl { font-size: 0.75rem; color: rgba(255,255,255,0.4); }

    /* ── Toolbar ── */
    .toolbar {
      display: flex; flex-direction: column; gap: 1rem;
      margin-bottom: 2.5rem;
    }
    .search-wrap {
      position: relative; max-width: 480px;
    }
    .search-icon {
      position: absolute; left: 1rem; top: 50%; transform: translateY(-50%);
    }
    .search {
      width: 100%; padding: 0.75rem 1rem 0.75rem 2.8rem;
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
      border-radius: 12px; color: #fff; font-size: 0.95rem;
      outline: none; transition: border-color 0.2s;
    }
    .search:focus { border-color: #a78bfa; }
    .search::placeholder { color: rgba(255,255,255,0.3); }

    .filter-tabs { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .filter-tab {
      padding: 0.4rem 0.9rem; border-radius: 20px; cursor: pointer;
      background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08);
      color: rgba(255,255,255,0.5); font-size: 0.85rem;
      transition: all 0.2s;
    }
    .filter-tab:hover { color: #fff; border-color: rgba(255,255,255,0.2); }
    .filter-tab--active { color: #fff; background: rgba(167,139,250,0.15); border-color: #a78bfa; }

    /* ── Sections ── */
    .section { margin-bottom: 3rem; }
    .section__title {
      font-size: 1.3rem; font-weight: 700; color: #fff;
      margin: 0 0 1.5rem; padding-bottom: 0.5rem;
      border-bottom: 1px solid rgba(255,255,255,0.06);
    }

    /* ── Category Grid ── */
    .categories-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 1rem;
    }
    .cat-card {
      display: flex; align-items: center; gap: 1rem;
      padding: 1.25rem; border-radius: 16px; cursor: pointer;
      background: linear-gradient(135deg, color-mix(in srgb, var(--cat-color) 25%, transparent) 0%, rgba(255,255,255,0.02) 100%);
      border: 1px solid color-mix(in srgb, var(--cat-accent) 20%, transparent);
      transition: all 0.25s; text-align: left;
    }
    .cat-card:hover {
      transform: translateY(-2px);
      border-color: color-mix(in srgb, var(--cat-accent) 60%, transparent);
      box-shadow: 0 8px 32px color-mix(in srgb, var(--cat-color) 20%, transparent);
    }
    .cat-card__icon { font-size: 2rem; flex-shrink: 0; }
    .cat-card__name { font-size: 1rem; font-weight: 700; color: #fff; margin: 0 0 0.2rem; }
    .cat-card__desc { font-size: 0.8rem; color: rgba(255,255,255,0.4); margin: 0 0 0.4rem; }
    .cat-card__count {
      font-size: 0.75rem; color: var(--cat-accent);
      background: color-mix(in srgb, var(--cat-accent) 15%, transparent);
      padding: 0.15rem 0.5rem; border-radius: 10px;
    }

    /* ── Quiz Cards ── */
    .quiz-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 1.25rem;
    }
    .quiz-card {
      display: flex; flex-direction: column; gap: 0.75rem;
      padding: 1.5rem; border-radius: 16px;
      background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07);
      text-decoration: none; color: inherit;
      transition: all 0.25s; cursor: pointer;
    }
    .quiz-card:hover {
      transform: translateY(-3px);
      border-color: rgba(167,139,250,0.35);
      box-shadow: 0 12px 40px rgba(0,0,0,0.4);
      background: rgba(167,139,250,0.05);
    }
    .quiz-card__header { display: flex; align-items: center; gap: 0.5rem; }
    .quiz-card__icon { font-size: 1.75rem; }
    .quiz-card__badge {
      margin-left: auto; padding: 0.2rem 0.6rem; border-radius: 6px;
      font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;
    }
    .quiz-card__badge--easy   { background: rgba(52,211,153,0.15); color: #34d399; border: 1px solid rgba(52,211,153,0.3); }
    .quiz-card__badge--medium { background: rgba(251,191,36,0.15); color: #fbbf24; border: 1px solid rgba(251,191,36,0.3); }
    .quiz-card__badge--hard   { background: rgba(248,113,113,0.15); color: #f87171; border: 1px solid rgba(248,113,113,0.3); }

    .quiz-card__new {
      padding: 0.15rem 0.5rem; border-radius: 6px; font-size: 0.65rem; font-weight: 800;
      background: rgba(56,189,248,0.15); color: #38bdf8; border: 1px solid rgba(56,189,248,0.3);
    }
    .quiz-card__featured { font-size: 1rem; }

    .quiz-card__title { font-size: 1.05rem; font-weight: 700; color: #fff; margin: 0; }
    .quiz-card__desc  { font-size: 0.85rem; color: rgba(255,255,255,0.45); margin: 0; line-height: 1.5; }
    .quiz-card__meta  { display: flex; gap: 1rem; font-size: 0.8rem; color: rgba(255,255,255,0.35); }
    .quiz-card__tags  { display: flex; flex-wrap: wrap; gap: 0.4rem; }
    .tag {
      padding: 0.15rem 0.5rem; border-radius: 6px; font-size: 0.72rem;
      background: rgba(255,255,255,0.06); color: rgba(255,255,255,0.4);
      border: 1px solid rgba(255,255,255,0.08);
    }
    .quiz-card__cta {
      margin-top: auto; font-size: 0.85rem; font-weight: 600;
      color: #a78bfa; opacity: 0;
      transition: opacity 0.2s;
    }
    .quiz-card:hover .quiz-card__cta { opacity: 1; }

    /* ── Empty ── */
    .empty-state {
      text-align: center; padding: 4rem 2rem;
      color: rgba(255,255,255,0.3); font-size: 1rem;
    }
    .empty-state span { font-size: 3rem; display: block; margin-bottom: 1rem; }

    @media (max-width: 600px) {
      .hero { padding: 2rem 1rem; }
      .categories-grid, .quiz-grid { grid-template-columns: 1fr; }
    }
  `],
})
export class HomeComponent implements OnInit {
  searchQuery = '';
  private _activeCategory = signal<QuizCategory | null>(null);
  private _allQuizzes = signal<Quiz[]>([]);

  readonly activeCategory = this._activeCategory.asReadonly();

  readonly categories = computed(() =>
    this.quizService.getCategoryCards()
  );

  readonly filteredQuizzes = computed(() => {
    let quizzes = this._allQuizzes();
    const cat = this._activeCategory();
    const q = this.searchQuery.toLowerCase();

    if (cat) quizzes = quizzes.filter(qz => qz.category === cat);
    if (q)   quizzes = quizzes.filter(qz =>
      qz.title.toLowerCase().includes(q) ||
      qz.description.toLowerCase().includes(q) ||
      qz.tags.some(t => t.toLowerCase().includes(q))
    );

    if (!cat && !q) return quizzes.filter(qz => qz.isFeatured);
    return quizzes;
  });

  constructor(readonly quizService: QuizService) {}

  ngOnInit(): void {
    this.quizService.getQuizzes().subscribe(quizzes => {
      this._allQuizzes.set(quizzes);
    });
  }

  filterByCategory(cat: QuizCategory | null): void {
    this._activeCategory.set(cat);
  }

  onSearch(_query: string): void {
    this._activeCategory.set(null);
  }

  getCategoryLabel(cat: QuizCategory): string {
    return this.categories().find(c => c.category === cat)?.label ?? cat;
  }
}
