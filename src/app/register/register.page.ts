import {
  Component,
  inject,
  ViewChild,
  ElementRef,
  OnDestroy,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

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
  NavController
} from '@ionic/angular';

import { addIcons } from 'ionicons';

import {
  personCircleOutline,
  cameraOutline,
  imagesOutline,
  filmOutline,
  arrowForwardOutline,
  alertCircleOutline
} from 'ionicons/icons';

import {
  Camera,
  MediaTypeSelection
} from '@capacitor/camera';

import { Capacitor } from '@capacitor/core';

// Adjust this path if your AuthService is in another folder.
import { AuthService } from '../services/auth.service';
import { flipIn, flipOut } from '../services/card-flip';

@Component({
  selector: 'app-register',
  standalone: true,
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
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
    IonIcon,
    IonNote
  ]
})
export class RegisterPage implements OnInit, OnDestroy {

  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private navCtrl = inject(NavController);
  private host = inject(ElementRef) as ElementRef<HTMLElement>;

  private destroyed = false;
  private flipping = false;

  constructor() {
    addIcons({
  personCircleOutline,
  cameraOutline,
  imagesOutline,
  filmOutline,
  arrowForwardOutline,
  alertCircleOutline
});
  }

  // FORM
  registerForm = this.fb.group({
    firstName: [
      '',
      [Validators.required, Validators.minLength(2)]
    ],

    lastName: [
      '',
      [Validators.required, Validators.minLength(2)]
    ],

    age: [
      null as number | null,
      [
        Validators.required,
        Validators.min(13),
        Validators.max(120)
      ]
    ],

    email: [
      '',
      [Validators.required, Validators.email]
    ],

    password: [
      '',
      [Validators.required, Validators.minLength(6)]
    ]
  });

  // STATE
  step = 1; // 1 = photo + name + age, 2 = email + password
  loading = false;
  errorMessage = '';
  emailAlreadyExists = false;
  photoError = '';

  photoDataUrl: string | null = null;
  photoPreviewUrl: string | null = null;

  cameraActive = false;

  private cameraVideo?: HTMLVideoElement;
  private cameraStream?: MediaStream;

  ngOnInit(): void {
    this.emailAlreadyExists = false;
    this.errorMessage = '';
    this.photoError = '';
  }

  // The card that flips
  private get card(): HTMLElement | null {
    return this.host.nativeElement.querySelector('.register-container');
  }

  // Flip the new card in when this page appears
  ionViewWillEnter(): void {
    this.flipping = false;
    flipIn(this.card);
  }

  // FLIP BACK TO THE LOGIN CARD
  async goToLogin(event: Event): Promise<void> {
    event.preventDefault();

    if (this.flipping) {
      return;
    }

    this.flipping = true;

    this.stopCamera();

    await flipOut(this.card);
    await this.navCtrl.navigateBack('/login', { animated: false });

    this.flipping = false;
  }

  /**
   * Forces the view to update right away.
   * State changed after an `await` (camera permission, Firebase call...)
   * is not always picked up by Angular until the next user event
   * (this is why you had to click again). This fixes that.
   */
  private refresh(): void {
    if (this.destroyed) {
      return;
    }
    this.cdr.detectChanges();
  }

  // STEP 1 -> STEP 2
  nextStep(): void {

    const controls = this.registerForm.controls;

    controls.firstName.markAsTouched();
    controls.lastName.markAsTouched();
    controls.age.markAsTouched();

    if (
      controls.firstName.invalid ||
      controls.lastName.invalid ||
      controls.age.invalid
    ) {
      return;
    }

    if (!this.photoDataUrl) {
      this.photoError = 'Please take or select a profile photo.';
      return;
    }

    this.photoError = '';
    this.step = 2;
    this.refresh();
  }

  // STEP 2 -> STEP 1
  previousStep(): void {
    this.errorMessage = '';
    this.step = 1;
    this.refresh();
  }

