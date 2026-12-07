
import { TestBed } from '@angular/core/testing';
import { Firestore } from '@angular/fire/firestore';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MatchingService } from './matching.service';
import { AuthService } from './auth.service';
import { MatchProfile } from '../models/match-profile.model';

describe('MatchingService', () => {
  let service: MatchingService;

  const authServiceMock = {
    getCurrentUserProfile: vi.fn()
  };

  const firestoreMock = {};

  const userA: MatchProfile = {
    uid: 'user1',
    displayName: 'User One',
    favoriteMovieIds: [1, 2, 3],
    genreIds: [28, 35],
    actorIds: [100, 200],
    releaseYears: [2020, 2021]
  } as MatchProfile;

  beforeEach(() => {
    authServiceMock.getCurrentUserProfile.mockReset();

    TestBed.configureTestingModule({
      providers: [
        MatchingService,
        { provide: Firestore, useValue: firestoreMock },
        { provide: AuthService, useValue: authServiceMock }
      ]
    });

    service = TestBed.inject(MatchingService);
  });

  // 1. SERVICE CREATION
  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  // 2. IDENTICAL PROFILES
  it('should return 100% for identical profiles', () => {
    const score = service.calculateMatchScore(
      userA,
      { ...userA, uid: 'user2' }
    );

    expect(score).toBe(100);
  });

  // 3. NO SIMILARITIES
  it('should return 0% when profiles have no similarities', () => {
    const userB: MatchProfile = {
      uid: 'user2',
      displayName: 'User Two',
      favoriteMovieIds: [10, 20],
      genreIds: [18, 27],
      actorIds: [300, 400],
      releaseYears: [2010, 2011]
    } as MatchProfile;

    const score = service.calculateMatchScore(userA, userB);

    expect(score).toBe(0);
  });

  // 4. MOVIE SIMILARITY
  it('should calculate the movie similarity weight correctly', () => {
    const userB: MatchProfile = {
      ...userA,
      uid: 'user2',
      favoriteMovieIds: [1, 2, 3],
      genreIds: [],
      actorIds: [],
      releaseYears: []
    };

    const score = service.calculateMatchScore(userA, userB);

    expect(score).toBe(40);
  });

  // 5. GENRE SIMILARITY
  it('should calculate the genre similarity weight correctly', () => {
    const userB: MatchProfile = {
      ...userA,
      uid: 'user2',
      favoriteMovieIds: [],
      genreIds: [28, 35],
      actorIds: [],
      releaseYears: []
    };

    const score = service.calculateMatchScore(userA, userB);

    expect(score).toBe(25);
  });

  // 6. ACTOR SIMILARITY
  it('should calculate the actor similarity weight correctly', () => {
    const userB: MatchProfile = {
      ...userA,
      uid: 'user2',
      favoriteMovieIds: [],
      genreIds: [],
      actorIds: [100, 200],
      releaseYears: []
    };

    const score = service.calculateMatchScore(userA, userB);

    expect(score).toBe(20);
  });

  // 7. RELEASE YEAR SIMILARITY
  it('should calculate the release year similarity weight correctly', () => {
    const userB: MatchProfile = {
      ...userA,
      uid: 'user2',
      favoriteMovieIds: [],
      genreIds: [],
      actorIds: [],
      releaseYears: [2020, 2021]
    };

    const score = service.calculateMatchScore(userA, userB);

    expect(score).toBe(15);
  });

  // 8. PARTIAL MOVIE SIMILARITY
  it('should calculate partial movie similarity using Jaccard similarity', () => {
    const userB: MatchProfile = {
      ...userA,
      uid: 'user2',
      favoriteMovieIds: [1, 2, 4],
      genreIds: [],
      actorIds: [],
      releaseYears: []
    };

    // Intersection = 2, Union = 4
    // Similarity = 2 / 4 = 0.5
    // Movie contribution = 0.5 * 40 = 20
    const score = service.calculateMatchScore(userA, userB);

    expect(score).toBe(20);
  });

  // 9. YEAR DIFFERENCE
  it('should reduce the year similarity when release years differ', () => {
    const userB: MatchProfile = {
      ...userA,
      uid: 'user2',
      favoriteMovieIds: [],
      genreIds: [],
      actorIds: [],
      releaseYears: [2022]
    };

    // Compare [2020, 2021] with [2022].
    // Direction A -> B: (0.6 + 0.8) / 2 = 0.7
    // Direction B -> A: 0.8
    // Average = 0.75
    // Year contribution = 0.75 * 15 = 11.25
    const score = service.calculateMatchScore(userA, userB);

    expect(score).toBe(11.25);
  });

  // 10. EMPTY ARRAYS
  it('should return zero similarity when all preference arrays are empty', () => {
    const emptyProfileA: MatchProfile = {
      uid: 'user1',
      displayName: 'User One',
      favoriteMovieIds: [],
      photoDataUrl: '',
      genreIds: [],
      actorIds: [],
      releaseYears: []
    } as MatchProfile;

    const emptyProfileB: MatchProfile = {
      uid: 'user2',
      displayName: 'User Two',
      favoriteMovieIds: [],
      photoDataUrl: '',
      genreIds: [],
      actorIds: [],
      releaseYears: []
    } as MatchProfile;

    const score = service.calculateMatchScore(
      emptyProfileA,
      emptyProfileB
    );

    expect(score).toBe(0);
  });

  // 11. MISSING PREFERENCES
  it('should handle missing preference arrays safely', () => {
    const profileA = {
      uid: 'user1',
      displayName: 'User One'
    } as MatchProfile;

    const profileB = {
      uid: 'user2',
      displayName: 'User Two'
    } as MatchProfile;

    const score = service.calculateMatchScore(profileA, profileB);

    expect(score).toBe(0);
  });

  // 12. SCORE ROUNDING
  it('should round the final score to two decimal places', () => {
    const profileA: MatchProfile = {
      ...userA,
      favoriteMovieIds: [1, 2],
      genreIds: [10, 20],
      actorIds: [100],
      releaseYears: [2020]
    };

    const profileB: MatchProfile = {
      ...userA,
      uid: 'user2',
      favoriteMovieIds: [1, 3],
      genreIds: [10, 30],
      actorIds: [200],
      releaseYears: [2022]
    };

    const score = service.calculateMatchScore(profileA, profileB);

    expect(score).toBe(30.67);
    expect(Number.isInteger(score * 100)).toBe(true);
  });
});
