
import {
  Component,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  IonHeader,
  IonToolbar,
  IonContent,
  IonButtons,
  IonButton,
  IonIcon
} from '@ionic/angular';

import { addIcons } from 'ionicons';

import {
  heart,
  heartOutline,
  trashOutline,
  homeOutline,
  star,
  arrowBackOutline,
  searchOutline,
  moonOutline,
  sunnyOutline,
  logOutOutline
} from 'ionicons/icons';

import { firstValueFrom } from 'rxjs';
import { Router } from '@angular/router';

import { AuthService } from '../../services/auth.service';
import { FavoriteService } from '../../services/favorite.service';
import { MovieService, MovieDetails } from '../../services/movie';
import { ThemeService } from '../../services/theme.service';

@Component({
  selector: 'app-favorites',
  templateUrl: './favorites.page.html',
  styleUrls: ['./favorites.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    DecimalPipe,
    IonHeader,
    IonToolbar,
    IonContent,
    IonButtons,
    IonButton,
    IonIcon
  ]
})
export class FavoritesPage {

  private authService = inject(AuthService);
  private favoriteService = inject(FavoriteService);
  private movieService = inject(MovieService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
private themeService = inject(ThemeService);


  favoriteMovies: MovieDetails[] = [];

  loading = true;
  errorMessage = '';

  userName = '';
  userPhoto = '';
  userRole = 'user';
  searchQuery = '';
  loadingLogout = false;

  removingMovieIds = new Set<number>();

  constructor() {
    addIcons({
      heart,
      heartOutline,
      trashOutline,
      homeOutline,
      star,
      arrowBackOutline,
      searchOutline,
      moonOutline,
      sunnyOutline,
      logOutOutline
    });
  }

  get userInitial(): string {
    return this.userName ? this.userName.charAt(0).toUpperCase() : '?';
  }

  get filteredFavoriteMovies(): MovieDetails[] {
    const query = this.searchQuery.trim().toLowerCase();
    if (!query) {
      return this.favoriteMovies;
    }

    return this.favoriteMovies.filter(movie =>
      movie.title.toLowerCase().includes(query)
    );
  }

  // Reload the page whenever the user opens it
  ionViewWillEnter(): void {
    this.loadPage();
  }

  async loadPage(): Promise<void> {
    await Promise.all([
      this.loadUserProfile(),
      this.loadFavorites()
    ]);
  }

  // Load the current user's profile
  async loadUserProfile(): Promise<void> {
    try {
      const profile = await this.authService.getCurrentUserProfile();

      if (profile) {
        this.userName =
          `${profile['firstName'] || ''} ${profile['lastName'] || ''}`.trim();

        this.userPhoto = profile['photoDataUrl'] || '';
        this.userRole = String(profile['role'] || 'user');
      }
    } catch (error) {
      console.error('Unable to load user profile:', error);
    } finally {
      this.cdr.detectChanges();
    }
  }

  // Load favorite IDs from Firestore and movie details from TMDB
  async loadFavorites(): Promise<void> {
    this.loading = true;
    this.errorMessage = '';

    try {
      const favoriteIds = await this.favoriteService.getFavoriteIds();

      if (favoriteIds.length === 0) {
        this.favoriteMovies = [];
        return;
      }

      const results = await Promise.all(
        favoriteIds.map(async (id) => {
          try {
            return await firstValueFrom(
              this.movieService.getMovieDetails(Number(id))
            );
          } catch (error) {
            console.error(`Unable to load movie ${id}:`, error);
            return null;
          }
        })
      );

      this.favoriteMovies = results.filter(
        (movie): movie is MovieDetails => movie !== null
      );

    } catch (error) {
      console.error('Unable to load favorite movies:', error);
      this.errorMessage = 'Unable to load your favorite movies. Please try again.';
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }

  // Get poster URL
  getPosterUrl(posterPath: string | null): string {
    return this.movieService.getPosterUrl(posterPath);
  }

  // Get release year
  getReleaseYear(movie: MovieDetails): string {
    return movie.release_date
      ? movie.release_date.substring(0, 4)
      : 'Unknown year';
  }

  // Open movie details
  openMovieDetails(movieId: number): void {
    this.router.navigate(['/movie-details', movieId]);
  }

  // Remove a movie from favorites
  async removeFavorite(movie: MovieDetails, event: Event): Promise<void> {
    event.stopPropagation();

    if (this.removingMovieIds.has(movie.id)) {
      return;
    }

    this.removingMovieIds.add(movie.id);
    this.cdr.detectChanges();

    try {
      await this.favoriteService.removeFavorite(String(movie.id));

      this.favoriteMovies = this.favoriteMovies.filter(
        item => item.id !== movie.id
      );

      console.log('Movie removed from favorites:', movie.title);

    } catch (error) {
      console.error('Unable to remove favorite:', error);
      this.errorMessage = 'Unable to remove this movie. Please try again.';
    } finally {
      this.removingMovieIds.delete(movie.id);
      this.cdr.detectChanges();
    }
  }

  // Return to Home
  goHome(): void {
    this.router.navigateByUrl('/home');
  }
    goBack(): void {
    this.router.navigate(['/home']);
  }

    onSearchChange(query: string): void {
      this.searchQuery = query;
    }

    clearSearch(): void {
      this.searchQuery = '';
    }

    async logout(): Promise<void> {
      this.loadingLogout = true;
      try {
        await this.authService.logout();
        await this.router.navigateByUrl('/login', { replaceUrl: true });
      } catch (error) {
        console.error('Unable to logout:', error);
      } finally {
        this.loadingLogout = false;
        this.cdr.detectChanges();
      }
    }
    toggleTheme(): void {
    this.themeService.toggleTheme();
  }
    get isDark(): boolean {
    return this.themeService.isDarkMode;
  }
}
