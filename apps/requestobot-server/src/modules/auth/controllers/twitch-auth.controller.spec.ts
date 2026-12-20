import { Test, TestingModule } from '@nestjs/testing';
import { TwitchAuthController } from './twitch-auth.controller';
import { getGenericNestMock } from '../../../../test/helpers';
import {
  BASE_URL,
  JWT_COOKIE_NAME,
  REFRESH_TOKEN_COOKIE_NAME,
} from '../../../injection-tokens';
import { AuthService } from '../services/auth.service';
import { TwitchDeviceAuthService } from '../services/twitch-device-auth.service';

describe('TwitchAuthController', () => {
  let controller: TwitchAuthController;
  const authService = {
    getJwt: jest.fn(),
    generateRefreshToken: jest.fn(),
  };
  const twitchDeviceAuthService = {
    startLogin: jest.fn(),
    pollLogin: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TwitchAuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: TwitchDeviceAuthService, useValue: twitchDeviceAuthService },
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
});
