import { Component } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="nav">
      <a routerLink="/" class="nav__logo">
        <span class="nav__logo-icon">⚡</span>
        <span class="nav__logo-text">QuizForge</span>
      </a>
      <nav class="nav__links">
        <a routerLink="/" routerLinkActive="nav__link--active" [routerLinkActiveOptions]="{exact:true}" class="nav__link">Home</a>
        <a routerLink="/history" routerLinkActive="nav__link--active" class="nav__link">History</a>
      </nav>
    </header>

    <main class="main-content">
      <router-outlet />
    </main>
  `,
  styles: [`
    :host { display: block; min-height: 100vh; background: var(--bg-primary); }

    .nav {
      position: sticky; top: 0; z-index: 100;
      display: flex; align-items: center; justify-content: space-between;
      padding: 1rem 2rem;
      background: rgba(10, 10, 20, 0.8);
      backdrop-filter: blur(20px);
      border-bottom: 1px solid rgba(255,255,255,0.06);
    }
    .nav__logo {
      display: flex; align-items: center; gap: 0.5rem;
      text-decoration: none; color: inherit;
    }
    .nav__logo-icon { font-size: 1.4rem; }
    .nav__logo-text {
      font-family: 'Space Mono', monospace;
      font-size: 1.1rem; font-weight: 700;
      background: linear-gradient(135deg, #fff 0%, #a78bfa 100%);
      -webkit-background-clip: text; -webkit-text-fill-color: transparent;
      background-clip: text;
    }
    .nav__links { display: flex; gap: 0.5rem; }
    .nav__link {
      padding: 0.4rem 1rem; border-radius: 20px;
      text-decoration: none; color: rgba(255,255,255,0.6);
      font-size: 0.9rem; font-weight: 500;
      transition: all 0.2s;
      border: 1px solid transparent;
    }
    .nav__link:hover { color: #fff; border-color: rgba(255,255,255,0.15); }
    .nav__link--active { color: #fff; border-color: rgba(167,139,250,0.4); background: rgba(167,139,250,0.1); }

    .main-content { max-width: 1280px; margin: 0 auto; padding: 2rem; }

    @media (max-width: 600px) {
      .nav { padding: 0.75rem 1rem; }
      .main-content { padding: 1rem; }
    }
  `],
})
export class AppComponent {}
