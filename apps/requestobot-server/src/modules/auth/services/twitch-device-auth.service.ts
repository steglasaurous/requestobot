import { Inject, Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { Cron } from '@nestjs/schedule';
import { firstValueFrom } from 'rxjs';
import * as crypto from 'crypto';
import { TWITCH_CLIENT_ID } from '../../../injection-tokens';
import { UserService } from '../../data-store/services/user.service';
import { User } from '../../data-store/entities/user.entity';

export interface DeviceLoginStart {
  loginId: string;
  userCode: string;
  verificationUri: string;
  expiresIn: number;
  interval: number;
}

export type DeviceLoginPollResult =
  | { status: 'pending' }
  | { status: 'OK'; username: string; user: User }
  | { status: 'failed'; error: string };

interface DeviceLogin {
  loginId: string;
  deviceCode: string;
  expiresAt: number;
  interval: number;
}

@Injectable()
export class TwitchDeviceAuthService {
  private readonly logger = new Logger(TwitchDeviceAuthService.name);
  private readonly logins = new Map<string, DeviceLogin>();

  constructor(
    private readonly httpService: HttpService,
    private readonly userService: UserService,
    @Inject(TWITCH_CLIENT_ID) private readonly twitchClientId: string,
  ) {}

  async startLogin(): Promise<DeviceLoginStart> {
    const body = new URLSearchParams({
      client_id: this.twitchClientId,
      // Identity-only login. Helix GET /users needs a user token, not extra scopes.
      scopes: '',
    });

    const response = await firstValueFrom(
      this.httpService.post(
        'https://id.twitch.tv/oauth2/device',
        body.toString(),
        {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        },
      ),
    );

    const loginId = crypto.randomBytes(16).toString('hex');
    const expiresIn = Number(response.data.expires_in) || 1800;
    const interval = Number(response.data.interval) || 5;

    this.logins.set(loginId, {
      loginId,
      deviceCode: response.data.device_code,
      expiresAt: Date.now() + expiresIn * 1000,
      interval,
    });

    return {
      loginId,
      userCode: response.data.user_code,
      verificationUri: response.data.verification_uri,
      expiresIn,
      interval,
    };
  }

  async pollLogin(loginId: string): Promise<DeviceLoginPollResult> {
    const login = this.logins.get(loginId);
    if (!login) {
      return { status: 'failed', error: 'invalid_login' };
    }

    if (Date.now() > login.expiresAt) {
      this.logins.delete(loginId);
      return { status: 'failed', error: 'expired' };
    }

    const body = new URLSearchParams({
      client_id: this.twitchClientId,
      scopes: '',
      device_code: login.deviceCode,
      grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
    });

    try {
      const tokenResponse = await firstValueFrom(
        this.httpService.post(
          'https://id.twitch.tv/oauth2/token',
          body.toString(),
          {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          },
        ),
      );

      const accessToken = tokenResponse.data.access_token;
      const userInfo = await firstValueFrom(
        this.httpService.get('https://api.twitch.tv/helix/users', {
          headers: {
            Authorization: 'Bearer ' + accessToken,
            'Client-Id': this.twitchClientId,
          },
        }),
      );

      const twitchUser = userInfo.data.data[0];
      const user = await this.userService.loginTwitchUser(
        twitchUser.id,
        twitchUser.login,
      );

      this.logins.delete(loginId);
      this.logger.log('User logged in successfully', {
        username: user.displayName,
        displayName: user.displayName,
        userId: user.id,
      });

      return { status: 'OK', username: user.username, user };
    } catch (error) {
      const message = this.getTwitchErrorMessage(error);
      if (message === 'authorization_pending' || message === 'slow_down') {
        return { status: 'pending' };
      }

      this.logins.delete(loginId);
      this.logger.debug('Twitch device login failed', { loginId, message });
      return { status: 'failed', error: message || 'login_failed' };
    }
  }

  @Cron('* * * * *')
  cleanExpiredLogins() {
    const now = Date.now();
    this.logins.forEach((login, loginId) => {
      if (now > login.expiresAt) {
        this.logins.delete(loginId);
        this.logger.debug('Removed expired device login');
      }
    });
  }

  private getTwitchErrorMessage(error: unknown): string | undefined {
    if (
      typeof error === 'object' &&
      error !== null &&
      'response' in error &&
      typeof (error as { response?: { data?: { message?: string } } }).response
        ?.data?.message === 'string'
    ) {
      return (error as { response: { data: { message: string } } }).response
        .data.message;
    }

    return undefined;
  }
}
