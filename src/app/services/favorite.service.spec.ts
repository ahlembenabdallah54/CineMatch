import { TestBed } from '@angular/core/testing';
import { Firestore } from '@angular/fire/firestore';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FavoriteService } from './favorite.service';
import { AuthService } from './auth.service';
import { MatchProfileService } from './match-profiles.service';

const firestoreMocks = vi.hoisted(() => ({
  doc: vi.fn(),
  collection: vi.fn(),
  setDoc: vi.fn(),
  deleteDoc: vi.fn(),
  getDocs: vi.fn(),
  serverTimestamp: vi.fn()
}));

vi.mock('@angular/fire/firestore', () => ({
  Firestore: class Firestore {},
  doc: firestoreMocks.doc,
  collection: firestoreMocks.collection,
  setDoc: firestoreMocks.setDoc,
  deleteDoc: firestoreMocks.deleteDoc,
  getDocs: firestoreMocks.getDocs,
  serverTimestamp: firestoreMocks.serverTimestamp
}));


describe('FavoriteService', () => {
  let service: FavoriteService;

  const authServiceMock = {
    getCurrentUserProfile: vi.fn()
  };

  const matchProfileServiceMock = {
    refreshCurrentUserProfile: vi.fn()
  };

  const firestoreMock = {};

  const favoriteRefMock = { id: 'movie123' };
  const collectionRefMock = { id: 'favorites' };

  beforeEach(() => {
    vi.clearAllMocks();

    authServiceMock.getCurrentUserProfile.mockResolvedValue({
      uid: 'user123'
    });

    matchProfileServiceMock.refreshCurrentUserProfile.mockResolvedValue(undefined);

    firestoreMocks.doc.mockReturnValue(favoriteRefMock);
    firestoreMocks.collection.mockReturnValue(collectionRefMock);
    firestoreMocks.setDoc.mockResolvedValue(undefined);
    firestoreMocks.deleteDoc.mockResolvedValue(undefined);
    firestoreMocks.serverTimestamp.mockReturnValue('mock-timestamp');

    firestoreMocks.getDocs.mockResolvedValue({
      docs: [
        { id: 'movie123' },
        { id: 'movie456' },
        { id: 'movie789' }
      ]
    });

    TestBed.configureTestingModule({
      providers: [
        FavoriteService,
        { provide: AuthService, useValue: authServiceMock },
        { provide: Firestore, useValue: firestoreMock },
        {
          provide: MatchProfileService,
          useValue: matchProfileServiceMock
        }
      ]
    });

    service = TestBed.inject(FavoriteService);
  });

  // 1. SERVICE CREATION
  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  // 2. ADD FAVORITE
  it('should add a movie to the user favorites', async () => {
    await service.addFavorite('movie123');

    expect(firestoreMocks.doc).toHaveBeenCalledWith(
      firestoreMock,
      'users',
      'user123',
      'favorites',
      'movie123'
    );

    expect(firestoreMocks.setDoc).toHaveBeenCalledWith(
      favoriteRefMock,
      {
        movieId: 'movie123',
        addedAt: 'mock-timestamp'
      }
    );
  });

  it('should refresh the matching profile after adding a favorite', async () => {
    await service.addFavorite('movie123');

    expect(matchProfileServiceMock.refreshCurrentUserProfile)
      .toHaveBeenCalled();
  });

  it('should throw an error when adding a favorite without authentication', async () => {
    authServiceMock.getCurrentUserProfile.mockResolvedValue(null);

    await expect(service.addFavorite('movie123'))
      .rejects.toThrow('You must be logged in.');

    expect(firestoreMocks.setDoc).not.toHaveBeenCalled();
  });

  it('should not fail when matching profile refresh fails after adding a favorite', async () => {
    const consoleErrorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    matchProfileServiceMock.refreshCurrentUserProfile
      .mockRejectedValue(new Error('Refresh failed'));

    await expect(service.addFavorite('movie123')).resolves.toBeUndefined();

    expect(firestoreMocks.setDoc).toHaveBeenCalled();

    consoleErrorSpy.mockRestore();
  });

  // 3. REMOVE FAVORITE
  it('should remove a movie from the user favorites', async () => {
    await service.removeFavorite('movie123');

    expect(firestoreMocks.doc).toHaveBeenCalledWith(
      firestoreMock,
      'users',
      'user123',
      'favorites',
      'movie123'
    );

    expect(firestoreMocks.deleteDoc)
      .toHaveBeenCalledWith(favoriteRefMock);
  });

  it('should refresh the matching profile after removing a favorite', async () => {
    await service.removeFavorite('movie123');

    expect(matchProfileServiceMock.refreshCurrentUserProfile)
      .toHaveBeenCalled();
  });

  it('should throw an error when removing a favorite without authentication', async () => {
    authServiceMock.getCurrentUserProfile.mockResolvedValue(null);

    await expect(service.removeFavorite('movie123'))
      .rejects.toThrow('You must be logged in.');

    expect(firestoreMocks.deleteDoc).not.toHaveBeenCalled();
  });

  it('should not fail when matching profile refresh fails after removing a favorite', async () => {
    const consoleErrorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    matchProfileServiceMock.refreshCurrentUserProfile
      .mockRejectedValue(new Error('Refresh failed'));

    await expect(service.removeFavorite('movie123')).resolves.toBeUndefined();

    expect(firestoreMocks.deleteDoc).toHaveBeenCalled();

    consoleErrorSpy.mockRestore();
  });

  // 4. GET FAVORITE IDS
  it('should return all favorite movie IDs', async () => {
    const result = await service.getFavoriteIds();

    expect(result).toEqual([
      'movie123',
      'movie456',
      'movie789'
    ]);
  });

  it('should retrieve favorites from the current user collection', async () => {
    await service.getFavoriteIds();

    expect(firestoreMocks.collection).toHaveBeenCalledWith(
      firestoreMock,
      'users',
      'user123',
      'favorites'
    );

    expect(firestoreMocks.getDocs).toHaveBeenCalledWith(collectionRefMock);
  });

  it('should return an empty array when no user is authenticated', async () => {
    authServiceMock.getCurrentUserProfile.mockResolvedValue(null);

    const result = await service.getFavoriteIds();

    expect(result).toEqual([]);
    expect(firestoreMocks.getDocs).not.toHaveBeenCalled();
  });

  it('should return an empty array when the user has no favorites', async () => {
    firestoreMocks.getDocs.mockResolvedValue({
      docs: []
    });

    const result = await service.getFavoriteIds();

    expect(result).toEqual([]);
  });

  it('should propagate Firestore errors when retrieving favorites', async () => {
    firestoreMocks.getDocs.mockRejectedValue(
      new Error('Firestore error')
    );

    await expect(service.getFavoriteIds())
      .rejects.toThrow('Firestore error');
  });
});
