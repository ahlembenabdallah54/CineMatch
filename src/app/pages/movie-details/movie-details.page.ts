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
  playOutline
} from 'ionicons/icons';

import { MovieService, MovieDetails } from '../../services/movie';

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

  movie: MovieDetails | null = null;

  loading = true;
  error = false;

  constructor() {
    addIcons({
      arrowBackOutline,
      playOutline
    });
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

  // Load movie details from TMDB
  loadMovieDetails(movieId: number): void {
    this.loading = true;
    this.error = false;
    this.movie = null;

    this.cdr.detectChanges();

    this.movieService.getMovieDetails(movieId).subscribe({
      next: (movie) => {
        console.log('Movie details received:', movie);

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

  // Get poster URL
  getPosterUrl(): string {
    return this.movieService.getPosterUrl(
      this.movie?.poster_path ?? null
    );
  }

  // Get backdrop URL
  getBackdropUrl(): string {
    return this.movieService.getBackdropUrl(
      this.movie?.backdrop_path ?? null
    );
  }

  // Go back to Home
  goBack(): void {
    this.router.navigate(['/home']);
  }

  // Format runtime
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