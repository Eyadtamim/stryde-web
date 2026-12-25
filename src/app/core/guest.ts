/** Guest browsing: a visitor who chose to browse the store without an account. */
const GUEST_KEY = 'stryde.guest.v1';

export function isGuest(): boolean {
  try {
    return sessionStorage.getItem(GUEST_KEY) === '1';
  } catch {
    return false;
  }
}

export function startGuest(): void {
  try {
    sessionStorage.setItem(GUEST_KEY, '1');
  } catch {}
}

export function endGuest(): void {
  try {
    sessionStorage.removeItem(GUEST_KEY);
  } catch {}
}
