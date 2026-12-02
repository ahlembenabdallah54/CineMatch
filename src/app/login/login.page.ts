import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnDestroy,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonItem,
  IonInput,
  IonIcon,
  IonNote,
  NavController,
} from '@ionic/angular';

import { AuthService } from '../services/auth.service';
import { flipIn, flipOut } from '../services/card-flip';

import { addIcons } from 'ionicons';
import {
  filmOutline,
  mailOutline,
  lockClosedOutline,
  eyeOutline,
  eyeOffOutline,
  arrowForwardOutline,
  alertCircleOutline,
} from 'ionicons/icons';

@Component({
  selector: 'app-login',
  standalone: true,
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButton,
    IonItem,
    IonInput,
    IonNote,
    IonIcon,
  ],
})
export class LoginPage implements OnDestroy {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private navCtrl = inject(NavController);
  private host = inject(ElementRef) as ElementRef<HTMLElement>;

  private destroyed = false;
  private flipping = false;

  loading = false;
  submitted = false;
  errorMessage = '';
  showPassword = false;

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  constructor() {
    addIcons({
      filmOutline,
      mailOutline,
      lockClosedOutline,
      eyeOutline,
      eyeOffOutline,
      arrowForwardOutline,
      alertCircleOutline,
    });
  }

  get email() {
    return this.loginForm.controls.email;
  }

  get password() {
    return this.loginForm.controls.password;
  }

  private get card(): HTMLElement | null {
    return this.host.nativeElement.querySelector('.login-container');
  }

  private refresh(): void {
    if (this.destroyed) {
      return;
    }
    this.cdr.detectChanges();
  }

  // FLIP TO THE REGISTER CARD
  async goToRegister(event: Event): Promise<void> {
    event.preventDefault();

    if (this.flipping) {
      return;
    }

    this.flipping = true;

    await flipOut(this.card);
    await this.navCtrl.navigateForward('/register', { animated: false });

    this.flipping = false;
  }

  async login(): Promise<void> {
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
      console.log('1. Starting login...');

      const user = await this.authService.login(email, password);

      console.log('2. Firebase authentication successful:', user.uid);

      const profile = await this.authService.getCurrentUserProfile();

      console.log('3. Firestore profile:', profile);
      console.log('4. User role:', profile?.['role']);

      if (profile?.['role'] === 'admin') {
        console.log('5. Redirecting to admin...');
        await this.router.navigateByUrl('/admin', {
          replaceUrl: true,
        });
      } else {
        console.log('5. Redirecting to home...');
        await this.router.navigateByUrl('/home', {
          replaceUrl: true,
        });
      }
    } catch (error: any) {
      console.error('LOGIN ERROR:', error);
      this.errorMessage = this.getErrorMessage(error);
    } finally {
      this.loading = false;
      this.refresh();
    }
  }

  ionViewWillEnter(): void {
    this.submitted = false;
    this.errorMessage = '';
    this.showPassword = false;
    this.loginForm.markAsUntouched();

    this.flipping = false;
    flipIn(this.card);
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