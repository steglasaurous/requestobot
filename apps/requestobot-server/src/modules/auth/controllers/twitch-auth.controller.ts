import {
  Controller,
  Get,
  Post,
  Res,
  Inject,
  Param,
  HttpCode,
} from '@nestjs/common';
import { AuthService } from '../services/auth.service';
import { Response } from 'express';
import {
  BASE_URL,
  JWT_COOKIE_NAME,
  REFRESH_TOKEN_COOKIE_NAME,
} from '../../../injection-tokens';
import {
  getJwtCookieOptions,
  getRefreshCookieOptions,
} from '../cookie-options';
import { ApiOkResponse, ApiOperation, ApiParam } from '@nestjs/swagger';
import { TwitchDeviceAuthService } from '../services/twitch-device-auth.service';

@Controller('auth/twitch')
export class TwitchAuthController {
  constructor(
    private authService: AuthService,
    private twitchDeviceAuthService: TwitchDeviceAuthService,
    @Inject(JWT_COOKIE_NAME) private jwtCookieName: string,
    @Inject(BASE_URL) private baseUrl: string,
    @Inject(REFRESH_TOKEN_COOKIE_NAME) private refreshTokenCookieName: string,
  ) {}

  @ApiOperation({
    summary: 'Start Twitch device-code authentication',
    tags: ['Auth'],
  })
  @ApiOkResponse({
    description:
      'Returns a login id, user code, and Twitch verification URI for the client to display',
  })
  @Post('/device')
  @HttpCode(200)
  async startDeviceLogin() {
    return this.twitchDeviceAuthService.startLogin();
  }

  @ApiOperation({
    summary: 'Poll a pending Twitch device-code login',
    tags: ['Auth'],
  })
  @ApiParam({
    name: 'loginId',
    description: 'Login id returned from POST /auth/twitch/device',
  })
  @Get('/device/:loginId')
  async pollDeviceLogin(
    @Param('loginId') loginId: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.twitchDeviceAuthService.pollLogin(loginId);

    if (result.status === 'pending') {
      return { status: 'pending' };
    }

    if (result.status === 'failed') {
      response.status(400);
      return { status: 'failed', error: result.error };
    }

    const jwt = this.authService.getJwt(result.user);
    const refreshToken = await this.authService.generateRefreshToken(
      result.user,
    );

    response.cookie(this.jwtCookieName, jwt, getJwtCookieOptions(this.baseUrl));
    response.cookie(
      this.refreshTokenCookieName,
      refreshToken,
      getRefreshCookieOptions(this.baseUrl),
    );

    return { status: 'OK', username: result.username };
  }
}
