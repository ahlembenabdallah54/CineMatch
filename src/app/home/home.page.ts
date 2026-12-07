import { Component, inject, OnInit, OnDestroy, ChangeDetectorRef, HostListener } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  IonContent,
  IonIcon
} from '@ionic/angular';

import { AuthService } from '../services/auth.service';
import { MovieService, Movie, DiscoverFilters, MovieResponse } from '../services/movie';
import { ThemeService } from '../services/theme.service';
import { Router, RouterLink } from '@angular/router';

import { addIcons } from 'ionicons';
import {
  logOutOutline,
  searchOutline,
  moonOutline,
  sunnyOutline,
  heart,
  heartOutline,
  peopleOutline,
  appsOutline,
  flashOutline,
  compassOutline,
  colorPaletteOutline,
  happyOutline,
  fingerPrintOutline,
  videocamOutline,
  ticketOutline,
  sparklesOutline,
  skullOutline,
  rocketOutline,
  eyeOutline,
  helpCircleOutline,
  musicalNotesOutline,
  albumsOutline,
  calendarOutline,
  earthOutline,
  languageOutline,
  layersOutline,
  trendingUpOutline,
  ribbonOutline,
  diamondOutline,
  filmOutline,
  timerOutline,
  hourglassOutline,
  closeOutline,
  refreshOutline,
  optionsOutline,
  swapVerticalOutline,
  chevronBackOutline,
  chevronForwardOutline
} from 'ionicons/icons';

import {
  Subject,
  Subscription,
  catchError,
  debounceTime,
  distinctUntilChanged,
  of,
  switchMap
} from 'rxjs';

import { FavoriteService } from '../services/favorite.service';

type FilterTab = 'genre' | 'year' | 'country' | 'language' | 'collection';
type SortKey = 'popular' | 'top' | 'newest';
type PillKey = FilterTab | 'sort';

interface YearOption {
  id: string;
  label: string;
  from: string | null;
  to: string | null;
}

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [
    FormsModule,
    IonIcon,
    IonContent,
    DecimalPipe,
    RouterLink
  ],
})
export class HomePage implements OnInit, OnDestroy {

  constructor() {
    addIcons({
      logOutOutline,
      searchOutline,
      moonOutline,
      sunnyOutline,
      heart,
      heartOutline,
      peopleOutline,
      appsOutline,
      flashOutline,
      compassOutline,
      colorPaletteOutline,
      happyOutline,
      fingerPrintOutline,
      videocamOutline,
      ticketOutline,
      sparklesOutline,
      skullOutline,
      rocketOutline,
      eyeOutline,
      helpCircleOutline,
      musicalNotesOutline,
      albumsOutline,
      calendarOutline,
      earthOutline,
      languageOutline,
      layersOutline,
      trendingUpOutline,
      ribbonOutline,
      diamondOutline,
      filmOutline,
      timerOutline,
      hourglassOutline,
      closeOutline,
      refreshOutline,
      optionsOutline,
      swapVerticalOutline,
      chevronBackOutline,
      chevronForwardOutline
    });
  }

  private authService = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  movieService = inject(MovieService);

  // Theme service
  themeService = inject(ThemeService);

  loadingLogout = false;
  showLogoutConfirmation = false;
  loadingMovies = true;

  movies: Movie[] = [];

  // The two wide banners at the top. They always show today's most popular
  // movies, so they stay in place while genre / year filters change the row below.
  featuredMovies: Movie[] = [];

  // ==========================================
  // DISCOVER STUDIO (filters)
  // ==========================================

  // Filter tabs
  filterTabs: { id: FilterTab; label: string; icon: string }[] = [
    { id: 'genre', label: 'Genre', icon: 'albums-outline' },
    { id: 'year', label: 'Year', icon: 'calendar-outline' },
    { id: 'country', label: 'Country', icon: 'earth-outline' },
    { id: 'language', label: 'Language', icon: 'language-outline' },
    { id: 'collection', label: 'Collection', icon: 'layers-outline' }
  ];

  // Genres are shown as chips, so the "More filters" panel only needs these tabs
  moreTabs = this.filterTabs.filter(tab => tab.id !== 'genre');

