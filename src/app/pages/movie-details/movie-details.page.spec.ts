import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MovieDetailsPage } from './movie-details.page';
import { beforeEach, describe, expect, it } from 'vitest';

describe('MovieDetailsPage', () => {
  let component: MovieDetailsPage;
  let fixture: ComponentFixture<MovieDetailsPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(MovieDetailsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
