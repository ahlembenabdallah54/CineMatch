
import { Injectable, inject } from '@angular/core';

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
  serverTimestamp
} from '@angular/fire/firestore';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private auth = inject(Auth);
  private firestore = inject(Firestore);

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

    // Firebase throws auth/email-already-in-use if the email exists.
    // Do not catch that error here.
    const credential = await createUserWithEmailAndPassword(
      this.auth,
      normalizedEmail,
      password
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
      createdAt: serverTimestamp()
    };

    await setDoc(
      doc(this.firestore, 'users', credential.user.uid),
      userData
    );

    return credential.user;
  }

  // LOGIN
  async login(email: string, password: string) {

    const credential = await signInWithEmailAndPassword(
      this.auth,
      email.trim().toLowerCase(),
      password
    );

    const userDocument = await getDoc(
      doc(this.firestore, 'users', credential.user.uid)
    );

    if (!userDocument.exists()) {
      await signOut(this.auth);
      throw new Error('User profile not found.');
    }

    const userData = userDocument.data();

    if (userData['isActive'] === false) {
      await signOut(this.auth);
      throw new Error('Your account has been deactivated.');
    }

    return credential.user;
  }

  // LOGOUT
  async logout(): Promise<void> {
    await signOut(this.auth);
  }
  readonly user$ = authState(this.auth);
  // GET CURRENT USER PROFILE
  async getCurrentUserProfile() {

    const currentUser = this.auth.currentUser;

    if (!currentUser) {
      return null;
    }

    const userDocument = await getDoc(
      doc(this.firestore, 'users', currentUser.uid)
    );

    if (!userDocument.exists()) {
      return null;
    }

    return userDocument.data();
  }
}