  activeTab: FilterTab | null = null;

  // UI state for the "More filters" panel, the sort menu and the search field
  filtersOpen = false;
  sortOpen = false;
  searchFocused = false;

  // Genres supported by TMDB (icon is display only)
  categories: { id: number | null; name: string; icon: string }[] = [
    { id: null, name: 'All', icon: 'apps-outline' },
    { id: 28, name: 'Action', icon: 'flash-outline' },
    { id: 12, name: 'Adventure', icon: 'compass-outline' },
    { id: 16, name: 'Animation', icon: 'color-palette-outline' },
    { id: 35, name: 'Comedy', icon: 'happy-outline' },
    { id: 80, name: 'Crime', icon: 'finger-print-outline' },
    { id: 99, name: 'Documentary', icon: 'videocam-outline' },
    { id: 18, name: 'Drama', icon: 'ticket-outline' },
    { id: 10751, name: 'Family', icon: 'people-outline' },
    { id: 14, name: 'Fantasy', icon: 'sparkles-outline' },
    { id: 36, name: 'History', icon: 'hourglass-outline' },
    { id: 27, name: 'Horror', icon: 'skull-outline' },
    { id: 10402, name: 'Music', icon: 'musical-notes-outline' },
    { id: 9648, name: 'Mystery', icon: 'help-circle-outline' },
    { id: 10749, name: 'Romance', icon: 'heart-outline' },
    { id: 878, name: 'Sci-Fi', icon: 'rocket-outline' },
    { id: 53, name: 'Thriller', icon: 'eye-outline' }
  ];

  // Release years and decades
  yearOptions: YearOption[] = this.buildYearOptions();

  // Countries of origin (TMDB origin country codes)
  countries: { code: string | null; name: string; badge: string }[] = [
    { code: null, name: 'Anywhere', badge: 'ALL' },
    { code: 'TN', name: 'Tunisia', badge: 'TN' },
    { code: 'EG', name: 'Egypt', badge: 'EG' },
    { code: 'MA', name: 'Morocco', badge: 'MA' },
    { code: 'FR', name: 'France', badge: 'FR' },
    { code: 'US', name: 'United States', badge: 'US' },
    { code: 'GB', name: 'United Kingdom', badge: 'GB' },
    { code: 'KR', name: 'South Korea', badge: 'KR' },
    { code: 'JP', name: 'Japan', badge: 'JP' },
    { code: 'IN', name: 'India', badge: 'IN' },
    { code: 'ES', name: 'Spain', badge: 'ES' },
    { code: 'IT', name: 'Italy', badge: 'IT' },
    { code: 'DE', name: 'Germany', badge: 'DE' },
    { code: 'TR', name: 'Turkey', badge: 'TR' }
  ];

  // Original languages
  languages: { code: string | null; name: string; badge: string }[] = [
    { code: null, name: 'Any language', badge: 'ALL' },
    { code: 'en', name: 'English', badge: 'EN' },
    { code: 'ar', name: 'Arabic', badge: 'AR' },
    { code: 'fr', name: 'French', badge: 'FR' },
    { code: 'ko', name: 'Korean', badge: 'KO' },
    { code: 'ja', name: 'Japanese', badge: 'JA' },
    { code: 'hi', name: 'Hindi', badge: 'HI' },
    { code: 'es', name: 'Spanish', badge: 'ES' },
    { code: 'it', name: 'Italian', badge: 'IT' },
    { code: 'de', name: 'German', badge: 'DE' },
    { code: 'tr', name: 'Turkish', badge: 'TR' }
  ];

