import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  output,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { AuthService, GoogleProfile } from '../core/auth.service';
import { isValidEmail } from '../core/format';
import { GOOGLE_CLIENT_ID } from '../core/google-config';
import { readStorage, writeStorage } from '../core/storage';
import { ToastService } from '../core/toast.service';
import { User } from '../models/models';
import { Icon } from './icon';

const GOOGLE_ACCOUNTS_KEY = 'stryde.google.v1';

const SAMPLE_GOOGLE_ACCOUNT: GoogleProfile = {
  firstName: 'Ziad',
  lastName: 'As-Sahi',
  email: 'ziad@example.com',
};

const AVATAR_COLORS = ['#1a73e8', '#d93025', '#188038', '#a142f4', '#e37400', '#0b8043'];

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
}

interface GoogleTokenClient {
  requestAccessToken: () => void;
}

interface GoogleOAuth2 {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    callback: (response: GoogleTokenResponse) => void;
  }) => GoogleTokenClient;
}

interface GoogleIdentity {
  accounts?: { oauth2?: GoogleOAuth2 };
}

interface GoogleWindow extends Window {
  google?: GoogleIdentity;
}

let googleLoader: Promise<void> | null = null;

function loadGoogleIdentity(): Promise<void> {
  if (googleLoader) return googleLoader;
  googleLoader = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.addEventListener(
      'load',
      () => {
        resolve();
      },
      { once: true },
    );
    script.addEventListener(
      'error',
      () => {
        googleLoader = null;
        script.remove();
        reject(new Error('Google Identity Services failed to load'));
      },
      { once: true },
    );
    document.head.appendChild(script);
  });
  return googleLoader;
}

