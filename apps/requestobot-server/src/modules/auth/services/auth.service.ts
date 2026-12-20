import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { User } from '../../data-store/entities/user.entity';
import * as crypto from 'crypto';
import { UserJwt } from '../models/user-jwt';
import { UserRefreshToken } from '../../data-store/entities/user-refresh-token.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { REFRESH_TOKEN_EXPIRE_TIME } from '../../../injection-tokens';

/**
 * Handles generic authentication activities:
 * - Generating and storing JWT tokens
 * - Generate and storing JWT refresh tokens
 */
@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    @InjectRepository(UserRefreshToken)
    private userRefreshTokenRepository: Repository<UserRefreshToken>,
    @Inject(REFRESH_TOKEN_EXPIRE_TIME) private refreshTokenExpireTime: number
  ) {}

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
}
