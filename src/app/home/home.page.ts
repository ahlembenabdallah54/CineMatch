import { Component, inject, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonButton,
  IonIcon
} from '@ionic/angular';

import { AuthService } from '../services/auth.service';
import { MovieService, Movie } from '../services/movie';
import { Router } from '@angular/router';

import { addIcons } from 'ionicons';
import { logOutOutline, searchOutline } from 'ionicons/icons';

import {
  Subject,
  Subscription,
  debounceTime,
  distinctUntilChanged,
  switchMap
} from 'rxjs';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [
    FormsModule,
    IonIcon,
    IonButton,
    IonButtons,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    DecimalPipe
  ],
})
export class HomePage implements OnInit, OnDestroy {

  constructor() {
    addIcons({ logOutOutline, searchOutline });
  }

  private authService = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  movieService = inject(MovieService);

  loadingLogout = false;
  loadingMovies = true;

  movies: Movie[] = [];

  searchQuery = '';
  isSearching = false;

  private searchSubject = new Subject<string>();
  private searchSubscription?: Subscription;

  ngOnInit(): void {
    this.loadPopularMovies();

    this.searchSubscription = this.searchSubject.pipe(
      debounceTime(400),
      distinctUntilChanged(),

      switchMap((query) => {
        this.loadingMovies = true;
        this.cdr.detectChanges();

        if (!query.trim()) {
          this.isSearching = false;
          return this.movieService.getPopularMovies();
        }

        this.isSearching = true;
        return this.movieService.searchMovies(query);
      })
    ).subscribe({
      next: (response) => {
        this.movies = response.results;
        this.loadingMovies = false;

        this.cdr.detectChanges();

        console.log('Movies loaded:', response.results);
        console.log('Loading state:', this.loadingMovies);
        console.log('Movies count:', this.movies.length);
      },
      error: (error) => {
        console.error('Movie API error:', error);
        this.movies = [];
        this.loadingMovies = false;

        this.cdr.detectChanges();
      }
    });
  }

  ngOnDestroy(): void {
    this.searchSubscription?.unsubscribe();
  }

  // Automatically search while typing
  onSearchChange(query: string): void {
    this.searchQuery = query;
    this.searchSubject.next(query);
  }

  // Load popular movies
  loadPopularMovies(): void {
    this.loadingMovies = true;
    this.isSearching = false;

    this.movieService.getPopularMovies().subscribe({
      next: (response) => {
        this.movies = response.results;
        this.loadingMovies = false;

        this.cdr.detectChanges();

        console.log('Popular movies:', response.results);
        console.log('Loading state:', this.loadingMovies);
        console.log('Movies count:', this.movies.length);
      },
      error: (error) => {
        console.error('Popular movies API error:', error);
        this.movies = [];
        this.loadingMovies = false;

        this.cdr.detectChanges();
      }
    });
  }

  // Clear search
  clearSearch(): void {
    this.searchQuery = '';
    this.isSearching = false;
    this.searchSubject.next('');
  }

  // Open movie details
  openMovieDetails(movieId: number): void {
    this.router.navigate(['/movie-details', movieId]);
  }

  // Logout
  async logout(): Promise<void> {
    this.loadingLogout = true;

    try {
      await this.authService.logout();
      await this.router.navigateByUrl('/login', { replaceUrl: true });
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      this.loadingLogout = false;
    }
  }
}