
import { TestBed } from '@angular/core/testing';
import { Firestore } from '@angular/fire/firestore';
import { of, throwError } from 'rxjs';
import {
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { MatchProfileService } from './match-profiles.service';
import { AuthService } from './auth.service';
import { MovieService } from './movie';

const firestoreMocks = vi.hoisted(() => ({
  collection: vi.fn(),
  doc: vi.fn(),
  getDocs: vi.fn(),
  setDoc: vi.fn(),
  serverTimestamp: vi.fn()
}));

vi.mock('@angular/fire/firestore', () => ({
  Firestore: class Firestore {},
  collection: firestoreMocks.collection,
  doc: firestoreMocks.doc,
  getDocs: firestoreMocks.getDocs,
  setDoc: firestoreMocks.setDoc,
  serverTimestamp: firestoreMocks.serverTimestamp
}));

describe('MatchProfileService', () => {
  let service: MatchProfileService;

  const firestoreMock = {};
  const authServiceMock = {
    getCurrentUserProfile: vi.fn()
  };

  const movieServiceMock = {
    getMovieDetails: vi.fn(),
    getMovieCredits: vi.fn()
  };

  const favoritesCollectionMock = { id: 'favorites' };
  const profileRefMock = { id: 'user123' };

  const userMock = {
    uid: 'user123',
    firstName: 'Ahlem',
    lastName: 'Ben Abdallah',
    photoDataUrl: 'photo-data'
  };

  beforeEach(() => {
    vi.clearAllMocks();

    authServiceMock.getCurrentUserProfile.mockResolvedValue(userMock);

    movieServiceMock.getMovieDetails.mockReturnValue(
      of({
        genres: [{ id: 28, name: 'Action' }],
        release_date: '2020-05-15'
      })
    );

    movieServiceMock.getMovieCredits.mockReturnValue(
      of({
        cast: [{ id: 100, name: 'Actor One' }]
      })
    );

    firestoreMocks.collection.mockReturnValue(favoritesCollectionMock);
    firestoreMocks.doc.mockReturnValue(profileRefMock);
    firestoreMocks.getDocs.mockResolvedValue({
      docs: [{ id: '550' }]
    });
    firestoreMocks.setDoc.mockResolvedValue(undefined);
    firestoreMocks.serverTimestamp.mockReturnValue('mock-timestamp');

    TestBed.configureTestingModule({
      providers: [
        MatchProfileService,
        { provide: Firestore, useValue: firestoreMock },
        { provide: AuthService, useValue: authServiceMock },
        { provide: MovieService, useValue: movieServiceMock }
      ]
    });

    service = TestBed.inject(MatchProfileService);
  });

  // 1. SERVICE CREATION

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  // 2. AUTHENTICATION

  it('should throw an error when no user is authenticated', async () => {
    authServiceMock.getCurrentUserProfile.mockResolvedValue(null);

    await expect(service.refreshCurrentUserProfile())
      .rejects.toThrow(
        'You must be logged in to update your matching profile.'
      );

    expect(firestoreMocks.getDocs).not.toHaveBeenCalled();
    expect(firestoreMocks.setDoc).not.toHaveBeenCalled();
  });

  it('should reject a user profile without a valid UID', async () => {
    authServiceMock.getCurrentUserProfile.mockResolvedValue({
      firstName: 'Ahlem'
    });

    await expect(service.refreshCurrentUserProfile())
      .rejects.toThrow(
        'You must be logged in to update your matching profile.'
      );
  });

  // 3. FAVORITES RETRIEVAL

  it('should retrieve the current user favorites from Firestore', async () => {
    await service.refreshCurrentUserProfile();

    expect(firestoreMocks.collection).toHaveBeenCalledWith(
      firestoreMock,
      'users',
      'user123',
      'favorites'
    );

    expect(firestoreMocks.getDocs)
      .toHaveBeenCalledWith(favoritesCollectionMock);
  });

  it('should convert favorite document IDs into numbers', async () => {
    firestoreMocks.getDocs.mockResolvedValue({
      docs: [
        { id: '550' },
        { id: '680' }
      ]
    });

    await service.refreshCurrentUserProfile();

    expect(movieServiceMock.getMovieDetails)
      .toHaveBeenCalledWith(550);

    expect(movieServiceMock.getMovieDetails)
      .toHaveBeenCalledWith(680);
  });

  // 4. MOVIE PREFERENCE EXTRACTION

  it('should extract genres, actors and release years', async () => {
    await service.refreshCurrentUserProfile();

    const savedProfile = firestoreMocks.setDoc.mock.calls[0][1];

    expect(savedProfile.genreIds).toEqual([28]);
    expect(savedProfile.actorIds).toEqual([100]);
    expect(savedProfile.releaseYears).toEqual([2020]);
  });

  it('should remove duplicate genres, actors and release years', async () => {
    firestoreMocks.getDocs.mockResolvedValue({
      docs: [
        { id: '550' },
        { id: '680' }
      ]
    });

    movieServiceMock.getMovieDetails.mockReturnValue(
      of({
        genres: [
          { id: 28, name: 'Action' },
          { id: 12, name: 'Adventure' }
        ],
        release_date: '2020-05-15'
      })
    );

    movieServiceMock.getMovieCredits.mockReturnValue(
      of({
        cast: [
          { id: 100, name: 'Actor One' },
          { id: 200, name: 'Actor Two' }
        ]
      })
    );

    await service.refreshCurrentUserProfile();

    const savedProfile = firestoreMocks.setDoc.mock.calls[0][1];

    expect(savedProfile.genreIds).toEqual([28, 12]);
    expect(savedProfile.actorIds).toEqual([100, 200]);
    expect(savedProfile.releaseYears).toEqual([2020]);
  });

  it('should use only the first 10 cast members', async () => {
    const cast = Array.from({ length: 12 }, (_, index) => ({
      id: index + 1,
      name: `Actor ${index + 1}`
    }));

    movieServiceMock.getMovieCredits.mockReturnValue(
      of({ cast })
    );

    await service.refreshCurrentUserProfile();

    const savedProfile = firestoreMocks.setDoc.mock.calls[0][1];

    expect(savedProfile.actorIds).toHaveLength(10);
    expect(savedProfile.actorIds).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10
    ]);
  });

  it('should ignore movies without a valid release year', async () => {
    movieServiceMock.getMovieDetails.mockReturnValue(
      of({
        genres: [],
        release_date: 'invalid-date'
      })
    );

    await service.refreshCurrentUserProfile();

    const savedProfile = firestoreMocks.setDoc.mock.calls[0][1];

    expect(savedProfile.releaseYears).toEqual([]);
  });

  // 5. ERROR HANDLING

  it('should continue when movie details cannot be retrieved', async () => {
    const consoleErrorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    movieServiceMock.getMovieDetails.mockReturnValue(
      throwError(() => new Error('TMDB error'))
    );

    await expect(service.refreshCurrentUserProfile())
      .resolves.toBeUndefined();

    const savedProfile = firestoreMocks.setDoc.mock.calls[0][1];

    expect(savedProfile.favoriteMovieIds).toEqual([550]);
    expect(savedProfile.genreIds).toEqual([]);
    expect(savedProfile.actorIds).toEqual([]);
    expect(savedProfile.releaseYears).toEqual([]);

    consoleErrorSpy.mockRestore();
  });

  // 6. PROFILE SAVING

  it('should save the matching profile in the correct Firestore document', async () => {
    await service.refreshCurrentUserProfile();

    expect(firestoreMocks.doc).toHaveBeenCalledWith(
      firestoreMock,
      'matchProfiles',
      'user123'
    );

    expect(firestoreMocks.setDoc).toHaveBeenCalledWith(
      profileRefMock,
      expect.objectContaining({
        uid: 'user123',
        displayName: 'Ahlem Ben Abdallah',
        photoDataUrl: 'photo-data',
        favoriteMovieIds: [550],
        genreIds: [28],
        actorIds: [100],
        releaseYears: [2020],
        updatedAt: 'mock-timestamp'
      }),
      { merge: true }
    );
  });

  it('should save an empty matching profile when the user has no favorites', async () => {
    firestoreMocks.getDocs.mockResolvedValue({
      docs: []
    });

    await service.refreshCurrentUserProfile();

    const savedProfile = firestoreMocks.setDoc.mock.calls[0][1];

    expect(savedProfile.favoriteMovieIds).toEqual([]);
    expect(savedProfile.genreIds).toEqual([]);
    expect(savedProfile.actorIds).toEqual([]);
    expect(savedProfile.releaseYears).toEqual([]);

    expect(movieServiceMock.getMovieDetails).not.toHaveBeenCalled();
    expect(movieServiceMock.getMovieCredits).not.toHaveBeenCalled();
  });

  it('should propagate Firestore saving errors', async () => {
    firestoreMocks.setDoc.mockRejectedValue(
      new Error('Firestore save failed')
    );

    await expect(service.refreshCurrentUserProfile())
      .rejects.toThrow('Firestore save failed');
  });
});
