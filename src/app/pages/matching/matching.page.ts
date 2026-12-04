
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
  sunnyOutline
} from 'ionicons/icons';

import {
  MatchingService,
  MatchResult
} from '../../services/matching.service';
import { ThemeService } from '../../services/theme.service';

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
      sunnyOutline
    });
  }

  // Load matches whenever the page is entered.
  ionViewWillEnter(): void {
    this.loadMatches();
  }

  // Retrieve matching users.
  async loadMatches(): Promise<void> {

    console.log('PAGE 1: Loading matches...');

    this.loading = true;
    this.errorMessage = '';

    try {

      const results = await this.matchingService.getMatches();

      console.log('PAGE 2: Received results:', results);
      console.log('PAGE 3: Number of matches:', results.length);

      this.matches = results;

    } catch (error) {

      console.error('PAGE ERROR:', error);

      this.errorMessage =
        'Unable to load matching users. Please try again.';

    } finally {

      this.loading = false;

      console.log('PAGE 4: Loading finished.');
      console.log('PAGE 5: Matches displayed:', this.matches.length);
      this.cdr.detectChanges();
    }
  }

  // Generate initials when a user has no profile photo.
  getInitials(displayName: string | null | undefined): string {
    const name = displayName?.trim();
    if (!name) {
      return 'CM';
    }

    return name
      .split(' ')
      .filter(name => name.length > 0)
      .map(name => name.charAt(0).toUpperCase())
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
