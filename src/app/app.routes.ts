import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./components/home/home').then(m => m.HomeComponent),
    title: 'QuizForge — Home',
  },
  {
    path: 'quiz/:id',
    loadComponent: () =>
      import('./components/quiz/quiz').then(m => m.QuizComponent),
    title: 'QuizForge — Play',
  },
  {
    path: 'result/:sessionId',
    loadComponent: () =>
      import('./components/results/results').then(m => m.ResultComponent),
    title: 'QuizForge — Result',
  },
  {
    path: 'history',
    loadComponent: () =>
      import('./components/history/history').then(m => m.HistoryComponent),
    title: 'QuizForge — History',
  },
  {
    path: '**',
    redirectTo: '',
  },
];
