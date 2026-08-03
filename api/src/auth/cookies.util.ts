import type { Response } from 'express';

export const REFRESH_COOKIE_NAME = 'refresh_token';

export interface RefreshCookieOptions {
  maxAgeMs: number;
  secure: boolean;
}

function serializeCookie(
  name: string,
  value: string,
  options: RefreshCookieOptions,
): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
  ];
  if (options.secure) parts.push('Secure');
  parts.push(`Max-Age=${Math.floor(options.maxAgeMs / 1000)}`);
  return parts.join('; ');
}

export function setRefreshTokenCookie(
  res: Response,
  token: string,
  options: RefreshCookieOptions,
): void {
  if (typeof res.setHeader !== 'function') return;
  const cookie = serializeCookie(REFRESH_COOKIE_NAME, token, options);
  const existing = res.getHeader?.('Set-Cookie');
  const cookies = Array.isArray(existing)
    ? [...existing.map(String), cookie]
    : existing
      ? [existing.toString(), cookie]
      : [cookie];
  res.setHeader('Set-Cookie', cookies);
}

export function clearRefreshTokenCookie(res: Response): void {
  if (typeof res.setHeader !== 'function') return;
  const cookie = serializeCookie(REFRESH_COOKIE_NAME, '', {
    maxAgeMs: 0,
    secure: false,
  });
  const existing = res.getHeader?.('Set-Cookie');
  const cookies = Array.isArray(existing)
    ? [...existing.map(String), cookie]
    : existing
      ? [existing.toString(), cookie]
      : [cookie];
  res.setHeader('Set-Cookie', cookies);
}

export function parseRefreshTokenCookie(
  cookieHeader: string | undefined,
): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === REFRESH_COOKIE_NAME) {
      return decodeURIComponent(rest.join('='));
    }
  }
  return null;
}
