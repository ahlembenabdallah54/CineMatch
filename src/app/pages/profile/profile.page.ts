import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonCard,
  IonCardContent,
  IonButton,
  IonIcon,
  IonAvatar,
  IonSpinner
} from '@ionic/angular';

import { AuthService } from '../../services/auth.service';
import { AppUser } from '../../models/user.model';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonCard,
    IonCardContent,
    IonButton,
    IonIcon,
    IonAvatar,
    IonSpinner
  ],
})
export class ProfilePage implements OnInit {

  user: AppUser | null = null;
  loading = true;
  errorMessage = '';

  constructor(private authService: AuthService) {}

  async ngOnInit() {
    await this.loadProfile();
  }

  async loadProfile() {
    this.loading = true;
    this.errorMessage = '';

    try {
      const data = await this.authService.getCurrentUserProfile();

      if (data) {
        this.user = data as AppUser;
      } else {
        this.errorMessage = 'User profile not found.';
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      this.errorMessage = 'Unable to load your profile.';
    } finally {
      this.loading = false;
    }
  }

  get initials(): string {
    if (!this.user) return '';

    return `${this.user.firstName?.charAt(0) ?? ''}${this.user.lastName?.charAt(0) ?? ''}`.toUpperCase();
  }

  async logout() {
    await this.authService.logout();
  }
}