
import {
  Injectable,
  EnvironmentInjector,
  inject,
  runInInjectionContext
} from '@angular/core';

import {
  Firestore,
  collection,
  doc,
  getDocs,
  setDoc,
  serverTimestamp
} from '@angular/fire/firestore';

import { firstValueFrom } from 'rxjs';

import { AuthService } from './auth.service';
import { MovieService, MovieDetails, MovieCredits } from './movie';

import { MatchProfile } from '../models/match-profile.model';

@Injectable({
  providedIn: 'root'
})
export class MatchProfileService {

  private firestore = inject(Firestore);
  private injector = inject(EnvironmentInjector);
  private authService = inject(AuthService);
  private movieService = inject(MovieService);

  // Build and save the current user's matching profile
  async refreshCurrentUserProfile(): Promise<void> {

    // 1. Get the current user's information
    const user = await this.authService.getCurrentUserProfile();

    if (!user || typeof user['uid'] !== 'string') {
      throw new Error('You must be logged in to update your matching profile.');
    }

    const uid = user['uid'];

    const firstName = String(user['firstName'] ?? '');
    const lastName = String(user['lastName'] ?? '');

    const displayName = `${firstName} ${lastName}`.trim();

    const photoDataUrl = String(user['photoDataUrl'] ?? '');

    // 2. Get the user's favorite movie IDs from Firestore
    const favoritesCollection = runInInjectionContext(
      this.injector,
      () => collection(this.firestore, 'users', uid, 'favorites')
    );

    const favoritesSnapshot = await runInInjectionContext(
      this.injector,
      () => getDocs(favoritesCollection)
    );

    const favoriteMovieIds = favoritesSnapshot.docs
      .map(document => Number(document.id));

    // 3. Prepare preference collections
    const genreIds = new Set<number>();
    const actorIds = new Set<number>();
    const releaseYears = new Set<number>();

    // 4. Retrieve details and actors for every favorite movie
    const movieResults = await Promise.all(
      favoriteMovieIds.map(movieId =>
        this.getMoviePreferenceData(movieId)
      )
    );

    // 5. Extract genres, actors and release years
    for (const result of movieResults) {

      if (!result) {
        continue;
      }

      const { details, credits } = result;

      // Extract genres
      for (const genre of details.genres ?? []) {
        genreIds.add(genre.id);
      }

      // Extract the first 10 cast members
      for (const actor of (credits.cast ?? []).slice(0, 10)) {
        actorIds.add(actor.id);
      }

      // Extract release year
      if (details.release_date) {
        const year = Number(details.release_date.substring(0, 4));

        if (Number.isInteger(year) && year > 0) {
          releaseYears.add(year);
        }
      }
    }

    // 6. Create the matching profile
    const matchProfile: MatchProfile = {
      uid,
      displayName,
      photoDataUrl,
      favoriteMovieIds,
      genreIds: Array.from(genreIds),
      actorIds: Array.from(actorIds),
      releaseYears: Array.from(releaseYears),
      updatedAt: serverTimestamp()
    };

    // 7. Save the profile in matchProfiles/{uid}
    const profileRef = runInInjectionContext(
      this.injector,
      () => doc(this.firestore, 'matchProfiles', uid)
    );

    await runInInjectionContext(
      this.injector,
      () => setDoc(profileRef, matchProfile, { merge: true })
    );
  }

  // Retrieve movie details and cast information
  private async getMoviePreferenceData(
    movieId: number
  ): Promise<{
    details: MovieDetails;
    credits: MovieCredits;
  } | null> {

    try {
      const [details, credits] = await Promise.all([
        firstValueFrom(this.movieService.getMovieDetails(movieId)),
        firstValueFrom(this.movieService.getMovieCredits(movieId))
      ]);

      return { details, credits };

    } catch (error) {
      console.error(
        `Could not retrieve matching information for movie ${movieId}:`,
        error
      );

      return null;
    }
  }
}
