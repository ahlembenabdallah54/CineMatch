import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  ViewChild,
  inject
} from '@angular/core';
import { Router } from '@angular/router';

import { IonContent, IonIcon } from '@ionic/angular';

import { addIcons } from 'ionicons';
import {
  chevronBackOutline,
  chevronForwardOutline,
  closeOutline,
  heartOutline,
  menuOutline,
  moonOutline,
  optionsOutline,
  searchOutline,
  sunnyOutline
} from 'ionicons/icons';

import { Subscription } from 'rxjs';

import { AuthService } from '../services/auth.service';
import { MovieService, Movie, DiscoverFilters } from '../services/movie';
import { ThemeService } from '../services/theme.service';

interface GenreTile {
  id: number;
  name: string;
  image: string;
}

@Component({
  selector: 'app-landing',
  templateUrl: 'landing.page.html',
  styleUrls: ['landing.page.scss'],
  imports: [IonContent, IonIcon]
})
export class LandingPage implements OnInit, OnDestroy {

  constructor() {
    addIcons({
      chevronBackOutline,
      chevronForwardOutline,
      closeOutline,
      heartOutline,
      menuOutline,
      moonOutline,
      optionsOutline,
      searchOutline,
      sunnyOutline
    });
  }

  movieService = inject(MovieService);
  themeService = inject(ThemeService);

  private authService = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  @ViewChild(IonContent) private content?: IonContent;
  @ViewChild('heroMedia') private heroMedia?: ElementRef<HTMLElement>;

  // Wallpaper used under the hero and in the final call-to-action
  readonly wallpaper = 'assets/images/cinematch-wallpaper.png';

  // ---- Routes used by this page (change here if your paths differ) ----
  private readonly loginRoute = '/login';
  private readonly homeRoute = '/home';

  // ---- Page state ----
  isLoggedIn = false;
  scrolled = false;
  menuOpen = false;

  loading = true;
  loadFailed = false;

  // Real TMDB data
  private popular: Movie[] = [];
  heroSlides: Movie[] = [];
  featuredList: Movie[] = [];
  heroIndex = 0;
  featuredIndex = 0;

  // Genres shown on the landing page
  genreTiles: GenreTile[] = [
    { id: 28, name: 'Action', image: '' },
    { id: 35, name: 'Comedy', image: '' },
    { id: 18, name: 'Drama', image: '' },
    { id: 10749, name: 'Romance', image: '' },
    { id: 53, name: 'Thriller', image: '' },
    { id: 878, name: 'Science Fiction', image: '' },
    { id: 16, name: 'Animation', image: '' }
  ];

  selectedGenreId: number | null = null;
  private genreResults: Record<number, Movie[]> = {};

  // Genre names for the featured movie's meta line (TMDB genre ids)
  private readonly genreNames: Record<number, string> = {
    28: 'Action',
    12: 'Adventure',
    16: 'Animation',
    35: 'Comedy',
    80: 'Crime',
    99: 'Documentary',
    18: 'Drama',
    10751: 'Family',
    14: 'Fantasy',
    36: 'History',
    27: 'Horror',
    10402: 'Music',
    9648: 'Mystery',
    10749: 'Romance',
    878: 'Science Fiction',
    10770: 'TV Movie',
    53: 'Thriller',
    10752: 'War',
    37: 'Western'
  };

  private reducedMotion =
    typeof window !== 'undefined' &&
    !!window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  private heroTimer: ReturnType<typeof setInterval> | null = null;
  private subscriptions = new Subscription();

  // ==========================================
  // LIFECYCLE
  // ==========================================

  ngOnInit(): void {
    void this.checkSession();
    this.loadMovies();
    this.loadGenres();
  }

  // Ionic keeps pages alive while another page is on top,
  // so the slideshow is paused whenever this page is not visible.
  ionViewDidEnter(): void {
    this.startHeroTimer();
  }

  ionViewWillLeave(): void {
    this.stopHeroTimer();
    this.menuOpen = false;
  }

