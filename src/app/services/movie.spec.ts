
import { TestBed } from '@angular/core/testing';
import { HttpClient, HttpParams } from '@angular/common/http';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MovieService } from './movie';
import { environment } from '../../environments/environment';

describe('MovieService', () => {
  let service: MovieService;

  const httpMock = {
    get: vi.fn()
  };

  const mockMovieResponse = {
    page: 1,
    results: [],
    total_pages: 1,
    total_results: 0
  };

  beforeEach(() => {
    vi.clearAllMocks();

    httpMock.get.mockReturnValue(of(mockMovieResponse));

    TestBed.configureTestingModule({
      providers: [
        MovieService,
        {
          provide: HttpClient,
          useValue: httpMock
        }
      ]
    });

    service = TestBed.inject(MovieService);
  });

  // 1. SERVICE CREATION
  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  // 2. GET POPULAR MOVIES
  it('should get popular movies using the default page', () => {
    service.getPopularMovies().subscribe();

    expect(httpMock.get).toHaveBeenCalled();

    const [url, options] = httpMock.get.mock.calls[0];

    expect(url).toBe(`${environment.tmdbBaseUrl}/movie/popular`);
    expect(options.params.get('api_key')).toBe(environment.tmdbApiKey);
    expect(options.params.get('page')).toBe('1');
  });

  it('should get popular movies using a custom page', () => {
    service.getPopularMovies(3).subscribe();

    const [, options] = httpMock.get.mock.calls[0];

    expect(options.params.get('page')).toBe('3');
  });

  // 3. GET MOVIES BY GENRE
  it('should get movies belonging to a selected genre', () => {
    service.getMoviesByGenre(28).subscribe();

    const [url, options] = httpMock.get.mock.calls[0];

    expect(url).toBe(`${environment.tmdbBaseUrl}/discover/movie`);
    expect(options.params.get('api_key')).toBe(environment.tmdbApiKey);
    expect(options.params.get('with_genres')).toBe('28');
    expect(options.params.get('page')).toBe('1');
    expect(options.params.get('sort_by')).toBe('popularity.desc');
  });

  it('should support pagination when getting movies by genre', () => {
    service.getMoviesByGenre(35, 2).subscribe();

    const [, options] = httpMock.get.mock.calls[0];

    expect(options.params.get('with_genres')).toBe('35');
    expect(options.params.get('page')).toBe('2');
  });

  // 4. DISCOVER MOVIES
  it('should discover movies using default filters', () => {
    service.discoverMovies({}).subscribe();

    const [url, options] = httpMock.get.mock.calls[0];

    expect(url).toBe(`${environment.tmdbBaseUrl}/discover/movie`);
    expect(options.params.get('api_key')).toBe(environment.tmdbApiKey);
    expect(options.params.get('page')).toBe('1');
    expect(options.params.get('include_adult')).toBe('false');
    expect(options.params.get('sort_by')).toBe('popularity.desc');
  });

  it('should apply the genre filter', () => {
    service.discoverMovies({ genreId: 28 }).subscribe();

    const [, options] = httpMock.get.mock.calls[0];

    expect(options.params.get('with_genres')).toBe('28');
  });

  it('should apply release date filters', () => {
    service.discoverMovies({
      releaseFrom: '2020-01-01',
      releaseTo: '2024-12-31'
    }).subscribe();

    const [, options] = httpMock.get.mock.calls[0];

    expect(options.params.get('primary_release_date.gte'))
      .toBe('2020-01-01');

    expect(options.params.get('primary_release_date.lte'))
      .toBe('2024-12-31');
  });

  it('should apply country and language filters', () => {
    service.discoverMovies({
      country: 'FR',
      language: 'fr'
    }).subscribe();

    const [, options] = httpMock.get.mock.calls[0];

    expect(options.params.get('with_origin_country')).toBe('FR');
    expect(options.params.get('with_original_language')).toBe('fr');
  });

  it('should apply rating and vote filters', () => {
    service.discoverMovies({
      minRating: 7,
      minVotes: 100,
      maxVotes: 1000
    }).subscribe();

    const [, options] = httpMock.get.mock.calls[0];

    expect(options.params.get('vote_average.gte')).toBe('7');
    expect(options.params.get('vote_count.gte')).toBe('100');
    expect(options.params.get('vote_count.lte')).toBe('1000');
  });

  it('should apply runtime filters', () => {
    service.discoverMovies({
      minRuntime: 90,
      maxRuntime: 150
    }).subscribe();

    const [, options] = httpMock.get.mock.calls[0];

    expect(options.params.get('with_runtime.gte')).toBe('90');
    expect(options.params.get('with_runtime.lte')).toBe('150');
  });

  it('should apply a custom sorting option', () => {
    service.discoverMovies({
      sortBy: 'vote_average.desc'
    }).subscribe();

    const [, options] = httpMock.get.mock.calls[0];

    expect(options.params.get('sort_by')).toBe('vote_average.desc');
  });

  it('should support pagination when discovering movies', () => {
    service.discoverMovies({}, 4).subscribe();

    const [, options] = httpMock.get.mock.calls[0];

    expect(options.params.get('page')).toBe('4');
  });

  it('should not include optional filters when they are not provided', () => {
    service.discoverMovies({}).subscribe();

    const [, options] = httpMock.get.mock.calls[0];

    expect(options.params.get('with_genres')).toBeNull();
    expect(options.params.get('with_origin_country')).toBeNull();
    expect(options.params.get('with_original_language')).toBeNull();
    expect(options.params.get('vote_average.gte')).toBeNull();
  });

  // 5. SEARCH MOVIES
  it('should search movies using a title', () => {
    service.searchMovies('Inception').subscribe();

    const [url, options] = httpMock.get.mock.calls[0];

    expect(url).toBe(`${environment.tmdbBaseUrl}/search/movie`);
    expect(options.params.get('api_key')).toBe(environment.tmdbApiKey);
    expect(options.params.get('query')).toBe('Inception');
    expect(options.params.get('page')).toBe('1');
  });

  it('should support pagination when searching movies', () => {
    service.searchMovies('Avatar', 2).subscribe();

    const [, options] = httpMock.get.mock.calls[0];

    expect(options.params.get('query')).toBe('Avatar');
    expect(options.params.get('page')).toBe('2');
  });

  // 6. GET MOVIE DETAILS
  it('should get complete details of a movie', () => {
    service.getMovieDetails(550).subscribe();

    const [url, options] = httpMock.get.mock.calls[0];

    expect(url).toBe(`${environment.tmdbBaseUrl}/movie/550`);
    expect(options.params.get('api_key')).toBe(environment.tmdbApiKey);
  });

  // 7. GET MOVIE CREDITS
  it('should get movie actors and credits', () => {
    service.getMovieCredits(550).subscribe();

    const [url, options] = httpMock.get.mock.calls[0];

    expect(url).toBe(`${environment.tmdbBaseUrl}/movie/550/credits`);
    expect(options.params.get('api_key')).toBe(environment.tmdbApiKey);
  });

  // 8. POSTER URL
  it('should generate the correct poster URL', () => {
    const result = service.getPosterUrl('/poster.jpg');

    expect(result).toBe(
      `${environment.tmdbImageBaseUrl}/w500/poster.jpg`
    );
  });

  it('should return the default image when the poster path is null', () => {
    const result = service.getPosterUrl(null);

    expect(result).toBe('assets/images/no-poster.png');
  });

  // 9. BACKDROP URL
  it('should generate the correct backdrop URL', () => {
    const result = service.getBackdropUrl('/backdrop.jpg');

    expect(result).toBe(
      `${environment.tmdbImageBaseUrl}/w1280/backdrop.jpg`
    );
  });

  it('should return an empty string when the backdrop path is null', () => {
    const result = service.getBackdropUrl(null);

    expect(result).toBe('');
  });
});