  // Collections (ready-made browsing modes)
  collections: {
    id: string;
    name: string;
    icon: string;
    hint: string;
    sort?: SortKey;
  }[] = [
    { id: 'trending', name: 'Trending', icon: 'trending-up-outline', hint: 'What everyone is watching right now' },
    { id: 'top', name: 'Top rated', icon: 'ribbon-outline', hint: 'Best scores from thousands of votes', sort: 'top' },
    { id: 'gems', name: 'Hidden gems', icon: 'diamond-outline', hint: 'Highly rated, under the radar', sort: 'top' },
    { id: 'new', name: 'New this season', icon: 'sparkles-outline', hint: 'Released in the last 60 days', sort: 'newest' },
    { id: 'classics', name: 'Classics', icon: 'film-outline', hint: 'Timeless films before the year 2000', sort: 'top' },
    { id: 'quick', name: 'Quick watch', icon: 'timer-outline', hint: 'Under 95 minutes' },
    { id: 'epic', name: 'Epic', icon: 'hourglass-outline', hint: 'Long and immersive, 150+ minutes' }
  ];

  sortOptions: { id: SortKey; label: string }[] = [
    { id: 'popular', label: 'Popular' },
    { id: 'top', label: 'Top rated' },
    { id: 'newest', label: 'Newest' }
  ];

  // Current selections
  selectedGenreId: number | null = null;
  selectedYearId = 'any';
  selectedCountry: string | null = null;
  selectedLanguage: string | null = null;
  selectedCollectionId = 'trending';
  sortKey: SortKey = 'popular';

  searchQuery = '';
  isSearching = false;

  // Navbar user info (display only)
  userName = '';
  userPhoto = '';
  userRole = 'user';

  private searchSubject = new Subject<string>();
  private searchSubscription?: Subscription;

  private filterSubject = new Subject<void>();
  private filterSubscription?: Subscription;

  private favoriteService = inject(FavoriteService);

  // IDs of the user's favorite movies
  favoriteIds = new Set<string>();

  // IDs of movies currently being updated
  updatingFavoriteIds = new Set<string>();

  // First letter shown when the user has no photo
  get userInitial(): string {
    return this.userName ? this.userName.charAt(0).toUpperCase() : '?';
  }

  // ==========================================
  // FILTER STATE HELPERS
  // ==========================================

  get currentYearOption(): YearOption {
    return this.yearOptions.find(year => year.id === this.selectedYearId)
      ?? this.yearOptions[0];
  }

  get hasActiveFilters(): boolean {
    return this.selectedGenreId !== null
      || this.selectedYearId !== 'any'
      || this.selectedCountry !== null
      || this.selectedLanguage !== null
      || this.selectedCollectionId !== 'trending'
      || this.sortKey !== 'popular';
  }

  // Removable pills shown under the filter rail
  get activePills(): { key: PillKey; label: string }[] {
    const pills: { key: PillKey; label: string }[] = [];

    if (this.selectedGenreId !== null) {
      pills.push({ key: 'genre', label: this.tabValue('genre') });
    }
    if (this.selectedYearId !== 'any') {
      pills.push({ key: 'year', label: this.tabValue('year') });
    }
    if (this.selectedCountry !== null) {
      pills.push({ key: 'country', label: this.tabValue('country') });
    }
    if (this.selectedLanguage !== null) {
      pills.push({ key: 'language', label: this.tabValue('language') });
    }
    if (this.selectedCollectionId !== 'trending') {
      pills.push({ key: 'collection', label: this.tabValue('collection') });
    }
    if (this.sortKey !== 'popular') {
      const sort = this.sortOptions.find(option => option.id === this.sortKey);
      pills.push({ key: 'sort', label: sort ? 'Sorted: ' + sort.label : 'Sorted' });
    }

    return pills;
  }

  // Genre is already visible as the active chip, so it is left out of the pills
  get extraPills(): { key: PillKey; label: string }[] {
    return this.activePills.filter(pill => pill.key !== 'genre');
  }

  // True when something inside the "More filters" panel is set
  get moreFiltersSet(): boolean {
    return this.selectedYearId !== 'any'
      || this.selectedCountry !== null
      || this.selectedLanguage !== null
      || this.selectedCollectionId !== 'trending';
  }

  // Title above the posters, e.g. "Trending in Animation"
  get sectionTitle(): string {
    if (this.isSearching) {
      return 'Search results';
    }

    if (!this.hasActiveFilters) {
      return 'Popular movies';
    }

    const genre = this.selectedGenreId !== null ? this.tabValue('genre') : null;
    const others = this.extraPills.map(pill => pill.label);

    if (genre && others.length === 0) {
      return 'Trending in ' + genre;
    }

    return [genre, ...others].filter(Boolean).join(' · ');
  }