  // CONNECT CAMERA PREVIEW
  @ViewChild('cameraPreview')
  set cameraPreview(
    element: ElementRef<HTMLVideoElement> | undefined
  ) {

    if (!element) {
      this.cameraVideo = undefined;
      return;
    }

    this.cameraVideo = element.nativeElement;

    if (this.cameraStream) {
      this.cameraVideo.srcObject = this.cameraStream;

      this.cameraVideo.play().catch(error => {
        console.error('Video playback error:', error);
        this.photoError = 'Unable to start camera preview.';
        this.refresh();
      });
    }
  }

  // TAKE PHOTO
  async takePhoto(): Promise<void> {

    try {
      this.errorMessage = '';
      this.photoError = '';

      if (Capacitor.getPlatform() === 'web') {

        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error(
            'Camera access is not supported. Use HTTPS or localhost.'
          );
        }

        // Make sure no previous stream is still running
        this.cameraStream?.getTracks().forEach(track => track.stop());

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user' },
          audio: false
        });

        this.cameraStream = stream;
        this.cameraActive = true;

        // Render the <video> immediately (no second click needed)
        this.refresh();
        return;
      }

      const result = await Camera.takePhoto({
        quality: 70,
        includeMetadata: true
      });

      if (!result.thumbnail) {
        throw new Error('The camera did not return a photo.');
      }

      this.photoDataUrl = this.convertToDataUrl(
        result.thumbnail,
        result.metadata?.format
      );

      this.photoPreviewUrl = result.webPath ?? this.photoDataUrl;
      this.refresh();

    } catch (error) {
      console.error('Camera error:', error);

      this.photoError =
        (error as Error).message || 'Unable to open the camera.';

      this.stopCamera();
    }
  }

  // CAPTURE PHOTO
  capturePhoto(): void {

    const video = this.cameraVideo;

    if (!video || !video.videoWidth || !video.videoHeight) {
      this.photoError = 'Camera is not ready. Please try again.';
      return;
    }

    const canvas = document.createElement('canvas');

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext('2d');

    if (!context) {
      this.photoError = 'Unable to capture the photo.';
      return;
    }

    context.drawImage(video, 0, 0);

    const photo = canvas.toDataURL('image/jpeg', 0.7);

    this.photoDataUrl = photo;
    this.photoPreviewUrl = photo;
    this.photoError = '';

    this.stopCamera();
  }

  // STOP CAMERA
  stopCamera(): void {

    this.cameraStream?.getTracks().forEach(track => track.stop());

    if (this.cameraVideo) {
      this.cameraVideo.srcObject = null;
    }

    this.cameraStream = undefined;
    this.cameraVideo = undefined;
    this.cameraActive = false;

    this.refresh();
  }

  // GALLERY
  async chooseFromGallery(): Promise<void> {

    try {
      this.errorMessage = '';
      this.photoError = '';

      const { results } = await Camera.chooseFromGallery({
        mediaType: MediaTypeSelection.Photo,
        allowMultipleSelection: false,
        limit: 1,
        quality: 70,
        includeMetadata: true
      });

      if (!results || results.length === 0) {
        return;
      }

      const photo = results[0];

      if (!photo.thumbnail) {
        throw new Error('The selected photo has no thumbnail.');
      }

      this.photoDataUrl = this.convertToDataUrl(
        photo.thumbnail,
        photo.metadata?.format
      );

      this.photoPreviewUrl = photo.webPath ?? this.photoDataUrl;
      this.refresh();

    } catch (error) {
      console.error('Gallery error:', error);

      this.photoError =
        (error as Error).message || 'Unable to select the photo.';
      this.refresh();
    }
  }

  // BASE64 CONVERSION
  private convertToDataUrl(
    thumbnail: string,
    format?: string
  ): string {

    if (thumbnail.startsWith('data:')) {
      return thumbnail;
    }

    const mimeType = format
      ? `image/${format.toLowerCase()}`
      : 'image/jpeg';

    return `data:${mimeType};base64,${thumbnail}`;
  }

  // COMPRESS PROFILE PHOTO BEFORE SAVING IT IN FIRESTORE
  private async compressImage(
    imageData: string,
    maxDimension: number = 300,
    maxBytes: number = 700 * 1024
  ): Promise<string> {

    if (!imageData) {
      throw new Error('Please select a valid profile photo.');
    }

    return new Promise((resolve, reject) => {
      const image = new Image();

      image.onload = () => {
        let width = image.naturalWidth;
        let height = image.naturalHeight;

        const scale = Math.min(1, maxDimension / Math.max(width, height));
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext('2d');
        if (!context) {
          reject(new Error('Unable to compress the profile photo.'));
          return;
        }

        context.drawImage(image, 0, 0, width, height);

        // Try progressively lower JPEG quality until safely under the limit.
        const qualities = [0.75, 0.65, 0.55, 0.45, 0.35];
        for (const quality of qualities) {
          const compressed = canvas.toDataURL('image/jpeg', quality);
          const base64 = compressed.split(',')[1] || '';
          const approximateBytes = Math.floor(base64.length * 3 / 4);

          if (approximateBytes <= maxBytes) {
            resolve(compressed);
            return;
          }
        }

        reject(new Error('This photo is still too large. Please choose another photo.'));
      };

      image.onerror = () => reject(new Error('Unable to read the selected profile photo.'));
      image.src = imageData;
    });
  }

  // CLEAR EMAIL ERROR WHEN EMAIL CHANGES
  clearEmailError(): void {
    if (this.emailAlreadyExists || this.errorMessage) {
      this.emailAlreadyExists = false;
      this.errorMessage = '';
    }
  }

  // REGISTER
  async register(): Promise<void> {

    this.errorMessage = '';
    this.photoError = '';
    this.emailAlreadyExists = false;

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    if (!this.photoDataUrl) {
      this.photoError = 'Please take or select a profile photo.';
      this.step = 1;
      this.refresh();
      return;
    }

    this.loading = true;
    this.refresh();

    const form = this.registerForm.getRawValue();

    try {

      // Compress before creating the Auth/Firestore account.
      const optimizedPhoto = await this.compressImage(this.photoDataUrl);
      this.photoDataUrl = optimizedPhoto;
      this.photoPreviewUrl = optimizedPhoto;
      this.refresh();

      await this.authService.register(
        form.firstName!,
        form.lastName!,
        Number(form.age),
        form.email!,
        form.password!,
        optimizedPhoto
      );

      await this.router.navigateByUrl('/home');

    } catch (error: any) {

      console.error('Registration error:', error);

      const errorCode = error?.code ?? error?.cause?.code;

      if (
        errorCode === 'auth/email-already-in-use' ||
        errorCode === 'auth/email-already-exists'
      ) {
        this.emailAlreadyExists = true;
        this.registerForm.controls.email.markAsTouched();

      } else {
        this.errorMessage = this.getErrorMessage(error);
      }

    } finally {
      this.loading = false;
      // Show the error immediately instead of waiting for another click
      this.refresh();
    }
  }

  // FIREBASE ERROR MESSAGES
  private getErrorMessage(error: any): string {

    const errorCode = error?.code ?? error?.cause?.code;

    switch (errorCode) {

      case 'auth/invalid-email':
        return 'Please enter a valid email address.';

      case 'auth/weak-password':
        return 'Your password is too weak. Use at least 6 characters.';

      case 'auth/network-request-failed':
        return 'Network error. Please check your internet connection.';

      case 'auth/too-many-requests':
        return 'Too many attempts. Please try again later.';

      case 'auth/operation-not-allowed':
        return 'Email and password registration is not enabled in Firebase.';

      default:
        return error?.message || 'Registration failed. Please try again.';
    }
  }

  // CLEANUP
  ngOnDestroy(): void {
    this.destroyed = true;
    this.cameraStream?.getTracks().forEach(track => track.stop());
    this.cameraStream = undefined;
    this.cameraVideo = undefined;
  }
}