import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom, forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import {
  IonHeader,
  IonToolbar,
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
  filmOutline,
  sparklesOutline,
  alertCircleOutline,
  refreshOutline,
  searchOutline
} from 'ionicons/icons';

import { MatchingService } from '../../services/matching.service';
import { MovieService } from '../../services/movie';
import { ThemeService } from '../../services/theme.service';
import { MatchProfile } from '../../models/match-profile.model';

interface ProfileMovie {
  id: number;
  title: string;
  posterUrl: string;
  year: string;
  shared: boolean;
}

type PageState = 'loading' | 'ready' | 'notFound' | 'error';

@Component({
  selector: 'app-member-profile',
  templateUrl: './member-profile.page.html',
  styleUrls: ['./member-profile.page.scss'],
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
export class MemberProfilePage {

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private matchingService = inject(MatchingService);
  private movieService = inject(MovieService);
  private themeService = inject(ThemeService);

  // Limits TMDB requests: shared movies come first, then the rest.
  private readonly MAX_MOVIES_SHOWN = 12;

  state: PageState = 'loading';
  errorMessage = '';

  profile: MatchProfile | null = null;
  isOwnProfile = false;

  // null when the compatibility cannot be calculated
  // (own profile, or the current user has no matching profile yet).
  score: number | null = null;

  sharedGenres: string[] = [];
  sharedActorCount = 0;
  sharedMovieCount = 0;
  genres: string[] = [];
  movies: ProfileMovie[] = [];
  hasMoreMovies = false;

  constructor() {
    addIcons({
      arrowBackOutline,
      moonOutline,
      sunnyOutline,
      filmOutline,
      sparklesOutline,
      alertCircleOutline,
      refreshOutline,
      searchOutline
    });
  }

  ionViewWillEnter(): void {
    this.load();
  }

  async load(): Promise<void> {
    this.state = 'loading';
    this.errorMessage = '';
    this.cdr.detectChanges();

    const uid = this.route.snapshot.paramMap.get('uid');

    if (!uid) {
      this.state = 'notFound';
      this.cdr.detectChanges();
      return;
    }

    try {
      const [me, other] = await Promise.all([
        this.matchingService.getCurrentMatchProfile(),
        this.matchingService.getMatchProfile(uid)
      ]);

      if (!other) {
        this.state = 'notFound';
        return;
      }

      this.profile = other;
      this.isOwnProfile = !!me && me.uid === other.uid;

      const otherMovieIds = other.favoriteMovieIds ?? [];
      const otherGenreIds = other.genreIds ?? [];

      // Compatibility and shared interests use real data only.
      let sharedMovieIds: number[] = [];
      let sharedGenreIds: number[] = [];

      this.score = null;
      this.sharedActorCount = 0;

      if (me && !this.isOwnProfile) {
        this.score = Math.round(this.matchingService.calculateMatchScore(me, other));

        const myMovies = new Set(me.favoriteMovieIds ?? []);
        const myGenres = new Set(me.genreIds ?? []);
        const myActors = new Set(me.actorIds ?? []);

        sharedMovieIds = otherMovieIds.filter(id => myMovies.has(id));
        sharedGenreIds = otherGenreIds.filter(id => myGenres.has(id));
        this.sharedActorCount = (other.actorIds ?? []).filter(id => myActors.has(id)).length;
      }

      this.sharedMovieCount = sharedMovieIds.length;

      // Genre names (TMDB only returns IDs in the profile).
      const genreMap = await this.loadGenreMap();
      const toName = (id: number) => genreMap.get(id);
      const isName = (name: string | undefined): name is string => !!name;

      this.genres = otherGenreIds.map(toName).filter(isName);
      this.sharedGenres = sharedGenreIds.map(toName).filter(isName);

      // Movie details: shared movies first, then the others.
      const sharedSet = new Set(sharedMovieIds);
      const orderedIds = [
        ...sharedMovieIds,
        ...otherMovieIds.filter(id => !sharedSet.has(id))
      ];
      this.hasMoreMovies = orderedIds.length > this.MAX_MOVIES_SHOWN;
      this.movies = await this.loadMovies(
        orderedIds.slice(0, this.MAX_MOVIES_SHOWN),
        sharedSet
      );

      this.state = 'ready';
    } catch (error) {
      console.error('Failed to load member profile:', error);
      this.errorMessage = 'We could not load this profile. Please try again.';
      this.state = 'error';
    } finally {
      this.cdr.detectChanges();
    }
  }

  private async loadGenreMap(): Promise<Map<number, string>> {
    try {
      const response = await firstValueFrom(this.movieService.getGenres());
      return new Map(response.genres.map(genre => [genre.id, genre.name]));
    } catch (error) {
      console.error('Failed to load genre names:', error);
      return new Map();
    }
  }

  private async loadMovies(
    ids: number[],
    sharedSet: Set<number>
  ): Promise<ProfileMovie[]> {

    if (ids.length === 0) {
      return [];
    }

    const results = await firstValueFrom(
      forkJoin(
        ids.map(id =>
          this.movieService.getMovieDetails(id).pipe(
            catchError(() => of(null))
          )
        )
      )
    );

    const movies: ProfileMovie[] = [];

    for (const movie of results) {
      if (!movie) {
        continue;
      }
      movies.push({
        id: movie.id,
        title: movie.title,
        posterUrl: this.movieService.getPosterUrl(movie.poster_path),
        year: movie.release_date ? movie.release_date.slice(0, 4) : '',
        shared: sharedSet.has(movie.id)
      });
    }

    return movies;
  }

  // Plain-language reason built only from what both profiles share.
  get matchReason(): string {
    if (this.score === null) {
      return '';
    }

    const parts: string[] = [];

    if (this.sharedMovieCount > 0) {
      parts.push(
        `${this.sharedMovieCount} favorite ${this.sharedMovieCount === 1 ? 'movie' : 'movies'}`
      );
    }
    if (this.sharedGenres.length > 0) {
      parts.push(
        `${this.sharedGenres.length} ${this.sharedGenres.length === 1 ? 'genre' : 'genres'}`
      );
    }
    if (this.sharedActorCount > 0) {
      parts.push(
        `${this.sharedActorCount} ${this.sharedActorCount === 1 ? 'actor' : 'actors'}`
      );
    }

    if (parts.length === 0) {
      return 'You have no exact movies, genres or actors in common. This score comes from favorites released around the same years.';
    }

    return `You both like ${this.joinList(parts)}.`;
  }

  private joinList(items: string[]): string {
    if (items.length === 1) {
      return items[0];
    }
    return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
  }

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

  trackByMovieId(_index: number, movie: ProfileMovie): number {
    return movie.id;
  }

  retry(): void {
    this.load();
  }

  goBack(): void {
    this.router.navigateByUrl('/matching');
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  get isDark(): boolean {
    return this.themeService.isDarkMode;
  }
}