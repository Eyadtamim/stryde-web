import { Injectable, computed, effect, signal } from '@angular/core';
import { AccountRecord, User } from '../models/models';
import { readStorage, writeStorage } from './storage';

const ACCOUNTS_KEY = 'stryde.accounts.v1';
const SESSION_KEY = 'stryde.session.v1';

const DEMO_ACCOUNT: AccountRecord = {
  firstName: 'Ziad',
  lastName: 'As-Sahi',
  email: 'ziad@example.com',
  password: 'stryde123',
  phone: '+20 100 123 4567',
  dob: '2001-08-14',
  country: 'Egypt',
  memberSince: '2026-03-01T00:00:00.000Z',
};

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

function readSession(): { user: User | null; persistent: boolean } {
  try {
    const saved = localStorage.getItem(SESSION_KEY);
    if (saved) return { user: JSON.parse(saved) as User, persistent: true };
  } catch {}
  try {
    const temporary = sessionStorage.getItem(SESSION_KEY);
    if (temporary) return { user: JSON.parse(temporary) as User, persistent: false };
  } catch {}
  return { user: null, persistent: true };
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly initial = readSession();
  readonly user = signal<User | null>(this.initial.user);
  private readonly persistentSession = signal(this.initial.persistent);
  private readonly accounts = signal<AccountRecord[]>(readStorage<AccountRecord[]>(ACCOUNTS_KEY, [DEMO_ACCOUNT]));
  readonly isLoggedIn = computed(() => this.user() !== null);
  readonly initials = computed(() => {
    const user = this.user();
    if (!user) return '';
    return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
  });

  constructor() {
    effect(() => writeStorage(ACCOUNTS_KEY, this.accounts()));
    effect(() => {
      const user = this.user();
      const persistent = this.persistentSession();
      try {
        localStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(SESSION_KEY);
        if (user) {
          const store = persistent ? localStorage : sessionStorage;
          store.setItem(SESSION_KEY, JSON.stringify(user));
        }
      } catch {}
    });
  }

  register(input: RegisterInput): AuthResult {
    const email = input.email.trim().toLowerCase();
    const existing = this.accounts().find((account) => account.email === email);
    if (existing) {
      return {
        ok: false,
        error:
          existing.provider === 'google'
            ? 'An account with this email already exists — continue with Google instead.'
            : 'An account with this email already exists.',
      };
    }
    const user: User = {
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      email,
      phone: '',
      dob: '',
      country: 'Egypt',
      memberSince: new Date().toISOString(),
    };
    this.accounts.update((list) => [...list, { ...user, password: input.password }]);
    this.persistentSession.set(true);
    this.user.set(user);
    return { ok: true };
  }

  login(email: string, password: string, remember = true): AuthResult {
    const account = this.accounts().find((item) => item.email === email.trim().toLowerCase());
    if (account?.provider === 'google') {
      return { ok: false, error: 'This account uses Google sign-in — continue with Google.' };
    }
    if (!account || account.password !== password) {
      return { ok: false, error: 'Incorrect email or password.' };
    }
    const { password: _password, ...user } = account;
    this.persistentSession.set(remember);
    this.user.set(user);
    return { ok: true };
  }

  signInWithGoogle(profile: GoogleProfile): User {
    const email = profile.email.trim().toLowerCase();
    const existing = this.accounts().find((account) => account.email === email);
    let user: User;
    if (existing) {
      const { password: _password, provider: _provider, ...found } = existing;
      user = {
        ...found,
        firstName: found.firstName || profile.firstName.trim(),
        lastName: found.lastName || profile.lastName.trim(),
      };
      this.accounts.update((list) =>
        list.map((account) => (account.email === email ? { ...account, ...user } : account)),
      );
    } else {
      user = {
        firstName: profile.firstName.trim(),
        lastName: profile.lastName.trim(),
        email,
        phone: '',
        dob: '',
        country: 'Egypt',
        memberSince: new Date().toISOString(),
      };
      this.accounts.update((list) => [...list, { ...user, password: '', provider: 'google' }]);
    }
    this.persistentSession.set(true);
    this.user.set(user);
    return user;
  }

  logout(): void {
    this.user.set(null);
  }

  updateProfile(patch: Partial<Pick<User, 'firstName' | 'lastName' | 'phone' | 'dob' | 'country'>>): void {
    const current = this.user();
    if (!current) return;
    const next: User = { ...current, ...patch };
    this.user.set(next);
    this.accounts.update((list) =>
      list.map((account) => (account.email === current.email ? { ...account, ...next } : account)),
    );
  }

  resetPassword(email: string, newPassword: string): AuthResult {
    const target = email.trim().toLowerCase();
    const exists = this.accounts().some((account) => account.email === target);
    if (!exists) {
      return { ok: false, error: 'We could not find an account with that email.' };
    }
    this.accounts.update((list) =>
      list.map((account) =>
        account.email === target ? { ...account, password: newPassword, provider: undefined } : account,
      ),
    );
    return { ok: true };
  }

  hasAccount(email: string): boolean {
    const target = email.trim().toLowerCase();
    return this.accounts().some((account) => account.email === target);
  }
}
