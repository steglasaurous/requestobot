import {
  getJwtCookieOptions,
  getRefreshCookieOptions,
  isSecureCookieEnvironment,
} from './cookie-options';

describe('cookie-options', () => {
  it('treats https BASE_URL values as secure cookie environments', () => {
    expect(isSecureCookieEnvironment('https://requestobot.example')).toBe(true);
    expect(isSecureCookieEnvironment('http://localhost:3000')).toBe(false);
  });

  it('sets httpOnly and sameSite=lax on JWT cookies', () => {
    expect(getJwtCookieOptions('http://localhost:3000')).toEqual({
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
    });
    expect(getJwtCookieOptions('https://requestobot.example').secure).toBe(true);
  });

  it('scopes refresh cookies to /auth/refresh', () => {
    expect(getRefreshCookieOptions('https://requestobot.example')).toEqual({
      httpOnly: true,
      sameSite: 'lax',
      secure: true,
      path: '/auth/refresh',
    });
  });
});
