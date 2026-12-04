
export interface MatchProfile {
  uid: string;
  displayName: string;
  photoDataUrl: string;

  // TMDB movie IDs
  favoriteMovieIds: number[];

  // TMDB genre IDs
  genreIds: number[];

  // TMDB actor IDs
  actorIds: number[];

  // Years extracted from favorite movies
  releaseYears: number[];

  updatedAt?: unknown;
}