@Component({
  selector: 'app-google-signin',
  imports: [Icon],
  template: `
    <button #trigger class="social-btn" type="button" (click)="start()">
      <svg class="gsvg" viewBox="0 0 48 48" aria-hidden="true">
        <path
          fill="#EA4335"
          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
        />
        <path
          fill="#4285F4"
          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
        />
        <path
          fill="#FBBC05"
          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
        />
        <path
          fill="#34A853"
          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
        />
      </svg>
      Continue with Google
    </button>

    <dialog
      #dialog
      class="g-dialog"
      aria-labelledby="g-title"
      (cancel)="onCancel($event)"
      (click)="onDialogClick($event)"
    >
      @if (open()) {
        <div class="g-card">
          <button class="g-close" type="button" (click)="close()" aria-label="Close Google sign-in">
            <app-icon name="x" />
          </button>

          <div class="g-head">
            <svg class="g-logo" viewBox="0 0 48 48" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
              />
            </svg>
            @if (custom()) {
              <h2 id="g-title">Sign in</h2>
            } @else {
              <h2 id="g-title">Choose an account</h2>
            }
            <p>to continue to <b>STRYDE</b></p>
          </div>

          @if (custom()) {
            <div class="g-form" role="form" aria-labelledby="g-title">
              <label class="g-field">
                <span>Full name</span>
                <input
                  #nameInput
                  class="g-input"
                  [class.invalid]="showError('name')"
                  type="text"
                  name="googleName"
                  autocomplete="name"
                  placeholder="Your name"
                  [value]="name()"
                  (input)="onName($event)"
                  (keydown.enter)="submitCustom($event)"
                  [attr.aria-invalid]="showError('name')"
                />
              </label>
              @if (showError('name')) {
                <span class="g-err">{{ errors().name }}</span>
              }

              <label class="g-field">
                <span>Email</span>
                <input
                  class="g-input"
                  [class.invalid]="showError('email')"
                  type="email"
                  name="googleEmail"
                  autocomplete="email"
                  placeholder="you@gmail.com"
                  [value]="email()"
                  (input)="onEmail($event)"
                  (keydown.enter)="submitCustom($event)"
                  [attr.aria-invalid]="showError('email')"
                />
              </label>
              @if (showError('email')) {
                <span class="g-err">{{ errors().email }}</span>
              }

              <div class="g-actions">
                <button class="g-link" type="button" (click)="backToAccounts()">Back</button>
                <button class="g-submit" type="button" [disabled]="busy()" (click)="submitCustom($event)">
                  {{ busy() ? 'Signing in…' : 'Continue' }}
                </button>
              </div>
            </div>
          } @else {
            <div class="g-accounts">
              @for (account of accounts(); track account.email) {
                <button
                  #accountBtn
                  class="g-account"
                  type="button"
                  [disabled]="busy()"
                  (click)="pick(account)"
                >
                  <span class="g-avatar" [style.background]="avatarColor(account.email)" aria-hidden="true">
                    {{ initial(account) }}
                  </span>
                  <span class="g-who">
                    <b>{{ fullName(account) }}</b>
                    <small>{{ account.email }}</small>
                  </span>
                  @if (busyEmail() === account.email) {
                    <span class="g-busy">Signing in…</span>
                  }
                </button>
              }
              <button #accountBtn class="g-account" type="button" [disabled]="busy()" (click)="openCustom()">
                <span class="g-avatar add" aria-hidden="true"><app-icon name="user" /></span>
                <span class="g-who"><b>Use another account</b></span>
              </button>
            </div>
          }

          <p class="g-note">Demo sign-in — no real Google account is contacted and no password is needed.</p>
        </div>
      }
    </dialog>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .gsvg {
        width: 18px;
        height: 18px;
        flex: none;
      }

      .g-dialog {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100%;
        max-width: 100%;
        max-height: 100%;
        margin: 0;
        padding: 18px;
        border: 0;
        background: transparent;
        color: inherit;
        overflow: auto;
        outline: none;
      }

      .g-dialog[open] {
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .g-dialog::backdrop {
        background: rgba(32, 33, 36, 0.62);
        animation: gFade 0.18s ease both;
      }

      .g-card {
        position: relative;
        width: min(420px, 100%);
        max-height: 92vh;
        overflow: auto;
        padding: 30px 28px 20px;
        border-radius: 24px;
        background: #fff;
        color: #202124;
        font-family: var(--body);
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.32);
        animation: gPop 0.22s var(--ease) both;
      }

      .g-close {
        position: absolute;
        top: 14px;
        right: 14px;
        width: 34px;
        height: 34px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        color: #5f6368;
        transition: background-color 0.15s;
      }

      .g-close:hover {
        background: #f1f3f4;
      }

      .g-close .ic {
        width: 18px;
        height: 18px;
      }

      .g-head {
        margin-bottom: 16px;
      }

      .g-logo {
        display: block;
        width: 30px;
        height: 30px;
        margin-bottom: 14px;
      }

      .g-head h2 {
        padding-right: 30px;
        font-size: 22px;
        font-weight: 600;
        line-height: 1.25;
        color: #202124;
      }

      .g-head p {
        margin-top: 4px;
        font-size: 13px;
        color: #5f6368;
      }

      .g-head p b {
        font-weight: 600;
        color: #202124;
      }

      .g-accounts {
        display: flex;
        flex-direction: column;
        margin: 0 -10px;
      }

      .g-account {
        display: flex;
        align-items: center;
        gap: 14px;
        width: 100%;
        padding: 10px;
        border-radius: 14px;
        text-align: left;
        transition: background-color 0.15s;
      }

      .g-account:hover:not(:disabled),
      .g-account:focus-visible {
        background: #f1f3f4;
        outline: none;
      }

      .g-account:disabled {
        cursor: default;
      }

      .g-avatar {
        display: flex;
        align-items: center;
        justify-content: center;
        flex: none;
        width: 38px;
        height: 38px;
        border-radius: 50%;
        color: #fff;
        font-size: 15px;
        font-weight: 700;
      }

      .g-avatar.add {
        background: #f1f3f4;
        color: #5f6368;
      }

      .g-avatar .ic {
        width: 18px;
        height: 18px;
      }

      .g-who {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
      }

      .g-who b {
        font-size: 14px;
        font-weight: 600;
        color: #202124;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .g-who small {
        font-size: 12.5px;
        color: #5f6368;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .g-busy {
        flex: none;
        font-size: 11.5px;
        font-weight: 600;
        color: #1a73e8;
      }

      .g-form {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .g-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .g-field span {
        font-size: 12px;
        font-weight: 600;
        color: #5f6368;
      }

      .g-input {
        width: 100%;
        height: 46px;
        padding: 0 14px;
        border: 1px solid #dadce0;
        border-radius: 10px;
        background: #fff;
        color: #202124;
        font-family: inherit;
        font-size: 14px;
        outline: none;
        transition:
          border-color 0.15s,
          box-shadow 0.15s;
      }

      .g-input:focus {
        border-color: #1a73e8;
        box-shadow: 0 0 0 2px rgba(26, 115, 232, 0.18);
      }

      .g-input.invalid {
        border-color: #d93025;
      }

      .g-err {
        margin-top: -8px;
        font-size: 11.5px;
        color: #d93025;
      }

      .g-actions {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: 6px;
      }

      .g-link {
        padding: 8px 10px;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 600;
        color: #1a73e8;
      }

      .g-link:hover {
        background: #f1f6fe;
      }

      .g-submit {
        height: 40px;
        padding: 0 22px;
        border-radius: 999px;
        background: #1a73e8;
        color: #fff;
        font-size: 13px;
        font-weight: 600;
        transition: background-color 0.15s;
      }

      .g-submit:hover:not(:disabled) {
        background: #1765cc;
      }

      .g-submit:disabled {
        opacity: 0.7;
      }

      .g-note {
        margin-top: 16px;
        padding-top: 12px;
        border-top: 1px solid #eceff1;
        font-size: 11px;
        line-height: 1.45;
        color: #80868b;
      }

      @keyframes gFade {
        from {
          opacity: 0;
        }
        to {
          opacity: 1;
        }
      }

      @keyframes gPop {
        from {
          opacity: 0;
          transform: translateY(10px) scale(0.98);
        }
        to {
          opacity: 1;
          transform: none;
        }
      }

      @media (max-width: 480px) {
        .g-card {
          padding: 26px 20px 18px;
          border-radius: 20px;
        }
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GoogleSignIn {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly signedIn = output<User>();

  protected readonly open = signal(false);
  protected readonly custom = signal(false);
  protected readonly busy = signal(false);
  protected readonly busyEmail = signal('');
  protected readonly attempted = signal(false);
  protected readonly name = signal('');
  protected readonly email = signal('');

  private readonly saved = signal<GoogleProfile[]>(readStorage<GoogleProfile[]>(GOOGLE_ACCOUNTS_KEY, []));
  private readonly dialogRef = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private readonly triggerRef = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly nameRef = viewChild<ElementRef<HTMLInputElement>>('nameInput');
  private readonly accountRefs = viewChildren<ElementRef<HTMLButtonElement>>('accountBtn');

  protected readonly accounts = computed<GoogleProfile[]>(() => {
    const rest = this.saved().filter((item) => item.email !== SAMPLE_GOOGLE_ACCOUNT.email);
    return [SAMPLE_GOOGLE_ACCOUNT, ...rest];
  });

  protected readonly errors = computed<{ name?: string; email?: string }>(() => {
    const list: { name?: string; email?: string } = {};
    if (!this.name().trim()) list.name = 'Enter your name.';
    const value = this.email().trim();
    if (!value) list.email = 'Enter your email address.';
    else if (!isValidEmail(value)) list.email = 'Enter a valid email address.';
    return list;
  });

  constructor() {
    if (GOOGLE_CLIENT_ID) void loadGoogleIdentity().catch(() => undefined);
    effect(() => {
      const dialog = this.dialogRef()?.nativeElement;
      if (!dialog) return;
      if (this.open()) {
        if (!dialog.open) dialog.showModal();
        const target = this.accountRefs()[0]?.nativeElement ?? this.nameRef()?.nativeElement;
        if (target && document.activeElement !== target) target.focus();
      } else if (dialog.open) {
        dialog.close();
        this.triggerRef()?.nativeElement.focus();
      }
    });
  }

  protected start(): void {
    if (this.busy()) return;
    if (GOOGLE_CLIENT_ID) {
      this.startRealGoogle();
      return;
    }
    this.resetChooser();
    this.open.set(true);
  }

  protected close(): void {
    if (this.busy()) return;
    this.open.set(false);
    this.resetChooser();
  }

  protected onCancel(event: Event): void {
    event.preventDefault();
    this.close();
  }

  protected onDialogClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.close();
  }

  protected openCustom(): void {
    if (this.busy()) return;
    this.attempted.set(false);
    this.custom.set(true);
  }

  protected backToAccounts(): void {
    if (this.busy()) return;
    this.attempted.set(false);
    this.custom.set(false);
  }

  protected onName(event: Event): void {
    this.name.set((event.target as HTMLInputElement).value);
  }

  protected onEmail(event: Event): void {
    this.email.set((event.target as HTMLInputElement).value);
  }

  protected showError(field: 'name' | 'email'): boolean {
    return this.attempted() && !!this.errors()[field];
  }

  protected fullName(profile: GoogleProfile): string {
    return `${profile.firstName} ${profile.lastName}`.trim();
  }

  protected initial(profile: GoogleProfile): string {
    return (profile.firstName.charAt(0) || 'G').toUpperCase();
  }

  protected avatarColor(email: string): string {
    let sum = 0;
    for (let index = 0; index < email.length; index++) sum = (sum + email.charCodeAt(index)) % 997;
    return AVATAR_COLORS[sum % AVATAR_COLORS.length];
  }

  protected pick(profile: GoogleProfile): void {
    this.rememberAccount(profile);
    this.finish(profile);
  }

  protected submitCustom(event: Event): void {
    event.preventDefault();
    if (this.busy() || !this.custom()) return;
    this.attempted.set(true);
    if (Object.keys(this.errors()).length) return;
    const parts = this.name().trim().replace(/\s+/g, ' ').split(' ');
    const profile: GoogleProfile = {
      firstName: parts[0] ?? '',
      lastName: parts.slice(1).join(' '),
      email: this.email().trim().toLowerCase(),
    };
    this.rememberAccount(profile);
    this.finish(profile);
  }

  private rememberAccount(profile: GoogleProfile): void {
    if (profile.email === SAMPLE_GOOGLE_ACCOUNT.email) return;
    const next = [profile, ...this.saved().filter((item) => item.email !== profile.email)].slice(0, 5);
    this.saved.set(next);
    writeStorage(GOOGLE_ACCOUNTS_KEY, next);
  }

  private resetChooser(): void {
    this.custom.set(false);
    this.attempted.set(false);
    this.name.set('');
    this.email.set('');
    this.busy.set(false);
    this.busyEmail.set('');
  }

  private finish(profile: GoogleProfile): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.busyEmail.set(profile.email);
    setTimeout(() => {
      const user = this.auth.signInWithGoogle(profile);
      this.resetChooser();
      this.open.set(false);
      this.signedIn.emit(user);
    }, 700);
  }

  private startRealGoogle(): void {
    void loadGoogleIdentity()
      .then(() => {
        const oauth2 = (window as GoogleWindow).google?.accounts?.oauth2;
        if (!oauth2) throw new Error('Google Identity Services unavailable');
        const client = oauth2.initTokenClient({
          client_id: GOOGLE_CLIENT_ID,
          scope: 'openid email profile',
          callback: (response) => {
            if (!response.access_token) {
              this.toast.err('Google sign-in was cancelled');
              return;
            }
            void this.completeRealGoogle(response.access_token);
          },
        });
        client.requestAccessToken();
      })
      .catch(() => {
        this.toast.err('Google sign-in could not start — please try again.');
      });
  }

  private async completeRealGoogle(accessToken: string): Promise<void> {
    try {
      const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error('userinfo');
      const info = (await res.json()) as {
        email?: string;
        given_name?: string;
        family_name?: string;
        name?: string;
      };
      if (!info.email) throw new Error('email');
      const full = (info.name ?? '').trim().split(' ');
      const user = this.auth.signInWithGoogle({
        firstName: info.given_name ?? full[0] ?? info.email.split('@')[0],
        lastName: info.family_name ?? full.slice(1).join(' '),
        email: info.email,
      });
      this.signedIn.emit(user);
    } catch {
      this.toast.err('Google sign-in failed — please try again.');
    }
  }
}
