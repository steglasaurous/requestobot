import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { User } from '../../data-store/entities/user.entity';
import { getGenericNestMock } from '../../../../test/helpers';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UserRefreshToken } from '../../data-store/entities/user-refresh-token.entity';
import {
  REFRESH_TOKEN_EXPIRE_TIME,
  REFRESH_TOKEN_SECRET,
} from '../../../injection-tokens';

describe('AuthService', () => {
  let service: AuthService;
  let jwtServiceMock;
  const userRefreshTokenRepository = {
    save: jest.fn(),
    delete: jest.fn(),
    findOneBy: jest.fn(),
  };

  const refreshTokenSecret = 'refreshSecret';
  const refreshTokenExpireTime = 1;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [AuthService],
    })
      .useMocker((token) => {
        switch (token) {
          case getRepositoryToken(UserRefreshToken):
            return userRefreshTokenRepository;
          case REFRESH_TOKEN_SECRET:
            return refreshTokenSecret;
          case REFRESH_TOKEN_EXPIRE_TIME:
            return refreshTokenExpireTime;
        }

        return getGenericNestMock(token);
      })
      .compile();

    service = module.get<AuthService>(AuthService);
    jwtServiceMock =
      module.get<jest.MockedClass<typeof JwtService>>(JwtService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return a JWT for a valid user object', () => {
    const user = new User();
    user.id = 1;
    user.username = 'testuser1';
    user.displayName = 'testuser1-displayname';

    jwtServiceMock.sign.mockImplementation(() => 'TESTJWT');

    const result = service.getJwt(user);

    expect(result).toBe('TESTJWT');
    expect(jwtServiceMock.sign).toHaveBeenCalledWith({
      username: user.username,
      displayName: user.displayName,
      sub: user.id,
    });
  });

  it('should verify a valid jwt token', () => {
    jwtServiceMock.verify.mockReturnValue({});
    const actual = service.verifyJwt('jwt');
    expect(actual).toEqual({});
    expect(jwtServiceMock.verify).toHaveBeenCalledWith('jwt');
  });

  it('should generate a refresh token for a user', async () => {
    const user = new User();
    user.id = 1;
    user.username = 'testuser1';
    user.displayName = 'testuser1-displayname';

    const actual = await service.generateRefreshToken(user);
    const expectedExpiresOn =
      Date.now() + refreshTokenExpireTime * 24 * 60 * 60 * 1000;
    expect(actual).toHaveLength(64);
    expect(userRefreshTokenRepository.save.mock.calls[0][0]).toEqual({
      user: user,
      token: expect.any(String),
      expiresOn: expect.any(Date),
    });
    expect(
      userRefreshTokenRepository.save.mock.calls[0][0].expiresOn.getTime()
    ).toBeLessThanOrEqual(expectedExpiresOn);
  });

  it('should get a refresh token', async () => {
    const expectedUserRefreshToken = new UserRefreshToken();
    expectedUserRefreshToken.id = 123;

    userRefreshTokenRepository.findOneBy.mockReturnValue(
      Promise.resolve(expectedUserRefreshToken)
    );

    const actual = await service.getRefreshToken('token');
    expect(userRefreshTokenRepository.findOneBy).toHaveBeenCalledWith({
      token: 'token',
    });

    expect(actual).toEqual(expectedUserRefreshToken);
  });

  it('should invalidate a refresh token', async () => {
    await service.invalidateRefreshToken('x');
    expect(userRefreshTokenRepository.delete).toHaveBeenCalledWith({
      token: 'x',
    });
  });
});
