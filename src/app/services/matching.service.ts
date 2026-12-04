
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

  // Matching weights
  private readonly MOVIE_WEIGHT = 0.40;
  private readonly GENRE_WEIGHT = 0.25;
  private readonly ACTOR_WEIGHT = 0.20;
  private readonly YEAR_WEIGHT = 0.15;

  private readonly MATCH_THRESHOLD = 75;

  // Retrieve users who have a matching score above 75%
async getMatches(): Promise<MatchResult[]> {

  console.log('MATCH 1: Starting matching process...');

  // 1. Get the currently authenticated user's profile.
  const user = await this.authService.getCurrentUserProfile();

  console.log('MATCH 2: Current user:', user);

  if (!user || typeof user['uid'] !== 'string') {
    throw new Error('Please log in to view your matches.');
  }

  const uid = user['uid'];

  console.log('MATCH 3: User UID:', uid);

  // 2. Get the current user's matching profile.
  const currentProfileRef = runInInjectionContext(
    this.injector,
    () => doc(this.firestore, 'matchProfiles', uid)
  );

  console.log('MATCH 4: Reading current matching profile...');

  const currentProfileSnapshot = await runInInjectionContext(
    this.injector,
    () => getDoc(currentProfileRef)
  );

  console.log(
    'MATCH 5: Current profile exists:',
    currentProfileSnapshot.exists()
  );

  // If the user has no matching profile, return an empty list.
  if (!currentProfileSnapshot.exists()) {
    console.warn('No matching profile found for current user.');
    return [];
  }

  const currentProfile =
    currentProfileSnapshot.data() as MatchProfile;

  console.log('MATCH 6: Current matching profile:', currentProfile);

  // 3. Check whether the user has favorite movies.
  if (!currentProfile.favoriteMovieIds?.length) {
    console.warn('Current user has no favorite movies.');
    return [];
  }

  console.log(
    'MATCH 7: Favorite movies:',
    currentProfile.favoriteMovieIds
  );

  // 4. Retrieve all matching profiles from Firestore.
  const profilesCollection = runInInjectionContext(
    this.injector,
    () => collection(this.firestore, 'matchProfiles')
  );

  console.log('MATCH 8: Reading all matching profiles...');

  const profilesSnapshot = await runInInjectionContext(
    this.injector,
    () => getDocs(profilesCollection)
  );

  console.log(
    'MATCH 9: Number of profiles found:',
    profilesSnapshot.size
  );

  // 5. Compare the current user with every other user.
  const matches: MatchResult[] = [];

  for (const document of profilesSnapshot.docs) {

    const otherProfile = document.data() as MatchProfile;

    console.log(
      'Comparing with user:',
      otherProfile.displayName,
      otherProfile.uid
    );

    // Do not compare the user with themselves.
    if (otherProfile.uid === uid) {
      continue;
    }

    // Ignore users who have no favorite movies.
    if (!otherProfile.favoriteMovieIds?.length) {
      continue;
    }

    // 6. Calculate the similarity percentage.
console.log('COMPARING USERS:', {
  currentUser: currentProfile.displayName,
  otherUser: otherProfile.displayName,
  currentMovies: currentProfile.favoriteMovieIds,
  otherMovies: otherProfile.favoriteMovieIds,
  currentGenres: currentProfile.genreIds,
  otherGenres: otherProfile.genreIds,
  currentActors: currentProfile.actorIds,
  otherActors: otherProfile.actorIds,
  currentYears: currentProfile.releaseYears,
  otherYears: otherProfile.releaseYears
});

const score = this.calculateMatchScore(
  currentProfile,
  otherProfile
);

console.log('ACTUAL FINAL SCORE:', score);
    console.log(
      `Match score with ${otherProfile.displayName}: ${score}%`
    );

    // 7. Only keep users whose score is strictly greater than 75%.
    if (score > this.MATCH_THRESHOLD) {
      matches.push({
        ...otherProfile,
        matchScore: score
      });
    }
  }

  // 8. Sort matches from highest to lowest percentage.
  matches.sort((a, b) => b.matchScore - a.matchScore);

  console.log('MATCH 10: Final matches:', matches);

  return matches;
}
  // Calculate the final matching score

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

  const movieScore = movieSimilarity * 40;
  const genreScore = genreSimilarity * 25;
  const actorScore = actorSimilarity * 20;
  const yearScore = yearSimilarity * 15;

  const finalScore =
    movieScore +
    genreScore +
    actorScore +
    yearScore;

  console.log('MATCH SCORE DETAILS:', {
    movieSimilarity,
    genreSimilarity,
    actorSimilarity,
    yearSimilarity,
    movieScore,
    genreScore,
    actorScore,
    yearScore,
    finalScore
  });

  return Math.round(finalScore * 100) / 100;
}


  // Calculate Jaccard similarity for movies, genres and actors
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

    const intersection = [...setA].filter(
      value => setB.has(value)
    );

    return intersection.length / union.size;
  }

  // Calculate similarity between release years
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

      const totalSimilarity = sourceYears.reduce(
        (total, yearA) => {

          const bestSimilarity = Math.max(
            ...targetYears.map(yearB => {
              const difference = Math.abs(yearA - yearB);

              // Years more than 5 years apart have no similarity
              return Math.max(0, 1 - difference / 5);
            })
          );

          return total + bestSimilarity;
        },
        0
      );

      return totalSimilarity / sourceYears.length;
    };

    // Compare in both directions to make the result symmetric
    const similarityAB = calculateDirectionalSimilarity(
      yearsA,
      yearsB
    );

    const similarityBA = calculateDirectionalSimilarity(
      yearsB,
      yearsA
    );

    return (similarityAB + similarityBA) / 2;
  }
}
