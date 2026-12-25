import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { CartService } from './cart.service';
import { CheckoutService } from './checkout.service';
import { ToastService } from './toast.service';
import { isGuest } from './guest';

export const bagNotEmptyGuard: CanActivateFn = () => {
  const cart = inject(CartService);
  if (!cart.isEmpty()) return true;
  inject(ToastService).info('Your bag is empty — add something you love first');
  return inject(Router).createUrlTree(['/bag']);
};

export const shippingEnteredGuard: CanActivateFn = () => {
  const cart = inject(CartService);
  const checkout = inject(CheckoutService);
  const router = inject(Router);
  const toast = inject(ToastService);

  if (cart.isEmpty()) {
    toast.info('Your bag is empty — add something you love first');
    return router.createUrlTree(['/bag']);
  }
  if (!checkout.shipping()) {
    toast.info('Add your shipping details to continue');
    return router.createUrlTree(['/checkout/shipping']);
  }
  return true;
};

/** Storefront routes need a session: visitors start at the login screen. */
export const storefrontGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  if (auth.isLoggedIn() || isGuest()) return true;
  return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  if (auth.isLoggedIn()) return true;
  inject(ToastService).info('Log in to view your account');
  return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  if (auth.isAdmin()) return true;
  toast.info('That area is for store admins');
  return router.createUrlTree(['/login'], { queryParams: { returnUrl: '/admin' } });
};
