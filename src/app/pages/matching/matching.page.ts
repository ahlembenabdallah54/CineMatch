import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';

import {
  IonHeader,
  IonToolbar,
  IonContent,
  IonButton,
  IonIcon,
  IonSpinner
} from '@ionic/angular';

import { addIcons } from 'ionicons';
import { Router } from '@angular/router';

import {
  peopleOutline,
  people,
  alertCircleOutline,
  refreshOutline,
  arrowBackOutline,
  moonOutline,
  sunnyOutline,
  sparklesOutline,
  ticketOutline,
  filmOutline,
  play,
  star
} from 'ionicons/icons';

import {
  MatchingService,
  MatchResult
} from '../../services/matching.service';
import { ThemeService } from '../../services/theme.service';

export interface MatchTier {
  key: 'perfect' | 'great' | 'good';
  label: string;
}

@Component({
  selector: 'app-matching',
  templateUrl: './matching.page.html',
  styleUrls: ['./matching.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonHeader,
    IonToolbar,
    IonContent,
    IonButton,
    IonIcon,
    IonSpinner
  ]
})
export class MatchingPage {

  private matchingService = inject(MatchingService);
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);
  private themeService = inject(ThemeService);

  matches: MatchResult[] = [];
  loading = false;
  errorMessage = '';

  constructor() {
    addIcons({
      peopleOutline,
      people,
      alertCircleOutline,
      refreshOutline,
      arrowBackOutline,
      moonOutline,
      sunnyOutline,
      sparklesOutline,
      ticketOutline,
      filmOutline,
      play,
      star
    });
  }

  // Load matches whenever the page is entered.
  ionViewWillEnter(): void {
    this.loadMatches();
  }

  // Retrieve matching users.
  async loadMatches(): Promise<void> {
    this.loading = true;
    this.errorMessage = '';

    try {
      this.matches = await this.matchingService.getMatches();
    } catch (error) {
      console.error('Failed to load matches:', error);
      this.errorMessage = 'Unable to load matching users. Please try again.';
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }

  // Open the public profile of a match.
  openProfile(match: MatchResult): void {
    this.router.navigate(['/member', match.uid]);
  }

  // The service already returns matchScore on a 0-100 scale.
  getScore(match: MatchResult): number {
    const raw = Number(match.matchScore);
    if (!Number.isFinite(raw)) {
      return 0;
    }
    return Math.max(0, Math.min(100, Math.round(raw)));
  }

  // Maps a score to a tier. `key` becomes the CSS class `tier--<key>`,
  // matching .tier--perfect / .tier--great / .tier--good in the SCSS.
  // Every match is above 75, so the tiers sit between 75 and 100.
  getTier(score: number): MatchTier {
    if (score >= 95) {
      return { key: 'perfect', label: 'Perfect match' };
    }
    if (score >= 85) {
      return { key: 'great', label: 'Great match' };
    }
    return { key: 'good', label: 'Good match' };
  }

  // Generate initials when a user has no profile photo.
  getInitials(displayName: string | null | undefined): string {
    const name = displayName?.trim();
    if (!name) {
      return 'CM';
    }

    return name
      .split(' ')
      .filter(part => part.length > 0)
      .map(part => part.charAt(0).toUpperCase())
      .slice(0, 2)
      .join('');
  }

  // Retry loading matches.
  retry(): void {
    this.loadMatches();
  }

  goBack(): void {
    this.router.navigateByUrl('/home');
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  get isDark(): boolean {
    return this.themeService.isDarkMode;
  }
}