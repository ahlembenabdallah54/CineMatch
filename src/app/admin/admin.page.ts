import { Component, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  logOutOutline,
  moonOutline,
  sunnyOutline
} from 'ionicons/icons';
import { addIcons } from 'ionicons';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonButtons,
  IonSearchbar,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonBadge,
  IonAvatar,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonSpinner,
  AlertController, IonIcon } from '@ionic/angular';

import { UserService } from '../services/user.service';
import { AuthService } from '../services/auth.service';
import { FormsModule } from '@angular/forms';
import { ThemeService } from '../services/theme.service';
interface AdminUser {
  uid: string;
  firstName: string;
  lastName: string;
  email: string;
  age: number;
  photoDataUrl?: string;
  role: 'user' | 'admin';
  isActive: boolean;
}

@Component({
  selector: 'app-admin',
  standalone: true,
  templateUrl: './admin.page.html',
  styleUrls: ['./admin.page.scss'],
  imports: [IonIcon, 
    CommonModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButton,
    IonButtons,
    IonSearchbar,
    IonCard,
    IonCardContent,
    IonBadge,
    IonAvatar,
    IonItem,
    IonLabel,
    IonList,
    IonNote,
    IonSpinner,
    FormsModule
  ]
})
export class AdminPage {
    constructor() {
      addIcons({
        logOutOutline,
        moonOutline,
        sunnyOutline
      });
  
    }
  private userService = inject(UserService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private alertController = inject(AlertController);
  private themeService = inject(ThemeService);

  users: AdminUser[] = [];
  adminName = '';
  adminPhoto = '';

  searchTerm = '';
  loading = true;
  errorMessage = '';
  updatingUserId: string | null = null;
  private cdr = inject(ChangeDetectorRef);
  // Statistics
  get totalUsers(): number {
    return this.users.length;
  }

  get activeUsers(): number {
    return this.users.filter(user => user.isActive).length;
  }

  get inactiveUsers(): number {
    return this.users.filter(user => !user.isActive).length;
  }

  get adminCount(): number {
    return this.users.filter(user => user.role === 'admin').length;
  }

  // Search filter
  get filteredUsers(): AdminUser[] {
    const term = this.searchTerm.trim().toLowerCase();

    if (!term) {
      return this.users;
    }

    return this.users.filter(user => {
      const fullName =
        `${user.firstName} ${user.lastName}`.toLowerCase();

      return (
        fullName.includes(term) ||
        user.email.toLowerCase().includes(term)
      );
    });
  }

  // Load users whenever the page opens
  async ionViewWillEnter(): Promise<void> {
    const isAdmin = await this.loadAdminProfile();
    if (isAdmin) {
      await this.loadUsers();
    }
  }

  async loadAdminProfile(): Promise<boolean> {
    try {
      const profile = await this.authService.getCurrentUserProfile();
      if (profile) {
        if (profile['role'] !== 'admin') {
          await this.router.navigateByUrl('/home', { replaceUrl: true });
          return false;
        }

        this.adminName =
          `${profile['firstName'] || ''} ${profile['lastName'] || ''}`.trim();
        this.adminPhoto = profile['photoDataUrl'] || '';
        return true;
      }
    } catch (error) {
      console.error('Unable to load admin profile:', error);
    } finally {
      this.cdr.detectChanges();
    }

    await this.router.navigateByUrl('/home', { replaceUrl: true });
    return false;
  }

  get adminInitial(): string {
    return this.adminName ? this.adminName.charAt(0).toUpperCase() : '?';
  }

    async loadUsers(): Promise<void> {
    this.loading = true;
    this.errorMessage = '';
    this.cdr.detectChanges();

    try {
      const data = await this.userService.getAllUsers();

      this.users = data as AdminUser[];

    } catch (error) {

      this.errorMessage =
        'Unable to load users. Please check your permissions and internet connection.';
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }

  // Activate or deactivate a user

  async toggleUserStatus(user: AdminUser): Promise<void> {
    if (user.role === 'admin' || this.updatingUserId) {
      return;
    }

    const activate = !user.isActive;

    const alert = await this.alertController.create({
      header: activate ? 'Activate user?' : 'Deactivate user?',
      message: activate
        ? `Are you sure you want to activate ${user.firstName} ${user.lastName}?`
        : `Are you sure you want to deactivate ${user.firstName} ${user.lastName}?`,
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: activate ? 'Activate' : 'Deactivate',
          role: 'confirm'
        }
      ]
    });

    await alert.present();

    const { role } = await alert.onDidDismiss();

    if (role !== 'confirm') {
      return;
    }

    this.updatingUserId = user.uid;
    this.errorMessage = '';
    this.cdr.detectChanges();

    try {
      if (activate) {
        await this.userService.activateUser(user.uid);
      } else {
        await this.userService.deactivateUser(user.uid);
      }

      // Update the local user immediately after Firestore succeeds.
      user.isActive = activate;

      console.log(
        `${user.firstName} account status updated:`,
        user.isActive
      );

    } catch (error) {
      console.error('Could not update user:', error);

      this.errorMessage =
        'The account status could not be updated. Please try again.';

    } finally {
      this.updatingUserId = null;
      this.cdr.detectChanges();
    }
  }


  getInitials(user: AdminUser): string {
    return `${user.firstName?.charAt(0) ?? ''}${user.lastName?.charAt(0) ?? ''}`.toUpperCase();
  }

  goToProfile(): void {
    this.router.navigate(['/profile'], {
      queryParams: { from: 'admin' }
    });
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  get isDark(): boolean {
    return this.themeService.isDarkMode;
  }

  async logout(): Promise<void> {
    try {
      await this.authService.logout();
      await this.router.navigateByUrl('/login', {
        replaceUrl: true
      });
    } catch (error) {
      console.error('Logout failed:', error);
      this.errorMessage = 'Logout failed. Please try again.';
    }
  }
}
