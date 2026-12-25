import { Routes } from '@angular/router';
import { adminGuard, authGuard, bagNotEmptyGuard, shippingEnteredGuard } from './core/guards';
import { HomePage } from './pages/home/home';

export const routes: Routes = [
  { path: '', pathMatch: 'full', component: HomePage },
  {
    path: 'category/:slug',
    loadComponent: () => import('./pages/category/category').then((m) => m.CategoryPage),
  },
  { path: 'search', loadComponent: () => import('./pages/search/search').then((m) => m.SearchPage) },
  {
    path: 'product/:slug',
    loadComponent: () => import('./pages/product/product').then((m) => m.ProductPage),
  },
  { path: 'bag', loadComponent: () => import('./pages/bag/bag').then((m) => m.BagPage) },
  {
    path: 'favorites',
    loadComponent: () => import('./pages/favorites/favorites').then((m) => m.FavoritesPage),
  },

  {
    path: 'checkout/shipping',
    canActivate: [bagNotEmptyGuard],
    loadComponent: () => import('./pages/shipping/shipping').then((m) => m.ShippingPage),
  },
  {
    path: 'checkout/payment',
    canActivate: [shippingEnteredGuard],
    loadComponent: () => import('./pages/payment/payment').then((m) => m.PaymentPage),
  },
  {
    path: 'confirmation/:id',
    loadComponent: () => import('./pages/confirmation/confirmation').then((m) => m.ConfirmationPage),
  },

  {
    path: 'welcome',
    data: { hideChrome: true },
    loadComponent: () => import('./pages/auth/welcome').then((m) => m.WelcomePage),
  },
  {
    path: 'join',
    data: { hideChrome: true },
    loadComponent: () => import('./pages/auth/join').then((m) => m.JoinPage),
  },
  {
    path: 'login',
    data: { hideChrome: true },
    loadComponent: () => import('./pages/auth/login').then((m) => m.LoginPage),
  },
  {
    path: 'signup',
    data: { hideChrome: true },
    loadComponent: () => import('./pages/auth/signup').then((m) => m.SignupPage),
  },
  {
    path: 'forgot-password',
    data: { hideChrome: true },
    loadComponent: () => import('./pages/auth/forgot-password').then((m) => m.ForgotPasswordPage),
  },
  {
    path: 'verify-email',
    data: { hideChrome: true },
    loadComponent: () => import('./pages/auth/verify-email').then((m) => m.VerifyEmailPage),
  },
  {
    path: 'reset-password',
    data: { hideChrome: true },
    loadComponent: () => import('./pages/auth/reset-password').then((m) => m.ResetPasswordPage),
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/profile/profile').then((m) => m.ProfilePage),
  },

  {
    path: 'ai-stylist',
    loadComponent: () => import('./pages/ai-stylist/ai-stylist').then((m) => m.AiStylistPage),
  },
  {
    path: 'footer',
    data: { hideFooter: true },
    loadComponent: () => import('./pages/footer-page/footer-page').then((m) => m.FooterPage),
  },

  {
    path: 'admin',
    canActivate: [adminGuard],
    data: { hideFooter: true },
    loadComponent: () => import('./pages/admin/admin-layout').then((m) => m.AdminLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'products' },
      {
        path: 'products',
        loadComponent: () => import('./pages/admin/admin-products').then((m) => m.AdminProducts),
      },
      {
        path: 'products/new',
        loadComponent: () =>
          import('./pages/admin/admin-product-form').then((m) => m.AdminProductForm),
      },
      {
        path: 'products/:id/edit',
        loadComponent: () =>
          import('./pages/admin/admin-product-form').then((m) => m.AdminProductForm),
      },
      {
        path: 'orders',
        loadComponent: () => import('./pages/admin/admin-orders').then((m) => m.AdminOrders),
      },
    ],
  },

  {
    path: '**',
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFoundPage),
  },
];