  ngOnDestroy(): void {
    this.stopHeroTimer();
    this.subscriptions.unsubscribe();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.menuOpen) {
      this.menuOpen = false;
    }
  }

  // ==========================================
  // SESSION
  // ==========================================

  // Signed-in visitors get a shortcut to Home instead of Get Started
  private async checkSession(): Promise<void> {
    try {
      const profile = await this.authService.getCurrentUserProfile();
      this.isLoggedIn = !!profile;
    } catch {
      this.isLoggedIn = false;
    } finally {
      this.cdr.detectChanges();
    }
  }

  // ==========================================
  // DATA (existing MovieService / TMDB)
  // ==========================================

  loadMovies(): void {
    this.loading = true;
    this.loadFailed = false;

    this.subscriptions.add(
      this.movieService.getPopularMovies().subscribe({
        next: (response) => {
          const results = response.results ?? [];
          const withBackdrop = results.filter(movie => !!movie.backdrop_path);

          this.popular = results;
          this.heroSlides = withBackdrop.slice(0, 5);

          // Prefer different movies from the hero, fall back to the same ones
          const featured = withBackdrop.slice(5, 10);
          this.featuredList = featured.length >= 3 ? featured : withBackdrop.slice(0, 5);

          this.heroIndex = 0;
          this.featuredIndex = 0;
          this.loading = false;

          this.startHeroTimer();
          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error('Landing page: popular movies failed to load', error);
          this.loading = false;
          this.loadFailed = true;
          this.cdr.detectChanges();
        }
      })
    );
  }

  // One request per genre: gives each tile its artwork and
  // caches the results so opening a genre is instant.
  private loadGenres(): void {
    for (const tile of this.genreTiles) {
      this.subscriptions.add(
        this.movieService.discoverMovies(this.discoverFilters(tile.id)).subscribe({
          next: (response) => {
            const results = response.results ?? [];

            this.genreResults[tile.id] = results;

            const cover =
              results.find(movie => !!movie.backdrop_path) ??
              results.find(movie => !!movie.poster_path);

            if (cover) {
              tile.image = this.backdrop(cover);
            }

            this.cdr.detectChanges();
          },
          error: (error) => {
            console.error('Landing page: genre failed to load', tile.name, error);
          }
        })
      );
    }
  }

  private discoverFilters(genreId: number): DiscoverFilters {
    return {
      genreId,
      releaseFrom: null,
      releaseTo: null,
      country: null,
      language: null,
      minRating: null,
      minVotes: 200,
      maxVotes: null,
      minRuntime: null,
      maxRuntime: null,
      sortBy: 'popularity.desc'
    };
  }

  // ==========================================
  // TEMPLATE HELPERS
  // ==========================================

  backdrop(movie: Movie): string {
    return (
      this.movieService.getBackdropUrl(movie.backdrop_path) ||
      this.movieService.getPosterUrl(movie.poster_path) ||
      ''
    );
  }

  poster(movie: Movie): string {
    return this.movieService.getPosterUrl(movie.poster_path) || '';
  }

  year(movie: Movie): string {
    return movie.release_date ? movie.release_date.slice(0, 4) : '';
  }

  genresOf(movie: Movie): string {
    return (movie.genre_ids ?? [])
      .map(id => this.genreNames[id])
      .filter(Boolean)
      .slice(0, 3)
      .join(', ');
  }

  // "2024, Action, Drama"
  metaOf(movie: Movie): string {
    return [this.year(movie), this.genresOf(movie)].filter(Boolean).join(', ');
  }

  get currentHero(): Movie | null {
    return this.heroSlides[this.heroIndex] ?? null;
  }

  // Poster row under the featured movie (only movies that have a poster)
  get rowMovies(): Movie[] {
    return this.popular.filter(movie => !!movie.poster_path);
  }

  get selectedGenre(): GenreTile | null {
    return this.genreTiles.find(tile => tile.id === this.selectedGenreId) ?? null;
  }

  get selectedGenreMovies(): Movie[] {
    if (this.selectedGenreId === null) {
      return [];
    }

    return (this.genreResults[this.selectedGenreId] ?? []).filter(movie => !!movie.poster_path);
  }

  // ==========================================
  // HERO SLIDESHOW
  // ==========================================

  private startHeroTimer(): void {
    this.stopHeroTimer();

    if (this.reducedMotion || this.heroSlides.length < 2) {
      return;
    }

    this.heroTimer = setInterval(() => {
      this.heroIndex = (this.heroIndex + 1) % this.heroSlides.length;
      this.cdr.detectChanges();
    }, 7000);
  }

  private stopHeroTimer(): void {
    if (this.heroTimer) {
      clearInterval(this.heroTimer);
      this.heroTimer = null;
    }
  }

  showHero(index: number): void {
    this.heroIndex = index;
    this.startHeroTimer();
  }

  selectFeatured(index: number): void {
    this.featuredIndex = index;
  }

  selectGenre(genreId: number): void {
    this.selectedGenreId = this.selectedGenreId === genreId ? null : genreId;
  }

  // ==========================================
  // SCROLLING
  // ==========================================

  onScroll(event: CustomEvent): void {
    const top: number = event.detail?.scrollTop ?? 0;
    const isScrolled = top > 24;

    // Light parallax on the hero artwork (skipped for reduced motion)
    if (!this.reducedMotion && this.heroMedia && top < 1200) {
      this.heroMedia.nativeElement.style.transform = `translate3d(0, ${Math.round(top * 0.16)}px, 0)`;
    }

    if (isScrolled !== this.scrolled) {
      this.scrolled = isScrolled;
      this.cdr.detectChanges();
    }
  }

  async scrollTo(sectionId: string): Promise<void> {
    this.menuOpen = false;

    const target = document.getElementById(sectionId);

    if (!target || !this.content) {
      return;
    }

    const scrollElement = await this.content.getScrollElement();

    const offset = sectionId === 'lp-top' ? 0 : 68;
    const top =
      target.getBoundingClientRect().top -
      scrollElement.getBoundingClientRect().top +
      scrollElement.scrollTop -
      offset;

    await this.content.scrollToPoint(0, Math.max(top, 0), this.reducedMotion ? 0 : 700);
  }

  // Arrow buttons for the horizontal poster rows
  scrollRow(row: HTMLElement, direction: number): void {
    row.scrollBy({
      left: direction * row.clientWidth * 0.85,
      behavior: this.reducedMotion ? 'auto' : 'smooth'
    });
  }

  // ==========================================
  // ACTIONS
  // ==========================================

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  // Movie details are for signed-in users; visitors are sent to Login first
  openMovie(movie: Movie): void {
    if (!this.isLoggedIn) {
      this.goLogin();
      return;
    }

    this.router.navigate(['/movie-details', movie.id]);
  }

  // Get Started leads to authentication (Login, with its link to Register)
  getStarted(): void {
    this.goLogin();
  }

  goLogin(): void {
    this.menuOpen = false;
    this.router.navigateByUrl(this.loginRoute);
  }

  // "Explore Movies": visitors go to Login, signed-in users go straight to Home
  exploreMovies(): void {
    if (this.isLoggedIn) {
      this.goHome();
    } else {
      this.goLogin();
    }
  }

  goHome(): void {
    this.menuOpen = false;
    this.router.navigateByUrl(this.homeRoute);
  }
}