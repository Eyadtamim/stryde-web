import { HttpErrorResponse } from '@angular/common/http';

/**
 * One short sentence in the store's own voice for any failed request.
 * Text from the API is never shown to the visitor: only our own wording,
 * chosen by the kind of failure.
 */
export function friendlyError(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) return fallback;
  if (error.status === 0) return 'We could not reach the store just now. Check your connection and try again.';
  if (error.status === 403) return 'That is not available on this account.';
  if (error.status === 404) return 'We could not find that.';
  if (error.status === 429) return 'Too many attempts. Wait a minute and try again.';
  if (error.status >= 500) return 'Something went wrong on our side. Please try again in a moment.';
  return fallback;
}
