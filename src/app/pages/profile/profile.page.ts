import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectorRef,
  ViewChild,
  ElementRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonButton,
  IonIcon,
  IonAvatar,
  IonSpinner,
  IonInput
} from '@ionic/angular';

import { addIcons } from 'ionicons';
import { cameraOutline, imagesOutline } from 'ionicons/icons';

import { AuthService } from '../../services/auth.service';
import { ThemeService } from '../../services/theme.service';
import { AppUser } from '../../models/user.model';

import {
  Camera,
  CameraResultType,
  CameraSource
} from '@capacitor/camera';

import { Capacitor } from '@capacitor/core';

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
    IonButton,
    IonIcon,
    IonAvatar,
    IonSpinner,
    IonInput
  ],
})
export class ProfilePage implements OnInit, OnDestroy {

  user: AppUser | null = null;
  cameFromAdmin = false;

  loading = true;
  showLogoutConfirmation = false;
  loadingLogout = false;
  errorMessage = '';

  // EDIT MODE
  isEditing = false;
  saving = false;

  editFirstName = '';
  editLastName = '';
  editAge: number | null = null;

  saveError = '';

  // PHOTO
  photoDataUrl: string | null = null;
  photoPreviewUrl: string | null = null;
  photoError = '';

  // CAMERA
  cameraActive = false;   // camera panel visible
  cameraLoading = false;  // camera is starting
  cameraReady = false;    // video has real frames, capture allowed

  private cameraVideo?: HTMLVideoElement;
  private cameraStream?: MediaStream;

  // Incremented on every start/stop so stale async work can detect it
  private cameraSession = 0;
  private destroyed = false;

    constructor(
    private authService: AuthService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private route: ActivatedRoute,
    private themeService: ThemeService
  ) {
    // Register icons used in the template (avoids runtime SVG fetch)
    addIcons({ cameraOutline, imagesOutline });
  }

