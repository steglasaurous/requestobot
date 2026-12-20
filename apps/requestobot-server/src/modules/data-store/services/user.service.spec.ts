import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UserService } from './user.service';
import { User } from '../entities/user.entity';
import { Channel } from '../entities/channel.entity';

describe('UserService', () => {
  let service: UserService;
  const userRepository = {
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
        { provide: getRepositoryToken(Channel), useValue: channelRepository },
      ],
    }).compile();

    service = module.get(UserService);
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  it('does not attach a new Twitch login to an existing user with the same username', async () => {
    userRepository.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce({
      id: 1,
      username: 'same-name',
    });
    userRepository.save.mockImplementation(async (user) => ({
      ...user,
      id: 2,
    }));

    const user = await service.loginTwitchUser('twitch-2', 'same-name');

    expect(user.username).toBe('same-name_twitch-2');
    expect(user.twitchUserId).toBe('twitch-2');
    expect(userRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        twitchUserId: 'twitch-2',
        username: 'same-name_twitch-2',
      }),
    );
  });

  it('returns the existing user for a known Twitch id', async () => {
    const existingUser = {
      id: 4,
      username: 'owner',
      displayName: 'owner',
      twitchUserId: 'twitch-4',
    };
    userRepository.findOne.mockResolvedValue(existingUser);
    userRepository.save.mockResolvedValue(existingUser);

    const user = await service.loginTwitchUser('twitch-4', 'owner');

    expect(user).toBe(existingUser);
    expect(userRepository.save).not.toHaveBeenCalled();
  });

  it('creates a new user for an unknown Twitch id', async () => {
    userRepository.findOne.mockResolvedValue(null);
    userRepository.save.mockImplementation(async (user) => ({
      ...user,
      id: 8,
    }));

    const user = await service.loginTwitchUser('twitch-8', 'new-streamer');

    expect(user.username).toBe('new-streamer');
    expect(user.twitchUserId).toBe('twitch-8');
    expect(userRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        twitchUserId: 'twitch-8',
        username: 'new-streamer',
        displayName: 'new-streamer',
      }),
    );
  });

  it('looks up a user by Twitch id', async () => {
    const existingUser = { id: 4, twitchUserId: 'twitch-4' };
    userRepository.findOne.mockResolvedValue(existingUser);

    await expect(service.getUserByTwitchUserId('twitch-4')).resolves.toBe(
      existingUser,
    );
    expect(userRepository.findOne).toHaveBeenCalledWith({
      where: { twitchUserId: 'twitch-4' },
    });
  });
});
