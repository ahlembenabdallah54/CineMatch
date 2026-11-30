
import {
  Injectable,
  inject,
  EnvironmentInjector,
  runInInjectionContext
} from '@angular/core';

import {
  Auth,
  authState,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut
} from '@angular/fire/auth';

import {
  Firestore,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  serverTimestamp
} from '@angular/fire/firestore';

import { firstValueFrom } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private injector = inject(EnvironmentInjector);

  // Observe authentication state
  readonly user$ = authState(this.auth);

  // REGISTER
  async register(
    firstName: string,
    lastName: string,
    age: number,
    email: string,
    password: string,
    photoDataUrl: string
  ) {

    const normalizedEmail = email.trim().toLowerCase();

    const credential = await runInInjectionContext(
      this.injector,
      () => createUserWithEmailAndPassword(
        this.auth,
        normalizedEmail,
        password
      )
    );

    const userData = {
      uid: credential.user.uid,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      age,
      email: normalizedEmail,
      photoDataUrl,
      role: 'user',
      isActive: true,
      createdAt: runInInjectionContext(
        this.injector,
        () => serverTimestamp()
      )
    };

    const userDocument = runInInjectionContext(
      this.injector,
      () => doc(this.firestore, 'users', credential.user.uid)
    );

    await runInInjectionContext(
      this.injector,
      () => setDoc(userDocument, userData)
    );

    return credential.user;
  }

  // LOGIN
  async login(email: string, password: string) {

    const credential = await runInInjectionContext(
      this.injector,
      () => signInWithEmailAndPassword(
        this.auth,
        email.trim().toLowerCase(),
        password
      )
    );

    const userDocument = runInInjectionContext(
      this.injector,
      () => doc(this.firestore, 'users', credential.user.uid)
    );

    const snapshot = await runInInjectionContext(
      this.injector,
      () => getDoc(userDocument)
    );

    if (!snapshot.exists()) {

      await runInInjectionContext(
        this.injector,
        () => signOut(this.auth)
      );

      throw new Error('User profile not found.');
    }

    const userData = snapshot.data();

    if (userData['isActive'] === false) {

      await runInInjectionContext(
        this.injector,
        () => signOut(this.auth)
      );

      throw new Error('Your account has been deactivated.');
    }

    return credential.user;
  }

  // LOGOUT
  async logout(): Promise<void> {

    await runInInjectionContext(
      this.injector,
      () => signOut(this.auth)
    );
  }

  // GET CURRENT USER PROFILE
  async getCurrentUserProfile() {

    // Wait for Firebase to restore authentication state
    const currentUser = await firstValueFrom(this.user$);

    if (!currentUser) {
      return null;
    }

    const userDocument = runInInjectionContext(
      this.injector,
      () => doc(this.firestore, 'users', currentUser.uid)
    );

    const snapshot = await runInInjectionContext(
      this.injector,
      () => getDoc(userDocument)
    );

    if (!snapshot.exists()) {
      return null;
    }

    return snapshot.data();
  }

  // UPDATE CURRENT USER PROFILE
  async updateCurrentUserProfile(
    firstName: string,
    lastName: string,
    age: number,
    photoDataUrl: string
  ): Promise<void> {

    const currentUser = await firstValueFrom(this.user$);

    if (!currentUser) {
      throw new Error('No authenticated user.');
    }

    const userDocument = runInInjectionContext(
      this.injector,
      () => doc(this.firestore, 'users', currentUser.uid)
    );

    await runInInjectionContext(
      this.injector,
      () => updateDoc(userDocument, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        age,
        photoDataUrl
      })
    );
  }
}
