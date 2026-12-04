
import {
  Injectable,
  inject,
  EnvironmentInjector,
  runInInjectionContext
} from '@angular/core';

import {
  Firestore,
  doc,
  collection,
  setDoc,
  deleteDoc,
  getDocs,
  serverTimestamp
} from '@angular/fire/firestore';

import { AuthService } from './auth.service';
import { MatchProfileService } from './match-profiles.service';
@Injectable({
  providedIn: 'root'
})
export class FavoriteService {

  private authService = inject(AuthService);
  private firestore = inject(Firestore);
  private injector = inject(EnvironmentInjector);
  private matchProfileService = inject(MatchProfileService);

  // ADD TO FAVORITES
  async addFavorite(movieId: string): Promise<void> {
    const profile = await this.authService.getCurrentUserProfile();

    if (!profile?.['uid']) {
      throw new Error('You must be logged in.');
    }

    const favoriteRef = runInInjectionContext(
      this.injector,
      () => doc(
        this.firestore,
        'users',
        String(profile['uid']),
        'favorites',
        movieId
      )
    );

    await runInInjectionContext(
      this.injector,
      () => setDoc(favoriteRef, {
        movieId,
        addedAt: serverTimestamp()
      })
    );
    // Refresh the user's matching profile
    try {
      await this.matchProfileService.refreshCurrentUserProfile();
    } catch (error) {
      console.error('Could not refresh matching profile:', error);
    }
  }

  // REMOVE FROM FAVORITES
  async removeFavorite(movieId: string): Promise<void> {
    const profile = await this.authService.getCurrentUserProfile();

    if (!profile?.['uid']) {
      throw new Error('You must be logged in.');
    }

    const favoriteRef = runInInjectionContext(
      this.injector,
      () => doc(
        this.firestore,
        'users',
        String(profile['uid']),
        'favorites',
        movieId
      )
    );

    await runInInjectionContext(
      this.injector,
      () => deleteDoc(favoriteRef)
    );
    // Refresh the user's matching profile
    try {
      await this.matchProfileService.refreshCurrentUserProfile();
    } catch (error) {
      console.error('Could not refresh matching profile:', error);
    }
  }

  // GET ALL FAVORITE MOVIE IDS
  async getFavoriteIds(): Promise<string[]> {
    const profile = await this.authService.getCurrentUserProfile();

    if (!profile?.['uid']) {
      return [];
    }

    const favoritesCollection = runInInjectionContext(
      this.injector,
      () => collection(
        this.firestore,
        'users',
        String(profile['uid']),
        'favorites'
      )
    );

    const snapshot = await runInInjectionContext(
      this.injector,
      () => getDocs(favoritesCollection)
    );

    return snapshot.docs.map(document => document.id);
  }
}
