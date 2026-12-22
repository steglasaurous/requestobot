import { Test, TestingModule } from '@nestjs/testing';
import { AuthCodeController } from './auth-code.controller';
import { getGenericNestMock } from '../../../../test/helpers';
import {
  BASE_URL,
  JWT_COOKIE_NAME,
  REFRESH_TOKEN_COOKIE_NAME,
} from '../../../injection-tokens';
import { AuthService } from '../services/auth.service';
import { UserService } from '../../data-store/services/user.service';

// DEPRECATED: covers GET /auth-code/:authCode. Remove with the authorization-code login.
describe('AuthCodeController', () => {
  let controller: AuthCodeController;
  const authService = {
    getJwtForAuthCode: jest.fn(),
    verifyJwt: jest.fn(),
    generateRefreshToken: jest.fn(),
  };
  const userService = {
    getUser: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthCodeController],
      providers: [
        { provide: AuthService, useValue: authService },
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
          default:
            return getGenericNestMock(token);
        }
      })
      .compile();

    controller = module.get<AuthCodeController>(AuthCodeController);
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  it('exchanges a valid auth code for session cookies', async () => {
    const user = { id: 7, username: 'streamer' };
    authService.getJwtForAuthCode.mockReturnValue('jwt-token');
    authService.verifyJwt.mockReturnValue({
      username: 'streamer',
      displayName: 'streamer',
      sub: 7,
    });
    userService.getUser.mockResolvedValue(user);
    authService.generateRefreshToken.mockResolvedValue('refresh-token');

    const response = {
      cookie: jest.fn(),
      status: jest.fn(),
      send: jest.fn(),
    };

    await controller.getAuthCode('auth-code-1', response as any);

    expect(response.cookie).toHaveBeenCalledTimes(2);
    expect(response.send).toHaveBeenCalledWith({
      status: 'OK',
      username: 'streamer',
    });
  });

  it('returns 404 for an invalid auth code', async () => {
    authService.getJwtForAuthCode.mockReturnValue(undefined);
    const response = {
      cookie: jest.fn(),
      status: jest.fn(),
      send: jest.fn(),
    };

    await controller.getAuthCode('missing', response as any);

    expect(response.status).toHaveBeenCalledWith(404);
    expect(response.send).toHaveBeenCalledWith({ error: 'Invalid code' });
    expect(response.cookie).not.toHaveBeenCalled();
  });

  it('marks the auth-code exchange as deprecated in Swagger', () => {
    const metadata = Reflect.getMetadata(
      'swagger/apiOperation',
      AuthCodeController.prototype.getAuthCode,
    );
    expect(metadata.deprecated).toBe(true);
  });
});
