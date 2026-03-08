# ⚡ QuizForge — Angular 19 Quiz Platform

A fully-architected, production-ready quiz platform built with Angular 19 best practices.

---

## 📁 Folder Structure

```
src/app/
├── app.component.ts          ← Root shell with nav
├── app.config.ts             ← Standalone app config (no NgModule)
├── app.routes.ts             ← Lazy-loaded route definitions
│
├── models/
│   ├── question.model.ts     ← Question, Option, UserAnswer interfaces
│   └── quiz.model.ts         ← Quiz, QuizSession, QuizResult, CategoryCard
│
├── mock-data/
│   └── quizzes.ts            ← 10 quizzes, 50 questions, category metadata
│
├── services/
│   ├── storage.service.ts    ← Namespaced localStorage wrapper
│   └── quiz.service.ts       ← All business logic + Angular Signals state
│
└── components/
    ├── home/
    │   └── home.component.ts     ← Category grid, quiz listing, search & filter
    ├── quiz/
    │   └── quiz.component.ts     ← Quiz player with timer, options, explanation
    ├── result/
    │   └── result.component.ts   ← Score ring, rank badge, full answer review
    └── history/
        └── history.component.ts  ← Session list, category stats, best scores
```

---

## 🏗️ Architecture Decisions

### Angular 19 Features Used

| Feature | Where | Why |
|---|---|---|
| **Standalone components** | All components | No NgModule overhead |
| **Signals** (`signal`, `computed`) | `QuizService`, all components | Fine-grained reactivity, no zone gymnastics |
| **Lazy loading** | `app.routes.ts` | `loadComponent()` for all routes |
| **`withViewTransitions()`** | `app.config.ts` | Native page transitions |
| **`withComponentInputBinding()`** | `app.config.ts` | Route params as component inputs |
| **`inject()` pattern** | Services | Tree-shakeable DI |
| **`crypto.randomUUID()`** | `QuizService` | Native session ID generation |

### State Management (Signals-first)

```typescript
// QuizService exposes reactive state via read-only signals
readonly activeSession    = this._activeSession.asReadonly();
readonly currentQuestionIndex = this._currentQuestionIndex.asReadonly();
readonly history          = this._history.asReadonly();

// Derived state via computed()
readonly totalPlayed  = computed(() => this._history().length);
readonly overallAverage = computed(() => { ... });
```

### Mock API Pattern

```typescript
// Simulates HTTP with RxJS observable + artificial delay
getQuizzes(): Observable<Quiz[]> {
  return of(MOCK_QUIZZES).pipe(delay(300));
}
```

When you swap in a real API, replace `of(MOCK_QUIZZES)` with `this.http.get<Quiz[]>('/api/quizzes')` — the component code stays identical.

### localStorage Strategy

```
quizapp_quiz_history      → QuizSession[]  (all results)
quizapp_active_session    → QuizSession    (in-progress, survives refresh)
```

`StorageService` namespaces every key with `quizapp_` to prevent collisions and wraps all operations in try/catch.

---

## 🚀 Getting Started

```bash
# Install dependencies
npm install

# Start dev server
ng serve

# Build for production
ng build
```

Open `http://localhost:4200`

---

## ➕ Adding a New Quiz

1. **Add quiz metadata** to `MOCK_QUIZZES` in `src/app/mock-data/quizzes.ts`:

```typescript
{
  id: 'quiz-music-001',
  title: 'Classic Rock Anthems',
  description: 'Guitar riffs, iconic albums, and legendary bands.',
  category: 'pop-culture',       // ← use existing or add new category
  difficulty: 'medium',
  timeLimit: 25,
  totalQuestions: 5,
  thumbnailIcon: '🎸',
  tags: ['rock', 'music', '70s'],
  createdAt: '2024-03-01T00:00:00Z',
}
```

2. **Add questions** to `MOCK_QUESTIONS`:

```typescript
'quiz-music-001': [
  {
    id: 'q-music1-1',
    quizId: 'quiz-music-001',
    text: 'Which band released "Stairway to Heaven"?',
    options: [
      { id: 'a', text: 'The Rolling Stones' },
      { id: 'b', text: 'Led Zeppelin' },
      { id: 'c', text: 'Deep Purple' },
      { id: 'd', text: 'Black Sabbath' },
    ],
    correctOptionId: 'b',
    explanation: 'Led Zeppelin released Stairway to Heaven on their 1971 album Led Zeppelin IV.',
    difficulty: 'easy',
    points: 5,
  },
  // ... 4 more questions
]
```

That's it — the quiz will automatically appear on the home page under its category.

---

## ➕ Adding a New Category

1. Add the category type to `QuizCategory` in `quiz.model.ts`:

```typescript
export type QuizCategory = ... | 'music';
```

2. Add metadata to `CATEGORY_META` in `quizzes.ts`:

```typescript
music: {
  label: 'Music',
  icon: '🎵',
  color: '#831843',
  accentColor: '#f9a8d4',
  description: 'Rock, pop, jazz and everything in between',
}
```

The category card and filter tabs appear automatically.

---

## 📐 Routing

| Path | Component | Description |
|---|---|---|
| `/` | `HomeComponent` | Category grid + featured quizzes |
| `/quiz/:id` | `QuizComponent` | Quiz player (pre-start → play → complete) |
| `/result/:sessionId` | `ResultComponent` | Score, rank, answer review |
| `/history` | `HistoryComponent` | All sessions + per-category stats |

---

## 🎨 Design System

- **Font**: Space Mono (headings) + DM Sans (body)
- **Theme**: Deep dark (`#08090f`) with purple/blue gradient accents
- **Background**: CSS radial gradient mesh, fixed attachment
- **Color tokens**: CSS custom properties in `styles.css`
- **Difficulty colours**: Green (easy) · Yellow (medium) · Red (hard)
- **Rank system**: S → A → B → C → D → F based on percentage

---

## 🔌 Swapping Mock API for Real Backend

Replace the `of(...).pipe(delay(...))` calls in `QuizService` with real HTTP:

```typescript
// Before (mock)
getQuizzes(): Observable<Quiz[]> {
  return of(MOCK_QUIZZES).pipe(delay(300));
}

// After (real API)
getQuizzes(): Observable<Quiz[]> {
  return this.http.get<Quiz[]>(`${this.baseUrl}/quizzes`);
}
```

Inject `HttpClient` via `private http = inject(HttpClient)`.

The `appConfig` already includes `provideHttpClient()`.
