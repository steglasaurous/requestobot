// Used to decide whether auth cookies should be marked Secure.
// The Twitch redirect URI use (${BASE_URL}/auth/twitch/return) is deprecated with the legacy authorization-code login.
export const BASE_URL = 'BASE_URL';
export const JWT_SECRET = 'JWT_SECRET';
export const JWT_COOKIE_NAME = 'JWT_COOKIE_NAME';
export const JWT_EXPIRE_TIME = 'JWT_EXPIRE_TIME';
export const REFRESH_TOKEN_SECRET = 'REFRESH_TOKEN_SECRET';
export const REFRESH_TOKEN_COOKIE_NAME = 'REFRESH_TOKEN_COOKIE_NAME';
export const REFRESH_TOKEN_EXPIRE_TIME = 'REFRESH_TOKEN_EXPIRE_TIME';

export const TWITCH_CLIENT_ID = 'TWITCH_CLIENT_ID';
export const TWITCH_CLIENT_SECRET = 'TWITCH_CLIENT_SECRET';

/** @deprecated Use Twitch device flow (POST /auth/twitch/device and GET /auth/twitch/device/:loginId). Remove after old clients are upgraded. */
export const AUTH_CODE_EXPIRE_TIME_MS = 'AUTH_CODE_EXPIRE_TIME_MS';
/** @deprecated Use Twitch device flow (POST /auth/twitch/device and GET /auth/twitch/device/:loginId). Remove after old clients are upgraded. */
export const STATE_VALUE_EXPIRE_TIME_MS = 'STATE_VALUE_EXPIRE_TIME_MS';
