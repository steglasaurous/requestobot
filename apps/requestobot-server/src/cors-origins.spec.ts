import {
  DEFAULT_CORS_ORIGINS,
  isAllowedCorsOrigin,
  parseCorsOrigins,
} from './cors-origins';

describe('cors-origins', () => {
  it('uses the default allowlist when CORS_ORIGINS is unset', () => {
    expect(parseCorsOrigins(undefined)).toEqual(DEFAULT_CORS_ORIGINS);
  });

  it('parses a comma-separated allowlist', () => {
    expect(parseCorsOrigins(' https://a.example,https://b.example ')).toEqual([
      'https://a.example',
      'https://b.example',
    ]);
  });

  it('allows missing Origin headers and rejects unknown browser origins', () => {
    expect(isAllowedCorsOrigin(undefined, DEFAULT_CORS_ORIGINS)).toBe(true);
    expect(
      isAllowedCorsOrigin('http://localhost:4200', DEFAULT_CORS_ORIGINS)
    ).toBe(true);
    expect(
      isAllowedCorsOrigin('https://evil.example', DEFAULT_CORS_ORIGINS)
    ).toBe(false);
  });
});
