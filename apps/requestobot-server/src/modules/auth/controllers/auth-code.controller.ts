import { Controller, Get, Inject, Param, Res } from '@nestjs/common';
import { AuthService } from '../services/auth.service';
import { Response } from 'express';
import {
  BASE_URL,
  JWT_COOKIE_NAME,
  REFRESH_TOKEN_COOKIE_NAME,
} from '../../../injection-tokens';
import { ApiOperation } from '@nestjs/swagger';
import { UserService } from '../../data-store/services/user.service';
import {
  getJwtCookieOptions,
  getRefreshCookieOptions,
} from '../cookie-options';

/**
 * @deprecated Use Twitch device flow (POST /auth/twitch/device and GET /auth/twitch/device/:loginId). Remove after old clients are upgraded.
 */
@Controller('auth-code/:authCode')
export class AuthCodeController {
  constructor(
    private authService: AuthService,
    @Inject(JWT_COOKIE_NAME) private jwtCookieName: string,
    @Inject(REFRESH_TOKEN_COOKIE_NAME) private refreshTokenCookieName: string,
    @Inject(BASE_URL) private baseUrl: string,
    private userService: UserService,
  ) {}

  /**
   * @deprecated Use Twitch device flow (POST /auth/twitch/device and GET /auth/twitch/device/:loginId). Remove after old clients are upgraded.
   */
  @ApiOperation({
    summary:
      'Exchange an auth code emitted by the legacy login process for a JWT and refresh token (set via cookies)',
    deprecated: true,
    tags: ['Auth'],
  })
  @Get('/')
  async getAuthCode(
    @Param('authCode') authCode: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const jwt = this.authService.getJwtForAuthCode(authCode);
    if (!jwt) {
      res.status(404);
      res.send({ error: 'Invalid code' });
      return;
    }

    const decodedJwt = this.authService.verifyJwt(jwt);
    const refreshToken = await this.authService.generateRefreshToken(
      await this.userService.getUser(Number(decodedJwt.sub)),
    );

    res.cookie(this.jwtCookieName, jwt, getJwtCookieOptions(this.baseUrl));
    res.cookie(
      this.refreshTokenCookieName,
      refreshToken,
      getRefreshCookieOptions(this.baseUrl),
    );

    res.send({ status: 'OK', username: decodedJwt.username });
  }
}
