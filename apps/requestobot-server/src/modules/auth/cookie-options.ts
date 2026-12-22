import { CookieOptions } from 'express';

export function isSecureCookieEnvironment(baseUrl?: string): boolean {
  return (baseUrl ?? '').toLowerCase().startsWith('https://');
}

export function getJwtCookieOptions(baseUrl?: string): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureCookieEnvironment(baseUrl),
  };
}

export function getRefreshCookieOptions(baseUrl?: string): CookieOptions {
  return {
    ...getJwtCookieOptions(baseUrl),
    path: '/auth/refresh',
  };
}