  // THEME
  get isDark(): boolean {
    return this.themeService.isDarkMode;
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  // NAVIGATE BACK
  goHome(): void {
    this.router.navigate([this.cameFromAdmin ? '/admin' : '/home']);
  }

  // INITIALIZE
  async ngOnInit() {
    const requestedFromAdmin =
      this.route.snapshot.queryParamMap.get('from') === 'admin';

    if (requestedFromAdmin) {
      const profile = await this.authService.getCurrentUserProfile();
      this.cameFromAdmin = profile?.['role'] === 'admin';
    } else {
      this.cameFromAdmin = false;
    }

    await this.loadProfile();
  }

  // SAFE CHANGE DETECTION
  private refreshView() {
    if (!this.destroyed) {
      this.cdr.detectChanges();
    }
  }

  // LOAD PROFILE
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
      console.error('Profile loading error:', error);
      this.errorMessage = 'Unable to load your profile.';

    } finally {
      this.loading = false;
      this.refreshView();
    }
  }

  // INITIALS
  get initials(): string {
    if (!this.user) return '';

    return `${this.user.firstName?.charAt(0) ?? ''}${this.user.lastName?.charAt(0) ?? ''}`
      .toUpperCase();
  }

  // PROFILE COMPLETENESS (computed from the real profile fields)
  get profileChecklist(): { label: string; done: boolean }[] {
    if (!this.user) return [];

    return [
      { label: 'first name', done: !!this.user.firstName?.trim() },
      { label: 'last name', done: !!this.user.lastName?.trim() },
      { label: 'age', done: !!this.user.age },
      { label: 'email', done: !!this.user.email?.trim() },
      { label: 'profile photo', done: !!this.user.photoDataUrl }
    ];
  }

  get profileCompletion(): number {
    const items = this.profileChecklist;

    if (!items.length) return 0;

    const done = items.filter(item => item.done).length;

    return Math.round((done / items.length) * 100);
  }

  get missingProfileItems(): string[] {
    return this.profileChecklist
      .filter(item => !item.done)
      .map(item => item.label);
  }

  // START EDITING
  startEditing() {
    if (!this.user) return;

    this.editFirstName = this.user.firstName;
    this.editLastName = this.user.lastName;
    this.editAge = this.user.age;

    this.photoDataUrl = this.user.photoDataUrl || '';
    this.photoPreviewUrl = this.user.photoDataUrl || '';

    this.saveError = '';
    this.photoError = '';

    this.isEditing = true;
  }

  // CANCEL EDITING
  cancelEditing() {
    this.stopCamera();

    this.isEditing = false;

    this.saveError = '';
    this.photoError = '';
  }

  // TIMEOUT HELPER: a promise that never settles becomes a clear error
  private withTimeout<T>(
    promise: Promise<T>,
    ms: number,
    step: string
  ): Promise<T> {

    return new Promise<T>((resolve, reject) => {

      const timer = setTimeout(() => {
        const error = new Error(`${step} timed out after ${ms / 1000}s.`);
        error.name = 'TimeoutError';
        reject(error);
      }, ms);

      promise.then(
        value => {
          clearTimeout(timer);
          resolve(value);
        },
        error => {
          clearTimeout(timer);
          reject(error);
        }
      );
    });
  }

  // USER-FACING SAVE ERROR
  private describeSaveError(error: unknown): string {

    const err = error as { code?: string; name?: string; message?: string };

    if (err?.name === 'TimeoutError') {
      return 'Saving is taking too long. Please check your connection and try again.';
    }

    if (err?.code === 'permission-denied') {
      return 'You do not have permission to update this profile.';
    }

    if (err?.code === 'unavailable') {
      return 'Cannot reach the server. Please check your connection and try again.';
    }

    if (err?.message === 'No authenticated user.') {
      return 'Your session has expired. Please log in again.';
    }

    return 'Unable to save profile changes. Please try again.';
  }

  // SAVE PROFILE
  async saveProfile() {
    if (!this.user || this.saving) return;

    this.saveError = '';

    const firstName = this.editFirstName.trim();
    const lastName = this.editLastName.trim();
    const age = Number(this.editAge);

    // VALIDATION
    if (firstName.length < 2) {
      this.saveError = 'First name must contain at least 2 characters.';
      return;
    }

    if (lastName.length < 2) {
      this.saveError = 'Last name must contain at least 2 characters.';
      return;
    }

    if (!age || age < 13 || age > 120) {
      this.saveError = 'Please enter a valid age between 13 and 120.';
      return;
    }

    // Release the camera before saving
    this.stopCamera();

    this.saving = true;

    try {

      // COMPRESS PHOTO
      let optimizedPhoto = this.photoDataUrl || '';

      if (optimizedPhoto) {
        optimizedPhoto = await this.withTimeout(
          this.compressImage(optimizedPhoto, 400, 0.5),
          10000,
          'Photo compression'
        );
      }

      // UPDATE FIRESTORE
      await this.withTimeout(
        this.authService.updateCurrentUserProfile(
          firstName,
          lastName,
          age,
          optimizedPhoto
        ),
        15000,
        'Firestore update'
      );

      // UPDATE LOCAL PROFILE
      this.user = {
        ...this.user,
        firstName,
        lastName,
        age,
        photoDataUrl: optimizedPhoto
      };

      this.photoDataUrl = optimizedPhoto;
      this.photoPreviewUrl = optimizedPhoto;

      this.isEditing = false;

    } catch (error) {
      console.error('Profile update error:', error);
      this.saveError = this.describeSaveError(error);

    } finally {
      this.saving = false;
      this.refreshView();
    }
  }

  // COMPRESS PROFILE PHOTO
  private async compressImage(
    imageData: string,
    maxSize: number = 400,
    quality: number = 0.5
  ): Promise<string> {

    if (!imageData) return '';

    return new Promise((resolve, reject) => {

      const image = new Image();

      image.onload = () => {

        const canvas = document.createElement('canvas');

        let width = image.width;
        let height = image.height;

        // PRESERVE ASPECT RATIO
        if (width > height) {

          if (width > maxSize) {
            height = height * (maxSize / width);
            width = maxSize;
          }

        } else {

          if (height > maxSize) {
            width = width * (maxSize / height);
            height = maxSize;
          }
        }

        canvas.width = Math.round(width);
        canvas.height = Math.round(height);

        const context = canvas.getContext('2d');

        if (!context) {
          reject(new Error('Unable to compress image.'));
          return;
        }

        context.drawImage(
          image,
          0,
          0,
          canvas.width,
          canvas.height
        );

        const compressedImage = canvas.toDataURL(
          'image/jpeg',
          quality
        );

        resolve(compressedImage);
      };

      image.onerror = () => {
        reject(new Error('Unable to load image for compression.'));
      };

      image.src = imageData;
    });
  }

  // CAMERA VIDEO ELEMENT (set by Angular when *ngIf renders / destroys it)
  @ViewChild('cameraPreview')
  set cameraPreview(
    element: ElementRef<HTMLVideoElement> | undefined
  ) {
    this.cameraVideo = element?.nativeElement;
  }

  // WAIT FOR ANGULAR TO RENDER THE VIDEO ELEMENT
  private async waitForVideoElement(): Promise<HTMLVideoElement | undefined> {

    for (let i = 0; i < 30 && !this.cameraVideo; i++) {
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    }

    return this.cameraVideo;
  }

  // WAIT UNTIL THE VIDEO HAS REAL FRAMES
  // (events + polling, so a missed event can never leave the camera "starting")
  private waitForVideoReady(
    video: HTMLVideoElement,
    timeoutMs = 8000
  ): Promise<void> {

    return new Promise<void>((resolve, reject) => {

      const events = ['loadedmetadata', 'loadeddata', 'canplay', 'playing', 'resize'];

      const hasFrames = () =>
        video.videoWidth > 0 &&
        video.videoHeight > 0;

      if (hasFrames()) {
        resolve();
        return;
      }

      const cleanup = () => {
        clearTimeout(timer);
        clearInterval(poll);
        events.forEach(name => video.removeEventListener(name, check));
      };

      const check = () => {
        if (hasFrames()) {
          cleanup();
          resolve();
        }
      };

      const poll = setInterval(check, 100);

      const timer = setTimeout(() => {
        cleanup();

        if (hasFrames()) {
          resolve();
        } else {
          reject(new Error('Camera preview timed out. Please try again.'));
        }
      }, timeoutMs);

      events.forEach(name => video.addEventListener(name, check));
    });
  }

  // READABLE CAMERA ERRORS
  private describeCameraError(error: unknown): string {

    const err = error as { name?: string; message?: string };

    switch (err?.name) {
      case 'NotAllowedError':
      case 'SecurityError':
        return 'Camera permission was denied. Please allow camera access and try again.';
      case 'NotFoundError':
      case 'OverconstrainedError':
        return 'No camera was found on this device.';
      case 'NotReadableError':
      case 'AbortError':
        return 'The camera is in use by another application.';
      default:
        return err?.message || 'Unable to open the camera.';
    }
  }

  // RELEASE STREAM + VIDEO (no flag changes)
  private releaseCamera() {

    if (this.cameraStream) {
      this.cameraStream.getTracks().forEach(track => track.stop());
    }

    this.cameraStream = undefined;

    if (this.cameraVideo) {
      this.cameraVideo.pause();
      this.cameraVideo.srcObject = null;
    }
  }

  // START WEB CAMERA (fresh session every time)
  private async startWebCamera() {

    // Any earlier in-flight session becomes stale
    const session = ++this.cameraSession;

    this.releaseCamera();

    this.cameraReady = false;
    this.cameraLoading = true;
    this.cameraActive = true;

    // Render the <video> element now
    this.refreshView();

    let stream: MediaStream | undefined;

    try {

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera is not supported by this browser.');
      }

      const video = await this.waitForVideoElement();

      if (session !== this.cameraSession) return;

      if (!video) {
        throw new Error('Camera preview element not found.');
      }

      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });

      // Cancelled or restarted while waiting for permission/camera
      if (session !== this.cameraSession) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }

      this.cameraStream = stream;

      video.muted = true;
      video.playsInline = true;
      video.setAttribute('playsinline', 'true');
      video.srcObject = stream;

      // Start waiting for frames first; play() must not block the UI
      const ready = this.waitForVideoReady(video);

      video.play().catch(error => {
        console.warn('Camera play() was interrupted:', error);
      });

      await ready;

      if (session !== this.cameraSession) return;

      this.cameraReady = true;
      this.photoError = '';

    } catch (error) {

      if (session !== this.cameraSession) {
        stream?.getTracks().forEach(track => track.stop());
        return;
      }

      console.error('Camera error:', error);

      this.photoError = this.describeCameraError(error);
      this.stopCamera();

    } finally {

      if (session === this.cameraSession) {
        this.cameraLoading = false;
        this.refreshView();
      }
    }
  }

  // TAKE PHOTO / OPEN CAMERA
  async takePhoto() {

    // Prevent multiple clicks while camera is initializing
    if (this.cameraLoading || this.saving) return;

    this.photoError = '';

    // WEB CAMERA
    if (Capacitor.getPlatform() === 'web') {
      await this.startWebCamera();
      return;
    }

    // NATIVE CAMERA
    try {

      const photo = await Camera.getPhoto({
        quality: 70,
        allowEditing: true,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera
      });

      this.photoDataUrl = photo.dataUrl || '';
      this.photoPreviewUrl = photo.dataUrl || '';

    } catch (error) {

      console.error('Native camera error:', error);

      this.photoError =
        (error as Error).message ||
        'Unable to open the camera.';
    }

    this.refreshView();
  }

  // CAPTURE PHOTO FROM WEB CAMERA
  capturePhoto() {

    const video = this.cameraVideo;

    if (
      !this.cameraReady ||
      !video ||
      !video.videoWidth ||
      !video.videoHeight ||
      !this.cameraStream
    ) {
      this.photoError = 'Camera is not ready. Please wait.';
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

    // Capture current frame
    context.drawImage(
      video,
      0,
      0,
      canvas.width,
      canvas.height
    );

    const photo = canvas.toDataURL(
      'image/jpeg',
      0.7
    );

    this.photoDataUrl = photo;
    this.photoPreviewUrl = photo;

    this.photoError = '';

    // Stop camera immediately after capture
    this.stopCamera();
  }

  // STOP CAMERA (also cancels a camera that is still starting)
  stopCamera() {

    // Invalidate any in-flight startWebCamera()
    this.cameraSession++;

    this.releaseCamera();

    this.cameraActive = false;
    this.cameraLoading = false;
    this.cameraReady = false;

    this.refreshView();
  }

  // CHOOSE FROM GALLERY
  async chooseFromGallery() {

    this.photoError = '';

    // Stop camera before opening gallery
    this.stopCamera();

    // WEB GALLERY
    if (Capacitor.getPlatform() === 'web') {

      const input = document.createElement('input');

      input.type = 'file';
      input.accept = 'image/*';

      input.onchange = async () => {

        const file = input.files?.[0];

        if (!file) return;

        const reader = new FileReader();

        reader.onload = () => {

          const image = reader.result as string;

          this.photoDataUrl = image;
          this.photoPreviewUrl = image;

          this.photoError = '';

          this.refreshView();
        };

        reader.onerror = () => {

          this.photoError = 'Unable to read selected image.';

          this.refreshView();
        };

        reader.readAsDataURL(file);
      };

      input.click();

      return;
    }

    // NATIVE GALLERY
    try {

      const photo = await Camera.getPhoto({
        quality: 70,
        allowEditing: true,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Photos
      });

      this.photoDataUrl = photo.dataUrl || '';
      this.photoPreviewUrl = photo.dataUrl || '';

    } catch (error) {

      console.error('Gallery error:', error);

      this.photoError =
        (error as Error).message ||
        'Unable to select the photo.';
    }

    this.refreshView();
  }


    // LOGOUT CONFIRMATION
  confirmLogout() {
    if (!this.loadingLogout) {
      this.showLogoutConfirmation = true;
    }
  }

  closeLogoutConfirmation() {
    if (!this.loadingLogout) {
      this.showLogoutConfirmation = false;
    }
  }

  // LOGOUT
  async logout() {

    // Release the camera in case it is open
    this.stopCamera();

    this.showLogoutConfirmation = false;
    this.loadingLogout = true;

    try {
      await this.authService.logout();

      // Leave the profile page and prevent going "back" into it
      await this.router.navigateByUrl('/login', { replaceUrl: true });

    } catch (error) {
      console.error('Logout error:', error);
      this.errorMessage = 'Unable to log out. Please try again.';
    } finally {
      this.loadingLogout = false;
      this.refreshView();
    }
  }

  // CLEANUP WHEN LEAVING PAGE
  ngOnDestroy() {

    this.destroyed = true;

    // Invalidate in-flight camera startup so a late stream is stopped
    this.cameraSession++;

    this.releaseCamera();

    this.cameraVideo = undefined;
    this.cameraActive = false;
    this.cameraLoading = false;
    this.cameraReady = false;
  }
}