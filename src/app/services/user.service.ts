
import {
  Injectable,
  inject,
  EnvironmentInjector,
  runInInjectionContext
} from '@angular/core';

import {
  collection,
  doc,
  Firestore,
  getDocs,
  updateDoc
} from '@angular/fire/firestore';

@Injectable({
  providedIn: 'root'
})
export class UserService {

  private firestore = inject(Firestore);
  private injector = inject(EnvironmentInjector);

  // Get all users
  async getAllUsers() {
    const usersCollection = collection(this.firestore, 'users');

    const snapshot = await getDocs(usersCollection);

    return snapshot.docs.map(document => ({
      ...document.data(),
      uid: document.id
    }));
  }
    collection(firestore: Firestore, arg1: string): import("@firebase/firestore").Firestore {
        throw new Error('Method not implemented.');
    }

  // Deactivate user
  async deactivateUser(uid: string): Promise<void> {
    const userDocument = runInInjectionContext(
      this.injector,
      () => doc(this.firestore, 'users', uid)
    );

    await runInInjectionContext(
      this.injector,
      () => updateDoc(userDocument, { isActive: false })
    );
  }

  // Reactivate user
  async activateUser(uid: string): Promise<void> {
    const userDocument = runInInjectionContext(
      this.injector,
      () => doc(this.firestore, 'users', uid)
    );

    await runInInjectionContext(
      this.injector,
      () => updateDoc(userDocument, { isActive: true })
    );
  }
}
