export interface AppUser {
  uid: string;
  firstName: string;
  lastName: string;
  age: number;
  email: string;
  photoDataUrl: string;
  role: 'user' | 'admin';
  isActive: boolean;
  createdAt?: unknown;
}