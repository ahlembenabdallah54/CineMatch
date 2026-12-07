
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MovieDetailsPage } from './movie-details.page';
import { MovieService } from '../../services/movie';
import { ThemeService } from '../../services/theme.service';
import { AuthService } from '../../services/auth.service';

describe('MovieDetailsPage', () => {
  let component: MovieDetailsPage;
  let fixture: ComponentFixture<MovieDetailsPage>;

  const mockMovieService = {
    getMovieDetails: vi.fn().mockReturnValue(of({})),
    getPosterUrl: vi.fn().mockReturnValue('poster-url'),
    getBackdropUrl: vi.fn().mockReturnValue('backdrop-url')
  };

  const mockThemeService = {
    isDarkMode: false,
    toggleTheme: vi.fn()
  };

  const mockAuthService = {
    getCurrentUserProfile: vi.fn().mockResolvedValue(null)
  };

  const mockRouter = {
    navigate: vi.fn().mockResolvedValue(true)
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    mockMovieService.getMovieDetails.mockReturnValue(of({}));
    mockAuthService.getCurrentUserProfile.mockResolvedValue(null);

    await TestBed.configureTestingModule({
      imports: [MovieDetailsPage],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: {
                get: vi.fn().mockReturnValue('123')
              }
            }
          }
        },
        {
          provide: Router,
          useValue: mockRouter
        },
        {
          provide: MovieService,
          useValue: mockMovieService
        },
        {
          provide: ThemeService,
          useValue: mockThemeService
        },
        {
          provide: AuthService,
          useValue: mockAuthService
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MovieDetailsPage);
    component = fixture.componentInstance;
  });

  it('should create the component', async () => {
    fixture.detectChanges();
    await fixture.whenStable();

    expect(component).toBeTruthy();
  });

  it('should load movie details using the route ID', () => {
    fixture.detectChanges();

    expect(mockMovieService.getMovieDetails)
      .toHaveBeenCalledWith(123);
  });

  it('should display an error when the movie ID is invalid', () => {
    TestBed.resetTestingModule();
  });

  it('should call the theme service when toggling the theme', () => {
    component.toggleTheme();

    expect(mockThemeService.toggleTheme).toHaveBeenCalled();
  });

  it('should navigate to home when goBack is called', () => {
    component.goBack();

    expect(mockRouter.navigate).toHaveBeenCalledWith(['/home']);
  });

  it('should navigate to profile when goToProfile is called', () => {
    component.goToProfile();

    expect(mockRouter.navigate).toHaveBeenCalledWith(['/profile']);
  });

  it('should format runtime correctly in hours and minutes', () => {
    expect(component.formatRuntime(125)).toBe('2h 5min');
  });

  it('should format runtime in minutes when less than one hour', () => {
    expect(component.formatRuntime(45)).toBe('45min');
  });

  it('should return N/A when runtime is missing', () => {
    expect(component.formatRuntime(null)).toBe('N/A');
    expect(component.formatRuntime(0)).toBe('N/A');
  });

  it('should return the poster URL', () => {
    component.getPosterUrl();

    expect(mockMovieService.getPosterUrl).toHaveBeenCalled();
  });

  it('should return the backdrop URL', () => {
    component.getBackdropUrl();

    expect(mockMovieService.getBackdropUrl).toHaveBeenCalled();
  });

  it('should return the user initial when a user name exists', () => {
    component.userName = 'Ahlem';

    expect(component.userInitial).toBe('A');
  });

  it('should return ? when the user name is empty', () => {
    component.userName = '';

    expect(component.userInitial).toBe('?');
  });

  it('should expose the current theme state', () => {
    expect(component.isDark).toBe(false);
  });
});