  // Country, language and collections need the browse endpoint, so they are
  // not available while a title search is active
  get isTabLimited(): boolean {
    return this.isSearching
      && (this.activeTab === 'country'
        || this.activeTab === 'language'
        || this.activeTab === 'collection');
  }

  // Movies shown in the grid. Browse results are already filtered by TMDB;
  // search results are filtered locally by genre and year.
  get filteredMovies(): Movie[] {
    if (!this.isSearching) {
      return this.movies;
    }

    const year = this.currentYearOption;

    return this.movies.filter(movie => {
      if (
        this.selectedGenreId !== null &&
        !movie.genre_ids?.includes(this.selectedGenreId)
      ) {
        return false;
      }

      if (year.from && year.to) {
        const date = movie.release_date;

        if (!date || date < year.from || date > year.to) {
          return false;
        }
      }

      return true;
    });
  }

  // Short value shown on each tab
  tabValue(tab: FilterTab): string {
    switch (tab) {
      case 'genre':
        return this.selectedGenreId === null
          ? 'All genres'
          : this.categories.find(c => c.id === this.selectedGenreId)?.name ?? 'All genres';
      case 'year':
        return this.currentYearOption.label;
      case 'country':
        return this.countries.find(c => c.code === this.selectedCountry)?.name ?? 'Anywhere';
      case 'language':
        return this.languages.find(l => l.code === this.selectedLanguage)?.name ?? 'Any language';
      case 'collection':
        return this.collections.find(c => c.id === this.selectedCollectionId)?.name ?? 'Trending';
    }
  }

  // True when a tab has a non-default value
  tabIsSet(tab: FilterTab): boolean {
    switch (tab) {
      case 'genre': return this.selectedGenreId !== null;
      case 'year': return this.selectedYearId !== 'any';
      case 'country': return this.selectedCountry !== null;
      case 'language': return this.selectedLanguage !== null;
      case 'collection': return this.selectedCollectionId !== 'trending';
    }
  }

  // Show the options of the selected filter tab
  setTab(tab: FilterTab): void {
    this.activeTab = tab;
  }

  // Open / close the "More filters" panel (year, country, language, collection)
  toggleFilters(): void {
    this.filtersOpen = !this.filtersOpen;

    if (this.filtersOpen && (this.activeTab === null || this.activeTab === 'genre')) {
      this.activeTab = 'year';
    }
  }

  // Open / close the sort menu
  toggleSort(event: Event): void {
    event.stopPropagation();
    this.sortOpen = !this.sortOpen;
  }

  chooseSort(sort: SortKey): void {
    this.sortOpen = false;
    this.setSort(sort);
  }

  // Click anywhere else closes the sort menu
  @HostListener('document:click')
  closeSort(): void {
    if (this.sortOpen) {
      this.sortOpen = false;
    }
  }

  // Scroll the horizontal poster row with the arrow buttons
  scrollRail(rail: HTMLElement, direction: number): void {
    rail.scrollBy({ left: direction * rail.clientWidth * 0.85, behavior: 'smooth' });
  }

  // Select a genre
  selectCategory(genreId: number | null): void {
    this.selectedGenreId = genreId;
    this.applyFilters();
  }

  selectYear(yearId: string): void {
    this.selectedYearId = yearId;
    this.applyFilters();
  }

  selectCountry(code: string | null): void {
    this.selectedCountry = code;
    this.applyFilters();
  }

  selectLanguage(code: string | null): void {
    this.selectedLanguage = code;
    this.applyFilters();
  }

  selectCollection(collectionId: string): void {
    this.selectedCollectionId = collectionId;

    const collection = this.collections.find(c => c.id === collectionId);
    this.sortKey = collection?.sort ?? 'popular';

    this.applyFilters();
  }

  setSort(sort: SortKey): void {
    this.sortKey = sort;
    this.applyFilters();
  }

