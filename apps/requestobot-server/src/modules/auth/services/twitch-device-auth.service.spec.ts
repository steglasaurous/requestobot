import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { of, throwError } from 'rxjs';
import { TwitchDeviceAuthService } from './twitch-device-auth.service';
import { UserService } from '../../data-store/services/user.service';
import { TWITCH_CLIENT_ID } from '../../../injection-tokens';

describe('TwitchDeviceAuthService', () => {
  let service: TwitchDeviceAuthService;
  const httpService = {
    post: jest.fn(),
    get: jest.fn(),
  };
  const userService = {
    loginTwitchUser: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TwitchDeviceAuthService,
        { provide: HttpService, useValue: httpService },
        { provide: UserService, useValue: userService },
        { provide: TWITCH_CLIENT_ID, useValue: 'client-id' },
      ],
    }).compile();

    service = module.get(TwitchDeviceAuthService);
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  it('starts a device login and returns the public Twitch fields', async () => {
    httpService.post.mockReturnValue(
      of({
        data: {
          device_code: 'secret-device-code',
          user_code: 'ABCDEFGH',
          verification_uri: 'https://www.twitch.tv/activate',
          expires_in: 1800,
          interval: 5,
        },
      }),
    );

    const result = await service.startLogin();

    expect(result.userCode).toBe('ABCDEFGH');
    expect(result.verificationUri).toBe('https://www.twitch.tv/activate');
    expect(result.interval).toBe(5);
    expect(result.loginId).toHaveLength(32);
    expect(result).not.toHaveProperty('deviceCode');
    expect(httpService.post).toHaveBeenCalledWith(
      'https://id.twitch.tv/oauth2/device',
      expect.stringContaining('client_id=client-id'),
      expect.objectContaining({
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      }),
    );
  });

  it('returns pending while Twitch authorization is incomplete', async () => {
    httpService.post.mockReturnValueOnce(
      of({
        data: {
          device_code: 'secret-device-code',
          user_code: 'ABCDEFGH',
          verification_uri: 'https://www.twitch.tv/activate',
          expires_in: 1800,
          interval: 5,
        },
      }),
    );
    const start = await service.startLogin();

    httpService.post.mockReturnValueOnce(
      throwError(() => ({
        response: { data: { message: 'authorization_pending' } },
      })),
    );

    await expect(service.pollLogin(start.loginId)).resolves.toEqual({
      status: 'pending',
    });
  });

  it('logs the user in when Twitch returns tokens', async () => {
    httpService.post.mockReturnValueOnce(
      of({
        data: {
          device_code: 'secret-device-code',
          user_code: 'ABCDEFGH',
          verification_uri: 'https://www.twitch.tv/activate',
          expires_in: 1800,
          interval: 5,
        },
      }),
    );
    const start = await service.startLogin();

    httpService.post.mockReturnValueOnce(
      of({
        data: { access_token: 'twitch-token' },
      }),
    );
    httpService.get.mockReturnValue(
      of({
        data: { data: [{ id: 'twitch-1', login: 'streamer' }] },
      }),
    );
    userService.loginTwitchUser.mockResolvedValue({
      id: 9,
      username: 'streamer',
      displayName: 'streamer',
    });

    await expect(service.pollLogin(start.loginId)).resolves.toEqual({
      status: 'OK',
      username: 'streamer',
      user: {
        id: 9,
        username: 'streamer',
        displayName: 'streamer',
      },
    });
    expect(userService.loginTwitchUser).toHaveBeenCalledWith(
      'twitch-1',
      'streamer',
    );
    await expect(service.pollLogin(start.loginId)).resolves.toEqual({
      status: 'failed',
      error: 'invalid_login',
    });
  });

  it('fails an unknown login id', async () => {
    await expect(service.pollLogin('missing')).resolves.toEqual({
      status: 'failed',
      error: 'invalid_login',
    });
  });

  it('fails and deletes an expired login', async () => {
    httpService.post.mockReturnValueOnce(
      of({
        data: {
          device_code: 'secret-device-code',
          user_code: 'ABCDEFGH',
          verification_uri: 'https://www.twitch.tv/activate',
          expires_in: 1,
          interval: 5,
        },
      }),
    );
    const start = await service.startLogin();
    const nowSpy = jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 2000);

    await expect(service.pollLogin(start.loginId)).resolves.toEqual({
      status: 'failed',
      error: 'expired',
    });
    await expect(service.pollLogin(start.loginId)).resolves.toEqual({
      status: 'failed',
      error: 'invalid_login',
    });

    nowSpy.mockRestore();
  });

  it('maps Twitch denial errors and consumes the login', async () => {
    httpService.post.mockReturnValueOnce(
      of({
        data: {
          device_code: 'secret-device-code',
          user_code: 'ABCDEFGH',
          verification_uri: 'https://www.twitch.tv/activate',
          expires_in: 1800,
          interval: 5,
        },
      }),
    );
    const start = await service.startLogin();

    httpService.post.mockReturnValueOnce(
      throwError(() => ({
        response: { data: { message: 'access_denied' } },
      })),
    );

    await expect(service.pollLogin(start.loginId)).resolves.toEqual({
      status: 'failed',
      error: 'access_denied',
    });
    await expect(service.pollLogin(start.loginId)).resolves.toEqual({
      status: 'failed',
      error: 'invalid_login',
    });
  });
});
