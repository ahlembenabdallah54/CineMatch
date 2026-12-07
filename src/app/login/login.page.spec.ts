
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { NavController } from '@ionic/angular';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LoginPage } from './login.page';
import { AuthService } from '../services/auth.service';

describe('LoginPage', () => {
  let component: LoginPage;
  let fixture: ComponentFixture<LoginPage>;

  let authServiceMock: {
    login: ReturnType<typeof vi.fn>;
    getCurrentUserProfile: ReturnType<typeof vi.fn>;
  };

  let routerMock: {
    navigateByUrl: ReturnType<typeof vi.fn>;
  };

  let navControllerMock: {
    navigateForward: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    authServiceMock = {
      login: vi.fn(),
      getCurrentUserProfile: vi.fn()
    };

    routerMock = {
      navigateByUrl: vi.fn().mockResolvedValue(true)
    };

    navControllerMock = {
      navigateForward: vi.fn().mockResolvedValue(true)
    };

    await TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        { provide: AuthService, useValue: authServiceMock },
        { provide: Router, useValue: routerMock },
        { provide: NavController, useValue: navControllerMock }
      ]
    })
      .overrideComponent(LoginPage, {
        set: { template: '' }
      })
      .compileComponents();

    fixture = TestBed.createComponent(LoginPage);
    component = fixture.componentInstance;
  });

  // 1. COMPONENT CREATION
  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  // 2. INITIAL STATE
  it('should initialize with an empty login form', () => {
    expect(component.loginForm.value).toEqual({
      email: '',
      password: ''
    });
    expect(component.loading).toBe(false);
    expect(component.submitted).toBe(false);
    expect(component.errorMessage).toBe('');
  });

  // 3. FORM VALIDATION
  it('should reject an empty email', () => {
    component.loginForm.controls.password.setValue('password123');

    expect(component.email.invalid).toBe(true);
    expect(component.email.hasError('required')).toBe(true);
  });

  it('should reject an invalid email address', () => {
    component.email.setValue('invalid-email');

    expect(component.email.invalid).toBe(true);
    expect(component.email.hasError('email')).toBe(true);
  });

  it('should accept a valid email address', () => {
    component.email.setValue('user@example.com');

    expect(component.email.valid).toBe(true);
  });

  it('should reject an empty password', () => {
    component.email.setValue('user@example.com');

    expect(component.password.invalid).toBe(true);
    expect(component.password.hasError('required')).toBe(true);
  });

  it('should not call AuthService when the form is invalid', async () => {
    await component.login();

    expect(component.submitted).toBe(true);
    expect(component.loginForm.touched).toBe(true);
    expect(authServiceMock.login).not.toHaveBeenCalled();
    expect(component.loading).toBe(false);
  });

  // 4. SUCCESSFUL LOGIN
  it('should log in a regular user and navigate to home', async () => {
    authServiceMock.login.mockResolvedValue({ uid: 'user123' });
    authServiceMock.getCurrentUserProfile.mockResolvedValue({
      role: 'user'
    });

    component.loginForm.setValue({
      email: 'user@example.com',
      password: 'password123'
    });

    await component.login();

    expect(authServiceMock.login)
      .toHaveBeenCalledWith('user@example.com', 'password123');

    expect(authServiceMock.getCurrentUserProfile).toHaveBeenCalled();

    expect(routerMock.navigateByUrl)
      .toHaveBeenCalledWith('/home', { replaceUrl: true });

    expect(component.loading).toBe(false);
    expect(component.errorMessage).toBe('');
  });

  it('should log in an admin and navigate to the admin page', async () => {
    authServiceMock.login.mockResolvedValue({ uid: 'admin123' });
    authServiceMock.getCurrentUserProfile.mockResolvedValue({
      role: 'admin'
    });

    component.loginForm.setValue({
      email: 'admin@example.com',
      password: 'password123'
    });

    await component.login();

    expect(routerMock.navigateByUrl)
      .toHaveBeenCalledWith('/admin', { replaceUrl: true });
  });

  // 5. LOGIN ERRORS
  it('should display the invalid credentials error', async () => {
    authServiceMock.login.mockRejectedValue({
      code: 'auth/invalid-credential'
    });

    component.loginForm.setValue({
      email: 'user@example.com',
      password: 'wrong-password'
    });

    await component.login();

    expect(component.errorMessage)
      .toBe('Incorrect email or password. Please check your details.');
    expect(component.loading).toBe(false);
  });

  it('should display an error when the user does not exist', async () => {
    authServiceMock.login.mockRejectedValue({
      code: 'auth/user-not-found'
    });

    component.loginForm.setValue({
      email: 'unknown@example.com',
      password: 'password123'
    });

    await component.login();

    expect(component.errorMessage)
      .toBe('No account found with this email. Please register first.');
  });

  it('should display a network error message', async () => {
    authServiceMock.login.mockRejectedValue({
      code: 'auth/network-request-failed'
    });

    component.loginForm.setValue({
      email: 'user@example.com',
      password: 'password123'
    });

    await component.login();

    expect(component.errorMessage)
      .toBe('Network error. Please check your internet connection.');
    expect(component.loading).toBe(false);
  });

  it('should display a generic message for an unknown login error', async () => {
    authServiceMock.login.mockRejectedValue(
      new Error('Unexpected error')
    );

    component.loginForm.setValue({
      email: 'user@example.com',
      password: 'password123'
    });

    await component.login();

    expect(component.errorMessage)
      .toBe('Login failed. Please check your details and try again.');
  });

  // 6. ERROR RESET
  it('should clear the previous error when login is attempted again', async () => {
    component.errorMessage = 'Previous error';

    await component.login();

    expect(component.errorMessage).toBe('');
  });

  // 7. PAGE RESET
  it('should reset the login state when the page is about to enter', () => {
    component.submitted = true;
    component.errorMessage = 'Previous error';
    component.showPassword = true;

    component.ionViewWillEnter();

    expect(component.submitted).toBe(false);
    expect(component.errorMessage).toBe('');
    expect(component.showPassword).toBe(false);
  });
});