  // Remove one filter (from its pill)
  removeFilter(key: PillKey): void {
    switch (key) {
      case 'genre': this.selectedGenreId = null; break;
      case 'year': this.selectedYearId = 'any'; break;
      case 'country': this.selectedCountry = null; break;
      case 'language': this.selectedLanguage = null; break;
      case 'collection': this.selectedCollectionId = 'trending'; break;
      case 'sort': this.sortKey = 'popular'; break;
    }

    this.applyFilters();
  }

  resetFilters(): void {
    this.selectedGenreId = null;
    this.selectedYearId = 'any';
    this.selectedCountry = null;
    this.selectedLanguage = null;
    this.selectedCollectionId = 'trending';
    this.sortKey = 'popular';

    this.applyFilters();
  }

  // Reload movies after a filter changes. While a title search is active the
  // grid is filtered locally instead.
  private applyFilters(): void {
    if (this.searchQuery.trim()) {
      this.cdr.detectChanges();
      return;
    }

    this.loadingMovies = true;
    this.cdr.detectChanges();

    this.filterSubject.next();
  }

  // Translate the current selections into TMDB discover filters
  private buildDiscoverFilters(): DiscoverFilters {
    const year = this.currentYearOption;
    const preset = this.collectionFilters(this.selectedCollectionId);
    const today = this.todayIso();

    const sortMap: Record<SortKey, string> = {
      popular: 'popularity.desc',
      top: 'vote_average.desc',
      newest: 'primary_release_date.desc'
    };

    let releaseFrom = year.from ?? preset.releaseFrom ?? null;
    let releaseTo = year.to ?? preset.releaseTo ?? null;

    // Never list movies that have not been released yet when sorting by newest
    if (this.sortKey === 'newest' && (!releaseTo || releaseTo > today)) {
      releaseTo = today;
    }

    return {
      genreId: this.selectedGenreId,
      releaseFrom,
      releaseTo,
      country: this.selectedCountry,
      language: this.selectedLanguage,
      minRating: preset.minRating ?? null,
      // Rating sorts need a minimum number of votes to avoid noise
      minVotes: preset.minVotes ?? (this.sortKey === 'top' ? 300 : null),
      maxVotes: preset.maxVotes ?? null,
      minRuntime: preset.minRuntime ?? null,
      maxRuntime: preset.maxRuntime ?? null,
      sortBy: sortMap[this.sortKey]
    };
  }

  private collectionFilters(collectionId: string): Partial<DiscoverFilters> {
    switch (collectionId) {
      case 'top':
        return { minVotes: 1500 };
      case 'gems':
        return { minRating: 7.3, minVotes: 150, maxVotes: 2500 };
      case 'new':
        return { releaseFrom: this.daysAgoIso(60), releaseTo: this.todayIso() };
      case 'classics':
        return { releaseTo: '1999-12-31', minRating: 7.4, minVotes: 1500 };
      case 'quick':
        return { maxRuntime: 95, minVotes: 100 };
      case 'epic':
        return { minRuntime: 150, minVotes: 300 };
      default:
        return {};
    }
  }

  private buildYearOptions(): YearOption[] {
    const thisYear = new Date().getFullYear();

    const options: YearOption[] = [
      { id: 'any', label: 'Any year', from: null, to: null }
    ];

    [thisYear, thisYear - 1, thisYear - 2].forEach(year => {
      options.push({
        id: String(year),
        label: String(year),
        from: `${year}-01-01`,
        to: `${year}-12-31`
      });
    });

    [2020, 2010, 2000, 1990, 1980, 1970, 1960].forEach(decade => {
      options.push({
        id: `d${decade}`,
        label: decade >= 2000 ? `${decade}s` : `${String(decade).slice(2)}s`,
        from: `${decade}-01-01`,
        to: `${decade + 9}-12-31`
      });
    });

    return options;
  }

