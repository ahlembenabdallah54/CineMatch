import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';

import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonIcon,
  IonSpinner
} from '@ionic/angular';

import { addIcons } from 'ionicons';

import {
  arrowBackOutline,
  moonOutline,
  sunnyOutline,
  star,
  timeOutline,
  calendarOutline,
  filmOutline,
  bookOutline,
  informationCircleOutline
} from 'ionicons/icons';

import { MovieService, MovieDetails } from '../../services/movie';
import { ThemeService } from '../../services/theme.service';

@Component({
  selector: 'app-movie-details',
  templateUrl: './movie-details.page.html',
  styleUrls: ['./movie-details.page.scss'],
  imports: [
    CommonModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButton,
    IonIcon,
    IonSpinner
  ],
})
export class MovieDetailsPage implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private movieService = inject(MovieService);
  private cdr = inject(ChangeDetectorRef);
  private themeService = inject(ThemeService);

  movie: MovieDetails | null = null;
  loading = true;
  error = false;

  constructor() {
    addIcons({
      arrowBackOutline,
      moonOutline,
      sunnyOutline,
      star,
      timeOutline,
      calendarOutline,
      filmOutline,
      bookOutline,
      informationCircleOutline
    });
  }

  get isDark(): boolean {
    return this.themeService.isDarkMode;
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  ngOnInit(): void {
    const movieId = Number(this.route.snapshot.paramMap.get('id'));

    if (!movieId || isNaN(movieId)) {
      this.error = true;
      this.loading = false;
      this.cdr.detectChanges();
      return;
    }

    this.loadMovieDetails(movieId);
  }

  loadMovieDetails(movieId: number): void {
    this.loading = true;
    this.error = false;
    this.movie = null;
    this.cdr.detectChanges();

    this.movieService.getMovieDetails(movieId).subscribe({
      next: (movie) => {
        this.movie = movie;
        this.loading = false;
        this.error = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading movie details:', err);
        this.movie = null;
        this.loading = false;
        this.error = true;
        this.cdr.detectChanges();
      }
    });
  }

  getPosterUrl(): string {
    return this.movieService.getPosterUrl(
      this.movie?.poster_path ?? null
    );
  }

  getBackdropUrl(): string {
    return this.movieService.getBackdropUrl(
      this.movie?.backdrop_path ?? null
    );
  }

  goBack(): void {
    this.router.navigate(['/home']);
  }

  formatRuntime(runtime: number | null): string {
    if (!runtime) {
      return 'N/A';
    }

    const hours = Math.floor(runtime / 60);
    const minutes = runtime % 60;

    return hours > 0
      ? `${hours}h ${minutes}min`
      : `${minutes}min`;
  }
}
