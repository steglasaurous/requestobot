import {
  Controller,
  Get,
  Post,
  Res,
  Inject,
  Param,
  Query,
  HttpCode,
  Logger,
} from '@nestjs/common';
import { AuthService } from '../services/auth.service';
import { Response } from 'express';
import {
  BASE_URL,
  JWT_COOKIE_NAME,
  REFRESH_TOKEN_COOKIE_NAME,
  TWITCH_CLIENT_ID,
  TWITCH_CLIENT_SECRET,
} from '../../../injection-tokens';
import {
  getJwtCookieOptions,
  getRefreshCookieOptions,
} from '../cookie-options';
import {
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTemporaryRedirectResponse,
} from '@nestjs/swagger';
import { TwitchDeviceAuthService } from '../services/twitch-device-auth.service';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { UserService } from '../../data-store/services/user.service';

@Controller('auth/twitch')
export class TwitchAuthController {
  private logger: Logger = new Logger(this.constructor.name);

  constructor(
    private authService: AuthService,
    private twitchDeviceAuthService: TwitchDeviceAuthService,
    @Inject(JWT_COOKIE_NAME) private jwtCookieName: string,
    @Inject(BASE_URL) private baseUrl: string,
    @Inject(REFRESH_TOKEN_COOKIE_NAME) private refreshTokenCookieName: string,
    // DEPRECATED: only used by GET /auth/twitch. Remove with the authorization-code login.
    @Inject(TWITCH_CLIENT_ID) private twitchClientId: string,
    // DEPRECATED: only used by GET /auth/twitch/return. Remove with the authorization-code login.
    @Inject(TWITCH_CLIENT_SECRET) private twitchClientSecret: string,
    // DEPRECATED: only used by GET /auth/twitch/return. Remove with the authorization-code login.
    private readonly httpService: HttpService,
    // DEPRECATED: only used by GET /auth/twitch/return. Remove with the authorization-code login.
    private userService: UserService,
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

  /**
   * @deprecated Use Twitch device flow (POST /auth/twitch/device and GET /auth/twitch/device/:loginId). Remove after old clients are upgraded.
   */
  @ApiOperation({
    summary: 'Start the legacy Twitch authorization-code login',
    deprecated: true,
    tags: ['Auth'],
  })
  @ApiParam({ name: 'mode', enum: [] })
  @ApiTemporaryRedirectResponse({
    description:
      'Redirects to Twitch with a generated state value that is checked on the return redirect',
  })
  @Get('/')
  authTwitchStart(@Query('mode') mode: string, @Res() res: Response) {
    const stateKeyValues = new Map<string, string>();
    if (mode) {
      stateKeyValues.set('mode', mode);
    }
    const stateValue = this.authService.generateStateValue();

    this.authService.storeState(stateValue, stateKeyValues);

    const url = `https://id.twitch.tv/oauth2/authorize?response_type=code&client_id=${this.twitchClientId}&redirect_uri=${this.baseUrl}/auth/twitch/return&state=${stateValue}`;

    res.redirect(url);
  }

  /**
   * @deprecated Use Twitch device flow (POST /auth/twitch/device and GET /auth/twitch/device/:loginId). Remove after old clients are upgraded.
   */
  @ApiOperation({
    summary:
      'Legacy endpoint where Twitch returns an authorization code for old clients',
    deprecated: true,
    tags: ['Auth'],
  })
  @ApiParam({
    name: 'code',
    description: 'Authorization code returned from Twitch',
  })
  @ApiParam({ name: 'scope', description: 'Twitch scope' })
  @ApiParam({
    name: 'state',
    description: 'State value passed from GET /auth/twitch',
  })
  @Get('/return')
  async authTwitchReturn(
    @Query('code') code: string,
    @Query('scope') scope: string,
    @Query('state') state: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const stateKeyValues = this.authService.getState(state);
    if (!stateKeyValues) {
      this.logger.debug(
        'Twitch auth failed: State value was not found in stateMap',
        { state: state, scope: scope },
      );
      response.redirect('/auth/twitch');
      return;
    }

    const oauthCodeResponse = await firstValueFrom(
      this.httpService.post('https://id.twitch.tv/oauth2/token', {
        client_id: this.twitchClientId,
        client_secret: this.twitchClientSecret,
        code: code,
        grant_type: 'authorization_code',
        redirect_uri: `${this.baseUrl}/auth/twitch/return`,
      }),
    );

    const tokenData = oauthCodeResponse.data;
    const userInfo = await firstValueFrom(
      this.httpService.get('https://api.twitch.tv/helix/users', {
        headers: {
          Authorization: 'Bearer ' + tokenData.access_token,
          'Client-Id': this.twitchClientId,
        },
      }),
    );

    const twitchUser = userInfo.data.data[0];
    const user = await this.userService.loginTwitchUser(
      twitchUser.id,
      twitchUser.login,
    );

    const authCode = this.authService.generateAuthCode();
    const jwt = this.authService.getJwt(user);
    const refreshToken = await this.authService.generateRefreshToken(user);

    this.authService.storeAuthCodeJwt(authCode, jwt);
    response.cookie(this.jwtCookieName, jwt, getJwtCookieOptions(this.baseUrl));
    response.cookie(
      this.refreshTokenCookieName,
      refreshToken,
      getRefreshCookieOptions(this.baseUrl),
    );

    this.logger.log('User logged in successfully', {
      username: user.displayName,
      displayName: user.displayName,
      userId: user.id,
    });

    if (
      stateKeyValues.has('mode') &&
      stateKeyValues.get('mode') === 'authcode'
    ) {
      response.send('Paste this code into the client app: ' + authCode);
      return;
    }

    response.redirect(`requestobot://?authCode=${authCode}`);
  }
}
