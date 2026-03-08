import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class StorageService {
  private readonly PREFIX = 'quizapp_';

  /** Save a value to localStorage under a namespaced key */
  set<T>(key: string, value: T): void {
    try {
      localStorage.setItem(this.PREFIX + key, JSON.stringify(value));
    } catch (e) {
      console.error(`[StorageService] Failed to save "${key}":`, e);
    }
  }

  /** Retrieve and parse a stored value, or return the default */
  get<T>(key: string, defaultValue: T): T {
    try {
      const raw = localStorage.getItem(this.PREFIX + key);
      return raw !== null ? (JSON.parse(raw) as T) : defaultValue;
    } catch (e) {
      console.error(`[StorageService] Failed to read "${key}":`, e);
      return defaultValue;
    }
  }

  /** Remove a key from storage */
  remove(key: string): void {
    localStorage.removeItem(this.PREFIX + key);
  }

  /** Clear all quiz-app keys */
  clearAll(): void {
    Object.keys(localStorage)
      .filter(k => k.startsWith(this.PREFIX))
      .forEach(k => localStorage.removeItem(k));
  }

  /** Check whether a key exists */
  has(key: string): boolean {
    return localStorage.getItem(this.PREFIX + key) !== null;
  }
}
