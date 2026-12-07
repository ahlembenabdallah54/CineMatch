
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { NavController } from '@ionic/angular';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { RegisterPage } from './register.page';
import { AuthService } from '../services/auth.service';

describe('RegisterPage', () => {
  let component: RegisterPage;
  let fixture: ComponentFixture<RegisterPage>;

  let authServiceMock: {
    register: ReturnType<typeof vi.fn>;
  };

  let routerMock: {
    navigateByUrl: ReturnType<typeof vi.fn>;
  };

  let navControllerMock: {
    navigateBack: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    authServiceMock = {
      register: vi.fn()
    };

    routerMock = {
      navigateByUrl: vi.fn().mockResolvedValue(true)
    };

    navControllerMock = {
      navigateBack: vi.fn().mockResolvedValue(true)
    };

    await TestBed.configureTestingModule({
      imports: [RegisterPage],
      providers: [
        { provide: AuthService, useValue: authServiceMock },
        { provide: Router, useValue: routerMock },
        { provide: NavController, useValue: navControllerMock }
      ]
    })
      .overrideComponent(RegisterPage, {
        set: { template: '' }
      })
      .compileComponents();

    fixture = TestBed.createComponent(RegisterPage);
    component = fixture.componentInstance;
  });

  // 1. COMPONENT CREATION
  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  // 2. INITIAL STATE
  it('should initialize the registration form and first step', () => {
    expect(component.step).toBe(1);
    expect(component.registerForm.value).toEqual({
      firstName: '',
      lastName: '',
      age: null,
      email: '',
      password: ''
    });
    expect(component.loading).toBe(false);
    expect(component.errorMessage).toBe('');
    expect(component.photoDataUrl).toBeNull();
  });

  // 3. PERSONAL INFORMATION VALIDATION
  it('should reject a first name shorter than two characters', () => {
    component.registerForm.controls.firstName.setValue('A');

    expect(component.registerForm.controls.firstName.invalid).toBe(true);
    expect(component.registerForm.controls.firstName.hasError('minlength'))
      .toBe(true);
  });

  it('should reject a last name shorter than two characters', () => {
    component.registerForm.controls.lastName.setValue('B');

    expect(component.registerForm.controls.lastName.invalid).toBe(true);
    expect(component.registerForm.controls.lastName.hasError('minlength'))
      .toBe(true);
  });

  it('should reject an age below 13', () => {
    component.registerForm.controls.age.setValue(12);

    expect(component.registerForm.controls.age.invalid).toBe(true);
    expect(component.registerForm.controls.age.hasError('min')).toBe(true);
  });

  it('should reject an age above 120', () => {
    component.registerForm.controls.age.setValue(121);

    expect(component.registerForm.controls.age.invalid).toBe(true);
    expect(component.registerForm.controls.age.hasError('max')).toBe(true);
  });

  it('should accept an age between 13 and 120', () => {
    component.registerForm.controls.age.setValue(24);

    expect(component.registerForm.controls.age.valid).toBe(true);
  });

  // 4. REGISTRATION STEP NAVIGATION
  it('should not move to step 2 when personal information is invalid', () => {
    component.nextStep();

    expect(component.step).toBe(1);
    expect(component.registerForm.controls.firstName.touched).toBe(true);
    expect(component.registerForm.controls.lastName.touched).toBe(true);
    expect(component.registerForm.controls.age.touched).toBe(true);
  });

  it('should require a profile photo before moving to step 2', () => {
    component.registerForm.patchValue({
      firstName: 'Ahlem',
      lastName: 'Ben Abdallah',
      age: 24
    });

    component.nextStep();

    expect(component.step).toBe(1);
    expect(component.photoError)
      .toBe('Please take or select a profile photo.');
  });

  it('should move to step 2 when personal information and photo are valid', () => {
    component.registerForm.patchValue({
      firstName: 'Ahlem',
      lastName: 'Ben Abdallah',
      age: 24
    });

    component.photoDataUrl = 'data:image/png;base64,test';

    component.nextStep();

    expect(component.step).toBe(2);
    expect(component.photoError).toBe('');
  });

  it('should return to step 1 when previousStep is called', () => {
    component.step = 2;
    component.errorMessage = 'Previous error';

    component.previousStep();

    expect(component.step).toBe(1);
    expect(component.errorMessage).toBe('');
  });

  // 5. ACCOUNT INFORMATION VALIDATION
  it('should reject an invalid email address', () => {
    component.registerForm.controls.email.setValue('invalid-email');

    expect(component.registerForm.controls.email.invalid).toBe(true);
    expect(component.registerForm.controls.email.hasError('email'))
      .toBe(true);
  });

  it('should reject a password shorter than six characters', () => {
    component.registerForm.controls.password.setValue('12345');

    expect(component.registerForm.controls.password.invalid).toBe(true);
    expect(component.registerForm.controls.password.hasError('minlength'))
      .toBe(true);
  });

  // 6. REGISTRATION VALIDATION
  it('should not register when the form is invalid', async () => {
    await component.register();

    expect(authServiceMock.register).not.toHaveBeenCalled();
    expect(component.registerForm.touched).toBe(true);
    expect(component.loading).toBe(false);
  });

  it('should require a profile photo before registration', async () => {
    component.registerForm.setValue({
      firstName: 'Ahlem',
      lastName: 'Ben Abdallah',
      age: 24,
      email: 'ahlem@example.com',
      password: 'password123'
    });

    await component.register();

    expect(authServiceMock.register).not.toHaveBeenCalled();
    expect(component.photoError)
      .toBe('Please take or select a profile photo.');
    expect(component.step).toBe(1);
  });

  // 7. SUCCESSFUL REGISTRATION
  it('should register the user and navigate to home', async () => {
    authServiceMock.register.mockResolvedValue(undefined);

    component.registerForm.setValue({
      firstName: 'Ahlem',
      lastName: 'Ben Abdallah',
      age: 24,
      email: 'ahlem@example.com',
      password: 'password123'
    });

    component.photoDataUrl = 'data:image/png;base64,test';

    await component.register();

    expect(authServiceMock.register).toHaveBeenCalledWith(
      'Ahlem',
      'Ben Abdallah',
      24,
      'ahlem@example.com',
      'password123',
      'data:image/png;base64,test'
    );

    expect(routerMock.navigateByUrl).toHaveBeenCalledWith('/home');
    expect(component.loading).toBe(false);
    expect(component.errorMessage).toBe('');
  });

  // 8. REGISTRATION ERRORS
  it('should handle an email that is already in use', async () => {
    authServiceMock.register.mockRejectedValue({
      code: 'auth/email-already-in-use'
    });

    component.registerForm.setValue({
      firstName: 'Ahlem',
      lastName: 'Ben Abdallah',
      age: 24,
      email: 'ahlem@example.com',
      password: 'password123'
    });

    component.photoDataUrl = 'data:image/png;base64,test';

    await component.register();

    expect(component.emailAlreadyExists).toBe(true);
    expect(component.registerForm.controls.email.touched).toBe(true);
    expect(component.loading).toBe(false);
  });

  it('should handle the alternate email-already-exists error code', async () => {
    authServiceMock.register.mockRejectedValue({
      code: 'auth/email-already-exists'
    });

    component.registerForm.setValue({
      firstName: 'Ahlem',
      lastName: 'Ben Abdallah',
      age: 24,
      email: 'ahlem@example.com',
      password: 'password123'
    });

    component.photoDataUrl = 'data:image/png;base64,test';

    await component.register();

    expect(component.emailAlreadyExists).toBe(true);
  });

  it('should display a weak password error', async () => {
    authServiceMock.register.mockRejectedValue({
      code: 'auth/weak-password'
    });

    component.registerForm.setValue({
      firstName: 'Ahlem',
      lastName: 'Ben Abdallah',
      age: 24,
      email: 'ahlem@example.com',
      password: 'password123'
    });

    component.photoDataUrl = 'data:image/png;base64,test';

    await component.register();

    expect(component.errorMessage)
      .toBe('Your password is too weak. Use at least 6 characters.');
    expect(component.loading).toBe(false);
  });

  it('should display a network error', async () => {
    authServiceMock.register.mockRejectedValue({
      code: 'auth/network-request-failed'
    });

    component.registerForm.setValue({
      firstName: 'Ahlem',
      lastName: 'Ben Abdallah',
      age: 24,
      email: 'ahlem@example.com',
      password: 'password123'
    });

    component.photoDataUrl = 'data:image/png;base64,test';

    await component.register();

    expect(component.errorMessage)
      .toBe('Network error. Please check your internet connection.');
  });

  it('should display the error message for an unknown registration error', async () => {
    authServiceMock.register.mockRejectedValue(
      new Error('Unexpected registration error')
    );

    component.registerForm.setValue({
      firstName: 'Ahlem',
      lastName: 'Ben Abdallah',
      age: 24,
      email: 'ahlem@example.com',
      password: 'password123'
    });

    component.photoDataUrl = 'data:image/png;base64,test';

    await component.register();

    expect(component.errorMessage)
      .toBe('Unexpected registration error');
  });

  // 9. ERROR RESET
  it('should clear email registration errors when the email changes', () => {
    component.emailAlreadyExists = true;
    component.errorMessage = 'Email already exists';

    component.clearEmailError();

    expect(component.emailAlreadyExists).toBe(false);
    expect(component.errorMessage).toBe('');
  });

  // 10. PAGE INITIALIZATION
  it('should reset registration errors on initialization', () => {
    component.emailAlreadyExists = true;
    component.errorMessage = 'Previous error';
    component.photoError = 'Previous photo error';

    component.ngOnInit();

    expect(component.emailAlreadyExists).toBe(false);
    expect(component.errorMessage).toBe('');
    expect(component.photoError).toBe('');
  });
});
