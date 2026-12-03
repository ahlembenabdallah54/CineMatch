import { TestBed } from '@angular/core/testing';
import { MovieService } from './movie';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpClient } from '@angular/common/http';

describe('MovieService', () => {
  let service: MovieService;

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [
        MovieService,
        {
          provide: HttpClient,
          useValue: {
            get: vi.fn()
          }
        }
      ]
    });
    service = TestBed.inject(MovieService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