  private todayIso(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private daysAgoIso(days: number): string {
    return new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
  }

  // ==========================================
  // LIFECYCLE
  // ==========================================

  ngOnInit(): void {
    this.loadPopularMovies();
    this.loadFavorites();

    // Title search
    this.searchSubscription = this.searchSubject.pipe(
      debounceTime(400),
      distinctUntilChanged(),

      switchMap((query) => {
        this.loadingMovies = true;
        this.cdr.detectChanges();

        if (!query.trim()) {
          this.isSearching = false;
          return this.hasActiveFilters
            ? this.movieService.discoverMovies(this.buildDiscoverFilters())
            : this.movieService.getPopularMovies();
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

    // Filter changes (only the latest request is kept)
    this.filterSubscription = this.filterSubject.pipe(
      switchMap(() =>
        (this.hasActiveFilters
          ? this.movieService.discoverMovies(this.buildDiscoverFilters())
          : this.movieService.getPopularMovies()
        ).pipe(
          catchError((error) => {
            console.error('Unable to load filtered movies:', error);
            return of<MovieResponse | null>(null);
          })
        )
      )
    ).subscribe((response) => {
      this.movies = response?.results ?? [];
      this.loadingMovies = false;

      this.cdr.detectChanges();
    });
  }

  // Refresh the signed-in user's navbar details whenever Home becomes active.
  // Ionic may keep this page cached when navigating to another page.
  ionViewWillEnter(): void {
    this.userName = '';
    this.userPhoto = '';
    this.userRole = 'user';
    this.loadUserProfile();
  }

  ngOnDestroy(): void {
    this.searchSubscription?.unsubscribe();
    this.filterSubscription?.unsubscribe();
  }

  // Load the signed-in user's name, photo and role for the navbar
  private async loadUserProfile(): Promise<void> {
    try {
      const profile = await this.authService.getCurrentUserProfile();

      if (profile) {
        this.userName = String(profile['firstName'] ?? '').trim();
        this.userPhoto = String(profile['photoDataUrl'] ?? '');
        this.userRole = String(profile['role'] ?? 'user');
      }
    } catch (error) {
      console.error('Unable to load user profile:', error);
    } finally {
      this.cdr.detectChanges();
    }
  }

  // Toggle Light / Dark theme
  toggleTheme(): void {
    this.themeService.toggleTheme();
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
        this.featuredMovies = response.results.slice(0, 2);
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

  // Open the logout confirmation dialog
  confirmLogout(): void {
    if (!this.loadingLogout) {
      this.showLogoutConfirmation = true;
    }
  }

  // Close the logout confirmation dialog
  closeLogoutConfirmation(): void {
    if (!this.loadingLogout) {
      this.showLogoutConfirmation = false;
    }
  }

  // Logout
  async logout(): Promise<void> {
    this.showLogoutConfirmation = false;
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

  // Load favorite movie IDs from Firestore
  async loadFavorites(): Promise<void> {
    try {
      const ids = await this.favoriteService.getFavoriteIds();

      this.favoriteIds = new Set(ids);

    } catch (error) {
      console.error('Unable to load favorites:', error);
    } finally {
      this.cdr.detectChanges();
    }
  }

  // Check whether a movie is a favorite
  isFavorite(movieId: number): boolean {
    return this.favoriteIds.has(String(movieId));
  }

  isFavoriteUpdating(movieId: number): boolean {
    return this.updatingFavoriteIds.has(String(movieId));
  }

  // Add or remove a favorite
  async toggleFavorite(movie: Movie, event: Event): Promise<void> {
    // Prevent opening movie details when clicking the heart
    event.stopPropagation();

    const movieId = String(movie.id);

    if (this.updatingFavoriteIds.has(movieId)) {
      return;
    }

    this.updatingFavoriteIds.add(movieId);
    this.cdr.detectChanges();

    try {
      if (this.favoriteIds.has(movieId)) {

        await this.favoriteService.removeFavorite(movieId);

        this.favoriteIds.delete(movieId);

        console.log('Movie removed from favorites:', movie.title);

      } else {

        await this.favoriteService.addFavorite(movieId);

        this.favoriteIds.add(movieId);

        console.log('Movie added to favorites:', movie.title);
      }

    } catch (error) {
      console.error('Favorite operation failed:', error);
    } finally {
      this.updatingFavoriteIds.delete(movieId);
      this.cdr.detectChanges();
    }
  }

  goToProfile(): void {
    this.router.navigate(['/profile']);
  }
}