import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Genre {
  id: number;
  name: string;
}

export interface Movie {
  id: number;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  overview: string;
  release_date: string;
  vote_average: number;
  genre_ids: number[];
}

export interface MovieDetails extends Movie {
  runtime: number | null;
  genres: Genre[];
  tagline: string;
  status: string;
}

export interface MovieResponse {
  page: number;
  results: Movie[];
  total_pages: number;
  total_results: number;
}
export interface MovieCastMember {
  id: number;
  name: string;
  character: string;
  order: number;
}

export interface MovieCredits {
  id: number;
  cast: MovieCastMember[];
}

export interface GenreListResponse {
  genres: Genre[];
}

// Combined filters used by the Discover studio on the Home page
export interface DiscoverFilters {
  genreId?: number | null;
  releaseFrom?: string | null;   // YYYY-MM-DD
  releaseTo?: string | null;     // YYYY-MM-DD
  country?: string | null;       // ISO 3166-1 code, e.g. 'FR'
  language?: string | null;      // ISO 639-1 code, e.g. 'ko'
  minRating?: number | null;
  minVotes?: number | null;
  maxVotes?: number | null;
  minRuntime?: number | null;
  maxRuntime?: number | null;
  sortBy?: string;               // e.g. 'popularity.desc'
}

@Injectable({
  providedIn: 'root'
})
export class MovieService {

  private readonly baseUrl = environment.tmdbBaseUrl;
  private readonly apiKey = environment.tmdbApiKey;

  constructor(private http: HttpClient) {}

  // Get popular movies
  getPopularMovies(page: number = 1): Observable<MovieResponse> {
    const params = new HttpParams()
      .set('api_key', this.apiKey)
      .set('page', page.toString());

    return this.http.get<MovieResponse>(
      `${this.baseUrl}/movie/popular`,
      { params }
    );
  }

  // Get movies belonging to a selected genre
  getMoviesByGenre(genreId: number, page: number = 1): Observable<MovieResponse> {
    const params = new HttpParams()
      .set('api_key', this.apiKey)
      .set('with_genres', genreId.toString())
      .set('page', page.toString())
      .set('sort_by', 'popularity.desc');

    return this.http.get<MovieResponse>(
      `${this.baseUrl}/discover/movie`,
      { params }
    );
  }

  // Discover movies with any combination of genre, year, country, language,
  // rating, votes and runtime filters
  discoverMovies(filters: DiscoverFilters, page: number = 1): Observable<MovieResponse> {
    let params = new HttpParams()
      .set('api_key', this.apiKey)
      .set('page', page.toString())
      .set('include_adult', 'false')
      .set('sort_by', filters.sortBy ?? 'popularity.desc');

    if (filters.genreId !== null && filters.genreId !== undefined) {
      params = params.set('with_genres', filters.genreId.toString());
    }

    if (filters.releaseFrom) {
      params = params.set('primary_release_date.gte', filters.releaseFrom);
    }

    if (filters.releaseTo) {
      params = params.set('primary_release_date.lte', filters.releaseTo);
    }

    if (filters.country) {
      params = params.set('with_origin_country', filters.country);
    }

    if (filters.language) {
      params = params.set('with_original_language', filters.language);
    }

    if (filters.minRating !== null && filters.minRating !== undefined) {
      params = params.set('vote_average.gte', filters.minRating.toString());
    }

    if (filters.minVotes !== null && filters.minVotes !== undefined) {
      params = params.set('vote_count.gte', filters.minVotes.toString());
    }

    if (filters.maxVotes !== null && filters.maxVotes !== undefined) {
      params = params.set('vote_count.lte', filters.maxVotes.toString());
    }

    if (filters.minRuntime !== null && filters.minRuntime !== undefined) {
      params = params.set('with_runtime.gte', filters.minRuntime.toString());
    }

    if (filters.maxRuntime !== null && filters.maxRuntime !== undefined) {
      params = params.set('with_runtime.lte', filters.maxRuntime.toString());
    }

    return this.http.get<MovieResponse>(
      `${this.baseUrl}/discover/movie`,
      { params }
    );
  }

  // Search movies by title
  searchMovies(query: string, page: number = 1): Observable<MovieResponse> {
    const params = new HttpParams()
      .set('api_key', this.apiKey)
      .set('query', query)
      .set('page', page.toString());

    return this.http.get<MovieResponse>(
      `${this.baseUrl}/search/movie`,
      { params }
    );
  }

  // Get complete movie details
  getMovieDetails(movieId: number): Observable<MovieDetails> {
    const params = new HttpParams()
      .set('api_key', this.apiKey);

    return this.http.get<MovieDetails>(
      `${this.baseUrl}/movie/${movieId}`,
      { params }
    );
  }
  // Get movie actors and credits
  getMovieCredits(movieId: number): Observable<MovieCredits> {
    const params = new HttpParams()
      .set('api_key', this.apiKey);

    return this.http.get<MovieCredits>(
      `${this.baseUrl}/movie/${movieId}/credits`,
      { params }
    );
  }

  // Get the TMDB movie genre list (id to name)
  getGenres(): Observable<GenreListResponse> {
    const params = new HttpParams()
      .set('api_key', this.apiKey);

    return this.http.get<GenreListResponse>(
      `${this.baseUrl}/genre/movie/list`,
      { params }
    );
  }

  // Get poster image URL
  getPosterUrl(posterPath: string | null): string {
    if (!posterPath) {
      return 'assets/images/no-poster.png';
    }

    return `${environment.tmdbImageBaseUrl}/w500${posterPath}`;
  }

  // Get backdrop image URL
  getBackdropUrl(backdropPath: string | null): string {
    if (!backdropPath) {
      return '';
    }

    return `${environment.tmdbImageBaseUrl}/w1280${backdropPath}`;
  }
}