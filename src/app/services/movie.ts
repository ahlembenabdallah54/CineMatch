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