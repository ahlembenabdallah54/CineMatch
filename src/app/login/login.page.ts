import { ChangeDetectorRef, Component, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonItem,
  IonInput,
  IonNote,  
} from '@ionic/angular';

import { AuthService } from '../services/auth.service';
import { addIcons } from 'ionicons';

@Component({
  selector: 'app-login',
  standalone: true,
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButton,
    IonItem,
    IonInput,
    IonNote,
  ],
})
export class LoginPage implements OnDestroy {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  private destroyed = false;

  loading = false;
  submitted = false;
  errorMessage = '';

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  get email() {
    return this.loginForm.controls.email;
  }

  get password() {
    return this.loginForm.controls.password;
  }

  /**
   * Forces the view to update right away. State changed after an `await`
   * (the Firebase call) is not always rendered until the next user event,
   * which is why the error only appeared after clicking another field.
   */
  private refresh(): void {
    if (this.destroyed) {
      return;
    }
    this.cdr.detectChanges();
  }

  async login(): Promise<void> {
    // Show validation and authentication errors only after Login is clicked.
    this.submitted = true;
    this.errorMessage = '';

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.refresh();

    const email = this.email.value ?? '';
    const password = this.password.value ?? '';

    try {
      await this.authService.login(email, password);
      await this.router.navigateByUrl('/home');
    } catch (error: any) {
      this.errorMessage = this.getErrorMessage(error);
    } finally {
      this.loading = false;
      // Display the error immediately
      this.refresh();
    }
  }

  ionViewWillEnter(): void {
    this.submitted = false;
    this.errorMessage = '';
    this.loginForm.markAsUntouched();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
  }

  private getErrorMessage(error: any): string {
    switch (error?.code) {
      case 'auth/invalid-credential':
        return 'Incorrect email or password. Please check your details.';

      case 'auth/user-not-found':
        return 'No account found with this email. Please register first.';

      case 'auth/wrong-password':
        return 'Incorrect password. Please try again.';

      case 'auth/invalid-email':
        return 'Please enter a valid email address.';

      case 'auth/too-many-requests':
        return 'Too many login attempts. Please try again later.';

      case 'auth/network-request-failed':
        return 'Network error. Please check your internet connection.';

      case 'auth/user-disabled':
        return 'This account has been disabled.';

      default:
        if (error?.message === 'Your account has been deactivated.') {
          return 'Your account has been deactivated. Please contact the administrator.';
        }

        return 'Login failed. Please check your details and try again.';
    }
  }
}