import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {

  private readonly THEME_KEY = 'cinematch-theme';

  private darkModeSubject = new BehaviorSubject<boolean>(false);

  darkMode$ = this.darkModeSubject.asObservable();

  constructor() {
    this.initializeTheme();
  }

  // Initialize theme from saved preference
  private initializeTheme(): void {
    const savedTheme = localStorage.getItem(this.THEME_KEY);

    const isDark = savedTheme === 'dark';

    this.applyTheme(isDark);
  }

  // Apply theme to the application
  private applyTheme(isDark: boolean): void {
    document.body.classList.toggle('dark', isDark);

    this.darkModeSubject.next(isDark);

    localStorage.setItem(
      this.THEME_KEY,
      isDark ? 'dark' : 'light'
    );
  }

  // Toggle between Light and Dark mode
  toggleTheme(): void {
    const currentTheme = this.darkModeSubject.value;

    this.applyTheme(!currentTheme);
  }

  // Explicitly set theme
  setDarkMode(isDark: boolean): void {
    this.applyTheme(isDark);
  }

  // Get current theme
  get isDarkMode(): boolean {
    return this.darkModeSubject.value;
  }
}