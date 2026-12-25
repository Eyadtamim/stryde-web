import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { User } from '../models/models';
import { apiUrl } from './api.config';
import { clearToken, readToken, writeToken } from './token.store';

export interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface GoogleProfile {
  firstName: string;
  lastName: string;
  email: string;
}

export interface AuthResult {
  ok: boolean;
  error?: string;
}

interface SessionResponse {
  token: string;
  user: User;
}

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    return (error.error?.message as string) || fallback;
  }
  return fallback;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  readonly user = signal<User | null>(null);
  readonly token = signal<string | null>(readToken());
  readonly isLoggedIn = computed(() => this.user() !== null);
  readonly isAdmin = computed(() => this.user()?.role === 'admin');
  readonly initials = computed(() => {
    const user = this.user();
    if (!user) return '';
    return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
  });

  register(input: RegisterInput): Observable<AuthResult> {
    return this.http.post<SessionResponse>(apiUrl('/auth/register'), input).pipe(
      tap((session) => this.applySession(session, true)),
      map(() => ({ ok: true })),
      catchError((error) =>
        of({ ok: false, error: errorMessage(error, 'Something went wrong. Please try again.') }),
      ),
    );
  }

  login(email: string, password: string, remember = true): Observable<AuthResult> {
    return this.http.post<SessionResponse>(apiUrl('/auth/login'), { email, password }).pipe(
      tap((session) => this.applySession(session, remember)),
      map(() => ({ ok: true })),
      catchError((error) => of({ ok: false, error: errorMessage(error, 'Incorrect email or password.') })),
    );
  }

  signInWithGoogle(profile: GoogleProfile): Observable<AuthResult> {
    return this.http.post<SessionResponse>(apiUrl('/auth/google-demo'), profile).pipe(
      tap((session) => this.applySession(session, true)),
      map(() => ({ ok: true })),
      catchError((error) => of({ ok: false, error: errorMessage(error, 'Google sign-in failed.') })),
    );
  }

  signInWithGoogleToken(accessToken: string): Observable<AuthResult> {
    return this.http.post<SessionResponse>(apiUrl('/auth/google'), { accessToken }).pipe(
      tap((session) => this.applySession(session, true)),
      map(() => ({ ok: true })),
      catchError((error) => of({ ok: false, error: errorMessage(error, 'Google sign-in failed.') })),
    );
  }

  refresh(): Observable<User> {
    return this.http.get<{ user: User }>(apiUrl('/auth/me')).pipe(
      tap((response) => this.user.set(response.user)),
      map((response) => response.user),
    );
  }

  updateProfile(
    patch: Partial<Pick<User, 'firstName' | 'lastName' | 'phone' | 'dob' | 'country'>>,
  ): Observable<User | null> {
    return this.http.patch<{ user: User }>(apiUrl('/auth/me'), patch).pipe(
      tap((response) => this.user.set(response.user)),
      map((response) => response.user),
      catchError(() => of(null)),
    );
  }

  forgotPassword(email: string): Observable<{ devCode?: string }> {
    return this.http.post<{ ok: boolean; devCode?: string }>(apiUrl('/auth/forgot-password'), { email });
  }

  resetPassword(email: string, code: string, password: string): Observable<AuthResult> {
    return this.http
      .post<SessionResponse>(apiUrl('/auth/reset-password'), { email, code, password })
      .pipe(
        tap((session) => this.applySession(session, true)),
        map(() => ({ ok: true })),
        catchError((error) =>
          of({ ok: false, error: errorMessage(error, 'We could not reset your password.') }),
        ),
      );
  }

  logout(): void {
    clearToken();
    this.token.set(null);
    this.user.set(null);
  }

  private applySession(session: SessionResponse, persistent: boolean): void {
    writeToken(session.token, persistent);
    this.token.set(session.token);
    this.user.set(session.user);
  }
}
