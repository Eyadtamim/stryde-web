import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChildren,
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { AuthShell } from '../../shared/auth-shell';
import { Icon } from '../../shared/icon';

const DEMO_CODE = '482916';
const RESEND_SECONDS = 42;

@Component({
  selector: 'app-verify-email',
  imports: [RouterLink, Icon, AuthShell],
  templateUrl: './verify-email.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VerifyEmailPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  private readonly boxes = viewChildren<ElementRef<HTMLInputElement>>('otpBox');

  protected readonly email = signal('');
  protected readonly digits = signal<string[]>(['', '', '', '', '', '']);
  protected readonly error = signal('');
  protected readonly shaking = signal(false);
  protected readonly cooldown = signal(RESEND_SECONDS);
  protected readonly slots = [0, 1, 2, 3, 4, 5];

  protected readonly code = computed(() => this.digits().join(''));
  protected readonly complete = computed(() => this.code().length === 6);
  protected readonly demoCode = DEMO_CODE;
  protected readonly resendLabel = computed(() => {
    const s = this.cooldown();
    return s > 0 ? `Resend code (00:${String(s).padStart(2, '0')})` : 'Resend code';
  });

  constructor() {
    inject(Title).setTitle('Verify your email — STRYDE');

    const destroyRef = inject(DestroyRef);
    const timer = setInterval(() => {
      if (this.cooldown() > 0) this.cooldown.update((value) => value - 1);
    }, 1000);
    destroyRef.onDestroy(() => clearInterval(timer));

    afterNextRender(() => this.focusBox(0));
  }

  ngOnInit(): void {
    const email = this.route.snapshot.queryParamMap.get('email');
    if (email) this.email.set(email);
  }

  protected onInput(index: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const digit = input.value.replace(/\D/g, '').slice(-1);
    this.setDigit(index, digit);
    input.value = digit;
    this.error.set('');
    if (digit && index < 5) this.focusBox(index + 1);
  }

  protected onKeydown(index: number, event: KeyboardEvent): void {
    if (event.key === 'Backspace') {
      event.preventDefault();
      if (this.digits()[index]) {
        this.setDigit(index, '');
      } else if (index > 0) {
        this.setDigit(index - 1, '');
        this.focusBox(index - 1);
      }
      this.error.set('');
      return;
    }
    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      this.focusBox(index - 1);
    }
    if (event.key === 'ArrowRight' && index < 5) {
      event.preventDefault();
      this.focusBox(index + 1);
    }
  }

  protected onPaste(index: number, event: ClipboardEvent): void {
    const text = event.clipboardData?.getData('text') ?? '';
    const nums = text.replace(/\D/g, '');
    if (!nums) return;
    event.preventDefault();
    const start = nums.length >= 6 ? 0 : index;
    const slice = nums.slice(0, 6 - start);
    this.digits.update((list) => {
      const next = [...list];
      for (let i = 0; i < slice.length; i++) next[start + i] = slice[i];
      return next;
    });
    this.error.set('');
    this.focusBox(Math.min(5, start + slice.length - 1));
  }

  protected resend(): void {
    if (this.cooldown() > 0) return;
    this.cooldown.set(RESEND_SECONDS);
    this.digits.set(['', '', '', '', '', '']);
    this.error.set('');
    this.toast.ok(`New code sent to ${this.email() || 'your inbox'} — demo code: ${DEMO_CODE}`);
    this.focusBox(0);
  }

  protected verify(event?: Event): void {
    event?.preventDefault();
    const code = this.code();
    if (code.length < 6) {
      this.error.set('Enter all 6 digits of the code.');
      this.shake();
      return;
    }
    if (code !== DEMO_CODE) {
      this.error.set(`That code doesn't match. Check your inbox and try again — demo code is ${DEMO_CODE}.`);
      this.shake();
      this.toast.err('Incorrect verification code');
      return;
    }
    const user = this.auth.user();
    this.error.set('');
    this.toast.ok(`Email verified — welcome to STRYDE${user ? ', ' + user.firstName : ''}!`);
    void this.router.navigate(['/']);
  }

  protected selectBox(event: Event): void {
    (event.target as HTMLInputElement).select();
  }

  private setDigit(index: number, value: string): void {
    this.digits.update((list) => {
      const next = [...list];
      next[index] = value;
      return next;
    });
  }

  private focusBox(index: number): void {
    const target = this.boxes()[index];
    if (!target) return;
    target.nativeElement.focus();
    target.nativeElement.select();
  }

  private shake(): void {
    this.shaking.set(false);
    setTimeout(() => this.shaking.set(true), 0);
    setTimeout(() => this.shaking.set(false), 420);
  }
}
