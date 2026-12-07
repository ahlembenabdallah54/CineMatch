import type { Routes } from '@angular/router';

export const routes: Routes = [
  {
    // Public entry point: the cinematic landing page
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./landing/landing.page').then((m) => m.LandingPage),
  },
  {
    path: 'login',
    loadComponent: () => import('./login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'register',
    loadComponent: () => import('./register/register.page').then((m) => m.RegisterPage),
  },
  {
    path: 'home',
    loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
  },
  {
    path: 'admin',
    loadComponent: () => import('./admin/admin.page').then((m) => m.AdminPage),
  },
  {
    path: 'profile',
    loadComponent: () => import('./pages/profile/profile.page').then((m) => m.ProfilePage),
  },
  {
    path: 'movie-details/:id',
    loadComponent: () => import('./pages/movie-details/movie-details.page').then((m) => m.MovieDetailsPage),
  },
  {
    path: 'favorites',
    loadComponent: () =>
      import('./pages/favorites/favorites.page')
        .then(m => m.FavoritesPage)
  },
  {
    path: 'matching',
    loadComponent: () =>
      import('./pages/matching/matching.page')
        .then(m => m.MatchingPage)
  },
  {
    path: 'member/:uid',
    loadComponent: () =>
      import('./pages/member-profile/member-profile.page')
        .then(m => m.MemberProfilePage)
  },
  {
    // Unknown URLs go to the landing page
    path: '**',
    redirectTo: '',
  },
];