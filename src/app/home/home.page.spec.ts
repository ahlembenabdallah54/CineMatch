
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { HomePage } from './home.page';
import { AuthService } from '../services/auth.service';
import { MovieService } from '../services/movie';
import { ThemeService } from '../services/theme.service';
import { FavoriteService } from '../services/favorite.service';

describe('HomePage', () => {
  let component: HomePage;
  let fixture: ComponentFixture<HomePage>;
  let router: Router;

  const authServiceMock = {
    getCurrentUserProfile: vi.fn(),
    logout: vi.fn()
  };

  const movieServiceMock = {
  getPopularMovies: vi.fn(),
  searchMovies: vi.fn(),
  getPosterUrl: vi.fn().mockReturnValue('https://example.com/poster.jpg'),
  getBackdropUrl: vi.fn().mockReturnValue('https://example.com/backdrop.jpg')
};

  const themeServiceMock = {
    isDarkMode: false,
    toggleTheme: vi.fn()
  };

  const favoriteServiceMock = {
    getFavoriteIds: vi.fn(),
    addFavorite: vi.fn(),
    removeFavorite: vi.fn()
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    // Default mock responses
    authServiceMock.getCurrentUserProfile.mockResolvedValue(null);
    authServiceMock.logout.mockResolvedValue(undefined);

    movieServiceMock.getPopularMovies.mockReturnValue(
      of({ results: [] })
    );

    movieServiceMock.searchMovies.mockReturnValue(
      of({ results: [] })
    );

    favoriteServiceMock.getFavoriteIds.mockResolvedValue([]);

    favoriteServiceMock.addFavorite.mockResolvedValue(undefined);
    favoriteServiceMock.removeFavorite.mockResolvedValue(undefined);

    themeServiceMock.isDarkMode = false;

    await TestBed.configureTestingModule({
      imports: [HomePage],
      providers: [
        provideRouter([]),

        {
          provide: AuthService,
          useValue: authServiceMock
        },
        {
          provide: MovieService,
          useValue: movieServiceMock
        },
        {
          provide: ThemeService,
          useValue: themeServiceMock
        },
        {
          provide: FavoriteService,
          useValue: favoriteServiceMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(HomePage);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
  });

  // 1. COMPONENT CREATION
  it('should create the component', () => {
    fixture.detectChanges();

    expect(component).toBeTruthy();
  });

  // 2. INITIAL STATE
  it('should initialize with an empty movie list', () => {
    expect(component.movies).toEqual([]);
  });

  it('should initialize with an empty search query', () => {
    expect(component.searchQuery).toBe('');
  });

  // 3. USER INITIAL
  it('should return ? when the user name is empty', () => {
    component.userName = '';

    expect(component.userInitial).toBe('?');
  });

  it('should return the first letter of the user name', () => {
    component.userName = 'Ahlem';

    expect(component.userInitial).toBe('A');
  });

  // 4. THEME
  it('should expose the current theme state', () => {
    expect(component.themeService.isDarkMode).toBe(false);
  });

  it('should call the theme service when toggling the theme', () => {
    component.toggleTheme();

    expect(themeServiceMock.toggleTheme).toHaveBeenCalled();
  });

  // 5. MOVIES
  it('should load popular movies', () => {
    const mockMovies = [
      {
        id: 1,
        title: 'Inception',
        poster_path: '/inception.jpg'
      }
    ];

    movieServiceMock.getPopularMovies.mockReturnValue(
      of({ results: mockMovies })
    );

    component.loadPopularMovies();

    expect(movieServiceMock.getPopularMovies).toHaveBeenCalled();
    expect(component.movies).toEqual(mockMovies);
    expect(component.loadingMovies).toBe(false);
  });

  // 6. FAVORITES
  it('should load favorite movie IDs', async () => {
    favoriteServiceMock.getFavoriteIds.mockResolvedValue(['1', '2']);

    await component.loadFavorites();

    expect(favoriteServiceMock.getFavoriteIds).toHaveBeenCalled();
    expect(component.favoriteIds).toEqual(new Set(['1', '2']));
  });

  it('should identify a movie as a favorite', () => {
    component.favoriteIds = new Set(['123']);

    expect(component.isFavorite(123)).toBe(true);
    expect(component.isFavorite(456)).toBe(false);
  });

  // 7. SEARCH
  it('should update the search query', () => {
    component.onSearchChange('Inception');

    expect(component.searchQuery).toBe('Inception');
  });

  it('should clear the search query', () => {
    component.searchQuery = 'Inception';

    component.clearSearch();

    expect(component.searchQuery).toBe('');
    expect(component.isSearching).toBe(false);
  });

  // 8. NAVIGATION
  it('should navigate to movie details', () => {
    const navigateSpy = vi.spyOn(router, 'navigate');

    component.openMovieDetails(123);

    expect(navigateSpy).toHaveBeenCalledWith([
      '/movie-details',
      123
    ]);
  });

  it('should navigate to the profile page', () => {
    const navigateSpy = vi.spyOn(router, 'navigate');

    component.goToProfile();

    expect(navigateSpy).toHaveBeenCalledWith(['/profile']);
  });

  // 9. LOGOUT
  it('should logout and navigate to login', async () => {
    const navigateSpy = vi.spyOn(router, 'navigateByUrl');

    await component.logout();

    expect(authServiceMock.logout).toHaveBeenCalled();

    expect(navigateSpy).toHaveBeenCalledWith('/login', {
      replaceUrl: true
    });

    expect(component.loadingLogout).toBe(false);
  });

});
