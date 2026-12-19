import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UserService } from './user.service';
import { User } from '../entities/user.entity';
import { UserAuthSource, AuthSource } from '../entities/user-auth-source.entity';
import { Channel } from '../entities/channel.entity';

describe('UserService', () => {
  let service: UserService;
  const userRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
  };
  const userAuthSourceRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
  };
  const channelRepository = {
    update: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  beforeEach(async () => {
    const queryBuilder = {
      update: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      execute: jest.fn().mockResolvedValue(undefined),
    };
    channelRepository.createQueryBuilder.mockReturnValue(queryBuilder);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: getRepositoryToken(User), useValue: userRepository },
        {
          provide: getRepositoryToken(UserAuthSource),
          useValue: userAuthSourceRepository,
        },
        { provide: getRepositoryToken(Channel), useValue: channelRepository },
      ],
    }).compile();

    service = module.get(UserService);
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  it('does not attach a new Twitch login to an existing user with the same username', async () => {
    userAuthSourceRepository.findOne.mockResolvedValue(null);
    userRepository.findOne.mockResolvedValue({
      id: 1,
      username: 'same-name',
    });
    userRepository.save.mockImplementation(async (user) => ({
      ...user,
      id: 2,
    }));
    userAuthSourceRepository.save.mockResolvedValue(undefined);

    const user = await service.loginUser(
      AuthSource.TWITCH,
      'twitch-2',
      'same-name',
      {}
    );

    expect(user.username).toBe('same-name_twitch-2');
    expect(userAuthSourceRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        authSourceUserId: 'twitch-2',
      })
    );
  });

  it('returns the existing user for a known auth source id', async () => {
    const existingUser = { id: 4, username: 'owner', displayName: 'owner' };
    userAuthSourceRepository.findOne.mockResolvedValue({
      user: existingUser,
      authSourceProfileData: {},
    });
    userRepository.findOne.mockResolvedValue(null);
    userRepository.save.mockResolvedValue(existingUser);

    const user = await service.loginUser(
      AuthSource.TWITCH,
      'twitch-4',
      'owner',
      {}
    );

    expect(user).toBe(existingUser);
    expect(userRepository.save).not.toHaveBeenCalled();
  });
});
