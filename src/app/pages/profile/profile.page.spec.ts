
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ProfilePage } from './profile.page';
import { AuthService } from '../../services/auth.service';
import { ThemeService } from '../../services/theme.service';
import { AppUser } from '../../models/user.model';

describe('ProfilePage', () => {
  let component: ProfilePage;
  let fixture: ComponentFixture<ProfilePage>;

  // Mock services
  let authServiceMock: {
    getCurrentUserProfile: ReturnType<typeof vi.fn>;
    updateCurrentUserProfile: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };

  let themeServiceMock: {
    isDarkMode: boolean;
    toggleTheme: ReturnType<typeof vi.fn>;
  };

  let routerMock: {
    navigate: ReturnType<typeof vi.fn>;
    navigateByUrl: ReturnType<typeof vi.fn>;
  };

  // Mock user
  const mockUser: AppUser = {
    uid: 'user123',
    firstName: 'Ahlem',
    lastName: 'Ben Abdallah',
    age: 24,
    email: 'ahlem@example.com',
    photoDataUrl: 'data:image/png;base64,test',
    role: 'user',
    isActive: true
  };

  beforeEach(async () => {
    authServiceMock = {
      getCurrentUserProfile: vi.fn(),
      updateCurrentUserProfile: vi.fn(),
      logout: vi.fn()
    };

    themeServiceMock = {
      isDarkMode: false,
      toggleTheme: vi.fn()
    };

    routerMock = {
      navigate: vi.fn().mockResolvedValue(true),
      navigateByUrl: vi.fn().mockResolvedValue(true)
    };

    // Default successful profile response
    authServiceMock.getCurrentUserProfile.mockResolvedValue(mockUser);

    await TestBed.configureTestingModule({
      imports: [ProfilePage],
      providers: [
        {
          provide: AuthService,
          useValue: authServiceMock
        },
        {
          provide: ThemeService,
          useValue: themeServiceMock
        },
        {
          provide: Router,
          useValue: routerMock
        },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: {
                get: vi.fn().mockReturnValue(null)
              }
            }
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProfilePage);
    component = fixture.componentInstance;
  });

  // 1. COMPONENT CREATION
  it('should create the component', async () => {
    fixture.detectChanges();
    await fixture.whenStable();

    expect(component).toBeTruthy();
  });

  // 2. PROFILE LOADING
  it('should load the current user profile', async () => {
    fixture.detectChanges();
    await fixture.whenStable();

    expect(authServiceMock.getCurrentUserProfile)
      .toHaveBeenCalled();

    expect(component.user).toEqual(mockUser);
    expect(component.loading).toBe(false);
    expect(component.errorMessage).toBe('');
  });

  // 3. PROFILE NOT FOUND
  it('should display an error when the profile does not exist', async () => {
    authServiceMock.getCurrentUserProfile.mockResolvedValue(null);

    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.user).toBeNull();
    expect(component.errorMessage)
      .toBe('User profile not found.');
    expect(component.loading).toBe(false);
  });

  // 4. PROFILE LOADING ERROR
  it('should handle profile loading errors', async () => {
    authServiceMock.getCurrentUserProfile.mockRejectedValue(
      new Error('Firebase error')
    );

    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.errorMessage)
      .toBe('Unable to load your profile.');

    expect(component.loading).toBe(false);
  });

  // 5. USER INITIALS
  it('should calculate the user initials correctly', () => {
    component.user = mockUser;

    expect(component.initials).toBe('AB');
  });

  it('should return empty initials when no user exists', () => {
    component.user = null;

    expect(component.initials).toBe('');
  });

  // 6. PROFILE COMPLETION
  it('should calculate 100% profile completion', () => {
    component.user = mockUser;

    expect(component.profileCompletion).toBe(100);
  });

  it('should return 0% completion when no user exists', () => {
    component.user = null;

    expect(component.profileCompletion).toBe(0);
  });

  it('should identify missing profile information', () => {
    component.user = {
      ...mockUser,
      firstName: '',
      photoDataUrl: ''
    };

    expect(component.missingProfileItems)
      .toContain('first name');

    expect(component.missingProfileItems)
      .toContain('profile photo');
  });

  // 7. THEME
  it('should return the current theme state', () => {
    themeServiceMock.isDarkMode = true;

    expect(component.isDark).toBe(true);
  });

  it('should toggle the theme', () => {
    component.toggleTheme();

    expect(themeServiceMock.toggleTheme).toHaveBeenCalled();
  });

  // 8. NAVIGATION
  it('should navigate to the home page', () => {
    component.cameFromAdmin = false;

    component.goHome();

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/home']);
  });

  it('should navigate to the admin page when coming from admin', () => {
    component.cameFromAdmin = true;

    component.goHome();

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/admin']);
  });

  // 9. EDIT PROFILE
  it('should initialize edit fields when editing starts', () => {
    component.user = mockUser;

    component.startEditing();

    expect(component.isEditing).toBe(true);
    expect(component.editFirstName).toBe('Ahlem');
    expect(component.editLastName).toBe('Ben Abdallah');
    expect(component.editAge).toBe(24);
  });

  it('should not start editing when no user exists', () => {
    component.user = null;

    component.startEditing();

    expect(component.isEditing).toBe(false);
  });

  it('should cancel editing', () => {
    component.isEditing = true;

    component.cancelEditing();

    expect(component.isEditing).toBe(false);
    expect(component.cameraActive).toBe(false);
  });

  // 10. PROFILE VALIDATION
  it('should reject an invalid first name', async () => {
    component.user = mockUser;
    component.editFirstName = 'A';
    component.editLastName = 'Ben Abdallah';
    component.editAge = 24;

    await component.saveProfile();

    expect(component.saveError)
      .toBe('First name must contain at least 2 characters.');

    expect(authServiceMock.updateCurrentUserProfile)
      .not.toHaveBeenCalled();
  });

  it('should reject an invalid age', async () => {
    component.user = mockUser;
    component.editFirstName = 'Ahlem';
    component.editLastName = 'Ben Abdallah';
    component.editAge = 12;

    await component.saveProfile();

    expect(component.saveError)
      .toBe('Please enter a valid age between 13 and 120.');

    expect(authServiceMock.updateCurrentUserProfile)
      .not.toHaveBeenCalled();
  });

  // 11. LOGOUT
  it('should show the logout confirmation', () => {
    component.confirmLogout();

    expect(component.showLogoutConfirmation).toBe(true);
  });

  it('should close the logout confirmation', () => {
    component.showLogoutConfirmation = true;

    component.closeLogoutConfirmation();

    expect(component.showLogoutConfirmation).toBe(false);
  });
});
