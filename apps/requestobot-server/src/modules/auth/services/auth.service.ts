import { Inject, Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { User } from '../../data-store/entities/user.entity';
import * as crypto from 'crypto';
import { UserJwt } from '../models/user-jwt';
import { Cron } from '@nestjs/schedule';
import { UserRefreshToken } from '../../data-store/entities/user-refresh-token.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AUTH_CODE_EXPIRE_TIME_MS,
  REFRESH_TOKEN_EXPIRE_TIME,
  STATE_VALUE_EXPIRE_TIME_MS,
} from '../../../injection-tokens';

interface AuthCodeJwt {
  authCode: string;
  jwt: string;
  timestamp: number;
}

/**
 * Handles generic authentication activities:
 * - Generating and storing JWT tokens
 * - Generate and storing JWT refresh tokens
 * - Legacy authorization-code state and one-time auth codes
 */
@Injectable()
export class AuthService {
  // DEPRECATED: OAuth state for GET /auth/twitch. Remove with the legacy authorization-code login.
  private stateMap: Map<string, Map<string, string>> = new Map<
    string,
    Map<string, string>
  >();
  // DEPRECATED: One-time codes exchanged at GET /auth-code/:authCode. Remove with the legacy authorization-code login.
  private authCodes: Map<string, AuthCodeJwt> = new Map<string, AuthCodeJwt>();
  private logger: Logger = new Logger(this.constructor.name);

  constructor(
    private jwtService: JwtService,
    @InjectRepository(UserRefreshToken)
    private userRefreshTokenRepository: Repository<UserRefreshToken>,
    @Inject(REFRESH_TOKEN_EXPIRE_TIME) private refreshTokenExpireTime: number,
    // DEPRECATED: only used by legacy auth-code expiry. Remove with the authorization-code login.
    @Inject(AUTH_CODE_EXPIRE_TIME_MS) private authCodeExpireTime: number,
    // DEPRECATED: only used by legacy OAuth state expiry. Remove with the authorization-code login.
    @Inject(STATE_VALUE_EXPIRE_TIME_MS) private stateValueExpireTime: number,
  ) {}

  /** @deprecated Use Twitch device flow (POST /auth/twitch/device and GET /auth/twitch/device/:loginId). Remove after old clients are upgraded. */
  generateStateValue(): string {
    return crypto.randomBytes(20).toString('hex');
  }

  /** @deprecated Use Twitch device flow (POST /auth/twitch/device and GET /auth/twitch/device/:loginId). Remove after old clients are upgraded. */
  storeState(stateValue: string, keyValues: Map<string, string>) {
    keyValues.set('timestamp', Date.now().toString());
    this.stateMap.set(stateValue, keyValues);
  }

  /** @deprecated Use Twitch device flow (POST /auth/twitch/device and GET /auth/twitch/device/:loginId). Remove after old clients are upgraded. */
  getState(
    stateValue: string,
    invalidateState = true,
  ): Map<string, string> | undefined {
    if (this.stateMap.has(stateValue)) {
      const stateKeyValues = this.stateMap.get(stateValue);
      const timestamp = parseInt(stateKeyValues.get('timestamp') ?? '', 10);
      const isExpired =
        !Number.isFinite(timestamp) ||
        Date.now() - timestamp > this.stateValueExpireTime;

      if (invalidateState || isExpired) {
        this.stateMap.delete(stateValue);
      }

      if (isExpired) {
        return undefined;
      }

      return stateKeyValues;
    }

    return undefined;
  }

  /** @deprecated Use Twitch device flow (POST /auth/twitch/device and GET /auth/twitch/device/:loginId). Remove after old clients are upgraded. */
  generateAuthCode(): string {
    return crypto.randomBytes(16).toString('hex');
  }

  /** @deprecated Use Twitch device flow (POST /auth/twitch/device and GET /auth/twitch/device/:loginId). Remove after old clients are upgraded. */
  storeAuthCodeJwt(authCode: string, jwt: string) {
    this.authCodes.set(authCode, {
      authCode: authCode,
      jwt: jwt,
      timestamp: Date.now(),
    });
  }

  /**
   * Returns the JWT for the given auth code. If successful, this deletes the auth code.
   * @deprecated Use Twitch device flow (POST /auth/twitch/device and GET /auth/twitch/device/:loginId). Remove after old clients are upgraded.
   */
  getJwtForAuthCode(authCode: string): string | undefined {
    if (this.authCodes.has(authCode)) {
      const authCodeJwt = this.authCodes.get(authCode);
      this.authCodes.delete(authCode);

      if (Date.now() - authCodeJwt.timestamp > this.authCodeExpireTime) {
        return undefined;
      }

      return authCodeJwt.jwt;
    }

    return undefined;
  }

  getJwt(user: User) {
    const payload: UserJwt = {
      username: user.username,
      displayName: user.displayName,
      sub: user.id,
    };
    return this.jwtService.sign(payload);
  }

  verifyJwt(jwt: string): UserJwt {
    return this.jwtService.verify<UserJwt>(jwt);
  }

  async generateRefreshToken(user: User): Promise<string> {
    const refreshTokenExpires =
      this.refreshTokenExpireTime * 24 * 60 * 60 * 1000;

    const hash = crypto.randomBytes(32).toString('hex');
    const userRefreshToken = new UserRefreshToken();
    userRefreshToken.user = user;
    userRefreshToken.token = hash;
    userRefreshToken.expiresOn = new Date(Date.now() + refreshTokenExpires);
    await this.userRefreshTokenRepository.save(userRefreshToken);

    return hash;
  }

  async getRefreshToken(token: string): Promise<UserRefreshToken | null> {
    return await this.userRefreshTokenRepository.findOneBy({ token: token });
  }

  async invalidateRefreshToken(token: string) {
    await this.userRefreshTokenRepository.delete({ token: token });
  }

  /** @deprecated Use Twitch device flow (POST /auth/twitch/device and GET /auth/twitch/device/:loginId). Remove after old clients are upgraded. */
  @Cron('* * * * *')
  cleanAuthCodes() {
    const now = Date.now();
    this.authCodes.forEach((jwtItem, key) => {
      if (now - jwtItem.timestamp > this.authCodeExpireTime) {
        this.authCodes.delete(key);
        this.logger.debug('Removed authCode from list');
      }
    });
  }

  /** @deprecated Use Twitch device flow (POST /auth/twitch/device and GET /auth/twitch/device/:loginId). Remove after old clients are upgraded. */
  @Cron('* * * * *')
  cleanStateMap() {
    const now = Date.now();
    this.stateMap.forEach((keyValues, stateValue) => {
      if (
        now - parseInt(keyValues.get('timestamp')) >
        this.stateValueExpireTime
      ) {
        this.stateMap.delete(stateValue);
        this.logger.debug('Removed state from list');
      }
    });
  }
}
