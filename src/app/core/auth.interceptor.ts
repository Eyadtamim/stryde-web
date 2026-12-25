import { HttpInterceptorFn } from '@angular/common/http';
import { readToken } from './token.store';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const token = readToken();
  if (!token || request.headers.has('Authorization')) return next(request);
  return next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
