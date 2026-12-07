
import { TestBed } from '@angular/core/testing';
import { Auth } from '@angular/fire/auth';
import { Firestore } from '@angular/fire/firestore';
import { BehaviorSubject } from 'rxjs';

import {
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { AuthService } from './auth.service';

const firebaseMocks = vi.hoisted(() => ({
  authState: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
  doc: vi.fn(),
  setDoc: vi.fn(),
  getDoc: vi.fn(),
  updateDoc: vi.fn(),
  serverTimestamp: vi.fn()
}));

vi.mock('@angular/fire/auth', () => ({
  Auth: class Auth {},
  authState: firebaseMocks.authState,
  createUserWithEmailAndPassword:
    firebaseMocks.createUserWithEmailAndPassword,
  signInWithEmailAndPassword:
    firebaseMocks.signInWithEmailAndPassword,
  signOut: firebaseMocks.signOut
}));

vi.mock('@angular/fire/firestore', () => ({
  Firestore: class Firestore {},
  doc: firebaseMocks.doc,
  setDoc: firebaseMocks.setDoc,
  getDoc: firebaseMocks.getDoc,
  updateDoc: firebaseMocks.updateDoc,
  serverTimestamp: firebaseMocks.serverTimestamp
}));

describe('AuthService', () => {
  let service: AuthService;
  let authStateSubject: BehaviorSubject<any>;

  const authMock = {};
  const firestoreMock = {};

  const userMock = {
    uid: 'user123',
    email: 'ahlem@example.com'
  };

  const documentRefMock = {
    id: 'user123'
  };

  beforeEach(() => {
    vi.clearAllMocks();

    // Create a fresh authentication state for each test
    authStateSubject = new BehaviorSubject(userMock);

    firebaseMocks.authState.mockReturnValue(
      authStateSubject.asObservable()
    );

    // Default Firestore mocks
    firebaseMocks.doc.mockReturnValue(documentRefMock);

    firebaseMocks.setDoc.mockResolvedValue(undefined);
    firebaseMocks.updateDoc.mockResolvedValue(undefined);

    firebaseMocks.getDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({
        firstName: 'Ahlem',
        lastName: 'Ben Abdallah',
        isActive: true
      })
    });

    firebaseMocks.serverTimestamp.mockReturnValue(
      'mock-timestamp'
    );

    // Default Firebase authentication mocks
    firebaseMocks.createUserWithEmailAndPassword.mockResolvedValue({
      user: userMock
    });

    firebaseMocks.signInWithEmailAndPassword.mockResolvedValue({
      user: userMock
    });

    firebaseMocks.signOut.mockResolvedValue(undefined);

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        {
          provide: Auth,
          useValue: authMock
        },
        {
          provide: Firestore,
          useValue: firestoreMock
        }
      ]
    });

    service = TestBed.inject(AuthService);
  });

  // ==========================================
  // 1. SERVICE CREATION
  // ==========================================

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should expose the authentication state observable', () => {
    expect(service.user$).toBeDefined();

    expect(firebaseMocks.authState)
      .toHaveBeenCalledWith(authMock);
  });

  // ==========================================
  // 2. REGISTRATION
  // ==========================================

  it('should register a user with normalized email', async () => {
    const result = await service.register(
      'Ahlem',
      'Ben Abdallah',
      24,
      ' AHLEM@EXAMPLE.COM ',
      'password123',
      'photo-data'
    );

    expect(
      firebaseMocks.createUserWithEmailAndPassword
    ).toHaveBeenCalledWith(
      authMock,
      'ahlem@example.com',
      'password123'
    );

    expect(result).toEqual(userMock);
  });

  it('should create a Firestore profile after registration', async () => {
    await service.register(
      'Ahlem',
      'Ben Abdallah',
      24,
      'ahlem@example.com',
      'password123',
      'photo-data'
    );

    expect(firebaseMocks.doc).toHaveBeenCalledWith(
      firestoreMock,
      'users',
      'user123'
    );

    expect(firebaseMocks.setDoc).toHaveBeenCalledWith(
      documentRefMock,
      expect.objectContaining({
        uid: 'user123',
        firstName: 'Ahlem',
        lastName: 'Ben Abdallah',
        age: 24,
        email: 'ahlem@example.com',
        photoDataUrl: 'photo-data',
        role: 'user',
        isActive: true,
        createdAt: 'mock-timestamp'
      })
    );
  });

  it('should trim first and last names during registration', async () => {
    await service.register(
      ' Ahlem ',
      ' Ben Abdallah ',
      24,
      'ahlem@example.com',
      'password123',
      'photo-data'
    );

    const savedData =
      firebaseMocks.setDoc.mock.calls[0][1];

    expect(savedData.firstName).toBe('Ahlem');
    expect(savedData.lastName).toBe('Ben Abdallah');
  });

  it('should propagate registration errors', async () => {
    firebaseMocks.createUserWithEmailAndPassword
      .mockRejectedValue(
        new Error('Registration failed')
      );

    await expect(
      service.register(
        'Ahlem',
        'Ben Abdallah',
        24,
        'ahlem@example.com',
        'password123',
        'photo-data'
      )
    ).rejects.toThrow('Registration failed');

    expect(firebaseMocks.setDoc)
      .not.toHaveBeenCalled();
  });

  // ==========================================
  // 3. LOGIN
  // ==========================================

  it('should log in with normalized email', async () => {
    await service.login(
      ' AHLEM@EXAMPLE.COM ',
      'password123'
    );

    expect(
      firebaseMocks.signInWithEmailAndPassword
    ).toHaveBeenCalledWith(
      authMock,
      'ahlem@example.com',
      'password123'
    );
  });

  it('should retrieve the user Firestore profile after login', async () => {
    await service.login(
      'ahlem@example.com',
      'password123'
    );

    expect(firebaseMocks.doc).toHaveBeenCalledWith(
      firestoreMock,
      'users',
      'user123'
    );

    expect(firebaseMocks.getDoc)
      .toHaveBeenCalledWith(documentRefMock);
  });

  it('should return the authenticated user after successful login', async () => {
    const result = await service.login(
      'ahlem@example.com',
      'password123'
    );

    expect(result).toEqual(userMock);
  });

  it('should sign out and throw an error when the profile does not exist', async () => {
    firebaseMocks.getDoc.mockResolvedValue({
      exists: () => false
    });

    await expect(
      service.login(
        'ahlem@example.com',
        'password123'
      )
    ).rejects.toThrow('User profile not found.');

    expect(firebaseMocks.signOut)
      .toHaveBeenCalledWith(authMock);
  });

  it('should sign out and reject a deactivated account', async () => {
    firebaseMocks.getDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({
        isActive: false
      })
    });

    await expect(
      service.login(
        'ahlem@example.com',
        'password123'
      )
    ).rejects.toThrow(
      'Your account has been deactivated.'
    );

    expect(firebaseMocks.signOut)
      .toHaveBeenCalledWith(authMock);
  });

  it('should propagate Firebase login errors', async () => {
    firebaseMocks.signInWithEmailAndPassword
      .mockRejectedValue(
        new Error('Invalid credentials')
      );

    await expect(
      service.login(
        'ahlem@example.com',
        'wrong-password'
      )
    ).rejects.toThrow('Invalid credentials');
  });

  // ==========================================
  // 4. LOGOUT
  // ==========================================

  it('should log out the current user', async () => {
    await service.logout();

    expect(firebaseMocks.signOut)
      .toHaveBeenCalledWith(authMock);
  });

  it('should propagate logout errors', async () => {
    firebaseMocks.signOut.mockRejectedValue(
      new Error('Logout failed')
    );

    await expect(
      service.logout()
    ).rejects.toThrow('Logout failed');
  });

  // ==========================================
  // 5. GET CURRENT USER PROFILE
  // ==========================================

  it('should return the current user profile', async () => {
    const result =
      await service.getCurrentUserProfile();

    expect(result).toEqual({
      firstName: 'Ahlem',
      lastName: 'Ben Abdallah',
      isActive: true
    });
  });

  it('should return null when no user is authenticated', async () => {
    authStateSubject.next(null);

    const result =
      await service.getCurrentUserProfile();

    expect(result).toBeNull();

    expect(firebaseMocks.getDoc)
      .not.toHaveBeenCalled();
  });

  it('should return null when the user profile does not exist', async () => {
    firebaseMocks.getDoc.mockResolvedValue({
      exists: () => false
    });

    const result =
      await service.getCurrentUserProfile();

    expect(result).toBeNull();
  });

  // ==========================================
  // 6. UPDATE CURRENT USER PROFILE
  // ==========================================

  it('should update the current user profile', async () => {
    await service.updateCurrentUserProfile(
      'Ahlem',
      'Ben Abdallah',
      24,
      'new-photo-data'
    );

    expect(firebaseMocks.updateDoc).toHaveBeenCalledWith(
      documentRefMock,
      {
        firstName: 'Ahlem',
        lastName: 'Ben Abdallah',
        age: 24,
        photoDataUrl: 'new-photo-data'
      }
    );
  });

  it('should trim names when updating the profile', async () => {
    await service.updateCurrentUserProfile(
      ' Ahlem ',
      ' Ben Abdallah ',
      24,
      'photo-data'
    );

    const updatedData =
      firebaseMocks.updateDoc.mock.calls[0][1];

    expect(updatedData.firstName).toBe('Ahlem');
    expect(updatedData.lastName).toBe('Ben Abdallah');
  });

  it('should throw an error when updating without authentication', async () => {
    authStateSubject.next(null);

    await expect(
      service.updateCurrentUserProfile(
        'Ahlem',
        'Ben Abdallah',
        24,
        'photo-data'
      )
    ).rejects.toThrow('No authenticated user.');

    expect(firebaseMocks.updateDoc)
      .not.toHaveBeenCalled();
  });

  it('should propagate Firestore update errors', async () => {
    firebaseMocks.updateDoc.mockRejectedValue(
      new Error('Update failed')
    );

    await expect(
      service.updateCurrentUserProfile(
        'Ahlem',
        'Ben Abdallah',
        24,
        'photo-data'
      )
    ).rejects.toThrow('Update failed');
  });
});
