import { Test, TestingModule } from '@nestjs/testing';
import { TwitchAuthController } from './twitch-auth.controller';
import { getGenericNestMock } from '../../../../test/helpers';
import {
  BASE_URL,
  JWT_COOKIE_NAME,
  REFRESH_TOKEN_COOKIE_NAME,
  TWITCH_CLIENT_ID,
  TWITCH_CLIENT_SECRET,
} from '../../../injection-tokens';
import { AuthService } from '../services/auth.service';
import { TwitchDeviceAuthService } from '../services/twitch-device-auth.service';
import { HttpService } from '@nestjs/axios';
import { UserService } from '../../data-store/services/user.service';
import { of } from 'rxjs';

describe('TwitchAuthController', () => {
  let controller: TwitchAuthController;
  const authService = {
    getJwt: jest.fn(),
    generateRefreshToken: jest.fn(),
    generateStateValue: jest.fn(),
    storeState: jest.fn(),
    getState: jest.fn(),
    generateAuthCode: jest.fn(),
    storeAuthCodeJwt: jest.fn(),
  };
  const twitchDeviceAuthService = {
    startLogin: jest.fn(),
    pollLogin: jest.fn(),
  };
  const httpService = {
    post: jest.fn(),
    get: jest.fn(),
  };
  const userService = {
    loginTwitchUser: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TwitchAuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: TwitchDeviceAuthService, useValue: twitchDeviceAuthService },
        { provide: HttpService, useValue: httpService },
        { provide: UserService, useValue: userService },
      ],
    })
      .useMocker((token) => {
        switch (token) {
          case JWT_COOKIE_NAME:
            return 'jwt';
          case BASE_URL:
            return 'http://localhost:3000';
          case REFRESH_TOKEN_COOKIE_NAME:
            return 'jwt_refresh';
          case TWITCH_CLIENT_ID:
            return 'client-id';
          case TWITCH_CLIENT_SECRET:
            return 'client-secret';
          default:
            return getGenericNestMock(token);
        }
      })
      .compile();

    controller = module.get<TwitchAuthController>(TwitchAuthController);
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('starts a device login', async () => {
    twitchDeviceAuthService.startLogin.mockResolvedValue({
      loginId: 'login-1',
      userCode: 'ABCDEFGH',
      verificationUri: 'https://www.twitch.tv/activate',
      expiresIn: 1800,
      interval: 5,
    });

    await expect(controller.startDeviceLogin()).resolves.toEqual({
      loginId: 'login-1',
      userCode: 'ABCDEFGH',
      verificationUri: 'https://www.twitch.tv/activate',
      expiresIn: 1800,
      interval: 5,
    });
  });

  it('sets session cookies when a device login completes', async () => {
    const user = { id: 3, username: 'streamer', displayName: 'streamer' };
    twitchDeviceAuthService.pollLogin.mockResolvedValue({
      status: 'OK',
      username: 'streamer',
      user,
    });
    authService.getJwt.mockReturnValue('jwt-token');
    authService.generateRefreshToken.mockResolvedValue('refresh-token');

    const response = {
      cookie: jest.fn(),
      status: jest.fn(),
    };

    await expect(
      controller.pollDeviceLogin('login-1', response as any),
    ).resolves.toEqual({ status: 'OK', username: 'streamer' });
    expect(response.cookie).toHaveBeenCalledTimes(2);
  });

  it('returns pending without setting cookies', async () => {
    twitchDeviceAuthService.pollLogin.mockResolvedValue({ status: 'pending' });
    const response = {
      cookie: jest.fn(),
      status: jest.fn(),
    };

    await expect(
      controller.pollDeviceLogin('login-1', response as any),
    ).resolves.toEqual({ status: 'pending' });
    expect(response.cookie).not.toHaveBeenCalled();
  });

  it('returns a failed poll without setting cookies', async () => {
    twitchDeviceAuthService.pollLogin.mockResolvedValue({
      status: 'failed',
      error: 'expired',
    });
    const response = {
      cookie: jest.fn(),
      status: jest.fn(),
    };

    await expect(
      controller.pollDeviceLogin('login-1', response as any),
    ).resolves.toEqual({ status: 'failed', error: 'expired' });
    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.cookie).not.toHaveBeenCalled();
  });

  // DEPRECATED: covers GET /auth/twitch and GET /auth/twitch/return. Remove with the authorization-code login.
  it('redirects legacy login starts to Twitch', () => {
    authService.generateStateValue.mockReturnValue('state-1');
    const response = { redirect: jest.fn() };

    controller.authTwitchStart('authcode', response as any);

    expect(authService.storeState).toHaveBeenCalled();
    expect(response.redirect).toHaveBeenCalledWith(
      'https://id.twitch.tv/oauth2/authorize?response_type=code&client_id=client-id&redirect_uri=http://localhost:3000/auth/twitch/return&state=state-1',
    );
  });

  it('restarts legacy login when OAuth state is invalid', async () => {
    authService.getState.mockReturnValue(undefined);
    const response = { redirect: jest.fn() };

    await controller.authTwitchReturn(
      'code',
      '',
      'missing-state',
      response as any,
    );

    expect(response.redirect).toHaveBeenCalledWith('/auth/twitch');
  });

  it('returns a paste code for legacy authcode mode', async () => {
    const user = { id: 4, username: 'streamer', displayName: 'streamer' };
    authService.getState.mockReturnValue(
      new Map<string, string>([['mode', 'authcode']]),
    );
    httpService.post.mockReturnValue(of({ data: { access_token: 'twitch' } }));
    httpService.get.mockReturnValue(
      of({ data: { data: [{ id: 'twitch-1', login: 'streamer' }] } }),
    );
    userService.loginTwitchUser.mockResolvedValue(user);
    authService.generateAuthCode.mockReturnValue('legacy-code');
    authService.getJwt.mockReturnValue('jwt-token');
    authService.generateRefreshToken.mockResolvedValue('refresh-token');

    const response = {
      cookie: jest.fn(),
      send: jest.fn(),
      redirect: jest.fn(),
    };

    await controller.authTwitchReturn('code', '', 'state-1', response as any);

    expect(userService.loginTwitchUser).toHaveBeenCalledWith(
      'twitch-1',
      'streamer',
    );
    expect(authService.storeAuthCodeJwt).toHaveBeenCalledWith(
      'legacy-code',
      'jwt-token',
    );
    expect(response.send).toHaveBeenCalledWith(
      'Paste this code into the client app: legacy-code',
    );
    expect(response.redirect).not.toHaveBeenCalled();
  });

  it('redirects legacy Electron logins to the requestobot protocol', async () => {
    const user = { id: 4, username: 'streamer', displayName: 'streamer' };
    authService.getState.mockReturnValue(new Map<string, string>());
    httpService.post.mockReturnValue(of({ data: { access_token: 'twitch' } }));
    httpService.get.mockReturnValue(
      of({ data: { data: [{ id: 'twitch-1', login: 'streamer' }] } }),
    );
    userService.loginTwitchUser.mockResolvedValue(user);
    authService.generateAuthCode.mockReturnValue('legacy-code');
    authService.getJwt.mockReturnValue('jwt-token');
    authService.generateRefreshToken.mockResolvedValue('refresh-token');

    const response = {
      cookie: jest.fn(),
      send: jest.fn(),
      redirect: jest.fn(),
    };

    await controller.authTwitchReturn('code', '', 'state-1', response as any);

    expect(response.redirect).toHaveBeenCalledWith(
      'requestobot://?authCode=legacy-code',
    );
  });

  it('marks legacy Swagger operations deprecated and leaves device flow current', () => {
    const startMeta = Reflect.getMetadata(
      'swagger/apiOperation',
      TwitchAuthController.prototype.authTwitchStart,
    );
    const returnMeta = Reflect.getMetadata(
      'swagger/apiOperation',
      TwitchAuthController.prototype.authTwitchReturn,
    );
    const deviceStartMeta = Reflect.getMetadata(
      'swagger/apiOperation',
      TwitchAuthController.prototype.startDeviceLogin,
    );
    const devicePollMeta = Reflect.getMetadata(
      'swagger/apiOperation',
      TwitchAuthController.prototype.pollDeviceLogin,
    );

    expect(startMeta.deprecated).toBe(true);
    expect(returnMeta.deprecated).toBe(true);
    expect(deviceStartMeta.deprecated).toBeUndefined();
    expect(devicePollMeta.deprecated).toBeUndefined();
  });
});
