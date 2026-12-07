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
  getDoc,
  getDocs
} from '@angular/fire/firestore';

import { AuthService } from './auth.service';
import { MatchProfile } from '../models/match-profile.model';

export interface MatchResult extends MatchProfile {
  matchScore: number;
}

@Injectable({
  providedIn: 'root'
})
export class MatchingService {

  private firestore = inject(Firestore);
  private injector = inject(EnvironmentInjector);
  private authService = inject(AuthService);

  // Matching weights (must add up to 1)
  private readonly MOVIE_WEIGHT = 0.40;
  private readonly GENRE_WEIGHT = 0.25;
  private readonly ACTOR_WEIGHT = 0.20;
  private readonly YEAR_WEIGHT = 0.15;

  // Only users with a score strictly above this are returned.
  private readonly MATCH_THRESHOLD = 75;

  // Retrieve users who have a matching score above the threshold.
  async getMatches(): Promise<MatchResult[]> {

    // 1. Get the currently authenticated user's profile.
    const user = await this.authService.getCurrentUserProfile();

    if (!user || typeof user['uid'] !== 'string') {
      throw new Error('Please log in to view your matches.');
    }

    const uid = user['uid'];

    // 2. Get the current user's matching profile.
    const currentProfileRef = runInInjectionContext(
      this.injector,
      () => doc(this.firestore, 'matchProfiles', uid)
    );

    const currentProfileSnapshot = await runInInjectionContext(
      this.injector,
      () => getDoc(currentProfileRef)
    );

    // If the user has no matching profile, return an empty list.
    if (!currentProfileSnapshot.exists()) {
      console.warn('No matching profile found for current user.');
      return [];
    }

    const currentProfile = currentProfileSnapshot.data() as MatchProfile;

    // 3. Check whether the user has favorite movies.
    if (!currentProfile.favoriteMovieIds?.length) {
      console.warn('Current user has no favorite movies.');
      return [];
    }

    // 4. Retrieve all matching profiles from Firestore.
    const profilesCollection = runInInjectionContext(
      this.injector,
      () => collection(this.firestore, 'matchProfiles')
    );

    const profilesSnapshot = await runInInjectionContext(
      this.injector,
      () => getDocs(profilesCollection)
    );

    // 5. Compare the current user with every other user.
    const matches: MatchResult[] = [];

    for (const document of profilesSnapshot.docs) {

      const otherProfile = document.data() as MatchProfile;

      // Do not compare the user with themselves.
      // The document ID is checked too, in case the uid field is missing.
      if (document.id === uid || otherProfile.uid === uid) {
        continue;
      }

      // Ignore users who have no favorite movies.
      if (!otherProfile.favoriteMovieIds?.length) {
        continue;
      }

      // 6. Calculate the similarity percentage.
      const score = this.calculateMatchScore(currentProfile, otherProfile);

      // 7. Only keep users whose score is strictly above the threshold.
      if (score > this.MATCH_THRESHOLD) {
        matches.push({
          ...otherProfile,
          // The document ID is the user's UID. Used to open their profile.
          uid: document.id,
          matchScore: score
        });
      }
    }

    // 8. Sort matches from highest to lowest percentage.
    matches.sort((a, b) => b.matchScore - a.matchScore);

    return matches;
  }

  // Read one public matching profile.
  async getMatchProfile(uid: string): Promise<MatchProfile | null> {

    const profileRef = runInInjectionContext(
      this.injector,
      () => doc(this.firestore, 'matchProfiles', uid)
    );

    const snapshot = await runInInjectionContext(
      this.injector,
      () => getDoc(profileRef)
    );

    return snapshot.exists()
      ? { ...(snapshot.data() as MatchProfile), uid: snapshot.id }
      : null;
  }

  // Read the signed-in user's own matching profile.
  async getCurrentMatchProfile(): Promise<MatchProfile | null> {

    const user = await this.authService.getCurrentUserProfile();

    if (!user || typeof user['uid'] !== 'string') {
      return null;
    }

    return this.getMatchProfile(user['uid']);
  }

  // Calculate the final matching score (0-100).
  calculateMatchScore(
    userA: MatchProfile,
    userB: MatchProfile
  ): number {

    const movieSimilarity = this.calculateJaccardSimilarity(
      userA.favoriteMovieIds ?? [],
      userB.favoriteMovieIds ?? []
    );

    const genreSimilarity = this.calculateJaccardSimilarity(
      userA.genreIds ?? [],
      userB.genreIds ?? []
    );

    const actorSimilarity = this.calculateJaccardSimilarity(
      userA.actorIds ?? [],
      userB.actorIds ?? []
    );

    const yearSimilarity = this.calculateYearSimilarity(
      userA.releaseYears ?? [],
      userB.releaseYears ?? []
    );

    const finalScore =
      movieSimilarity * this.MOVIE_WEIGHT * 100 +
      genreSimilarity * this.GENRE_WEIGHT * 100 +
      actorSimilarity * this.ACTOR_WEIGHT * 100 +
      yearSimilarity * this.YEAR_WEIGHT * 100;

    return Math.round(finalScore * 100) / 100;
  }

  // Jaccard similarity for movies, genres and actors.
  private calculateJaccardSimilarity(
    valuesA: number[],
    valuesB: number[]
  ): number {

    const setA = new Set(valuesA ?? []);
    const setB = new Set(valuesB ?? []);

    const union = new Set([...setA, ...setB]);

    if (union.size === 0) {
      return 0;
    }

    const intersection = [...setA].filter(value => setB.has(value));

    return intersection.length / union.size;
  }

  // Similarity between release years.
  private calculateYearSimilarity(
    yearsA: number[],
    yearsB: number[]
  ): number {

    if (!yearsA?.length || !yearsB?.length) {
      return 0;
    }

    const calculateDirectionalSimilarity = (
      sourceYears: number[],
      targetYears: number[]
    ): number => {

      const totalSimilarity = sourceYears.reduce((total, yearA) => {

        const bestSimilarity = Math.max(
          ...targetYears.map(yearB => {
            const difference = Math.abs(yearA - yearB);

            // Years more than 5 years apart have no similarity.
            return Math.max(0, 1 - difference / 5);
          })
        );

        return total + bestSimilarity;
      }, 0);

      return totalSimilarity / sourceYears.length;
    };

    // Compare in both directions to make the result symmetric.
    const similarityAB = calculateDirectionalSimilarity(yearsA, yearsB);
    const similarityBA = calculateDirectionalSimilarity(yearsB, yearsA);

    return (similarityAB + similarityBA) / 2;
  }
}