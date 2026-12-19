import { Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import {
  AuthSource,
  UserAuthSource,
} from '../entities/user-auth-source.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Channel } from '../entities/channel.entity';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(UserAuthSource)
    private userAuthSource: Repository<UserAuthSource>,
    @InjectRepository(Channel)
    private channelRepository: Repository<Channel>
  ) {}

  async loginUser(
    authSource: AuthSource,
    authSourceUserId: string,
    authSourceUsername: string,
    profileData: any
  ): Promise<User> {
    const existingUserAuthSource = await this.userAuthSource.findOne({
      where: { authSource: authSource, authSourceUserId: authSourceUserId },
    });
    if (existingUserAuthSource) {
      const user = existingUserAuthSource.user;
      if (existingUserAuthSource.authSourceProfileData != profileData) {
        existingUserAuthSource.authSourceProfileData = profileData;
        await this.userAuthSource.save(existingUserAuthSource);
      }

      await this.updateUsernameIfAvailable(user, authSourceUsername);
      await this.claimUnownedChannels(user);
      return user;
    }

    // Identify users by auth source ID only. Do not attach a new login to an
    // existing account just because the usernames match.
    const username = await this.resolveAvailableUsername(
      authSourceUsername,
      authSourceUserId
    );
    const newUser = new User();
    newUser.username = username;
    newUser.displayName = authSourceUsername;
    const user = await this.userRepository.save(newUser);

    const newUserAuthSource = new UserAuthSource();
    newUserAuthSource.user = user;
    newUserAuthSource.authSource = authSource;
    newUserAuthSource.authSourceUserId = authSourceUserId;
    newUserAuthSource.authSourceProfileData = profileData;
    await this.userAuthSource.save(newUserAuthSource);

    await this.claimUnownedChannels(user);
    return user;
  }

  getUser(userId: number): Promise<User> {
    return this.userRepository.findOne({ where: { id: userId } });
  }

  async getUserByAuthSourceUserId(
    authSourceUserId: string
  ): Promise<User | null> {
    if (!authSourceUserId) {
      return null;
    }

    const userAuthSource = await this.userAuthSource.findOne({
      where: { authSourceUserId: authSourceUserId },
    });
    return userAuthSource?.user ?? null;
  }

  private async updateUsernameIfAvailable(
    user: User,
    desiredUsername: string
  ): Promise<void> {
    if (!desiredUsername || user.username === desiredUsername) {
      if (user.displayName !== desiredUsername && desiredUsername) {
        user.displayName = desiredUsername;
        await this.userRepository.save(user);
      }
      return;
    }

    const usernameOwner = await this.userRepository.findOne({
      where: { username: desiredUsername },
    });
    if (usernameOwner && usernameOwner.id !== user.id) {
      return;
    }

    const previousUsername = user.username;
    user.username = desiredUsername;
    user.displayName = desiredUsername;
    await this.userRepository.save(user);

    await this.channelRepository.update(
      { ownerUserId: user.id, channelName: previousUsername },
      { channelName: desiredUsername }
    );
  }

  private async resolveAvailableUsername(
    desiredUsername: string,
    authSourceUserId: string
  ): Promise<string> {
    const existingUser = await this.userRepository.findOne({
      where: { username: desiredUsername },
    });
    if (!existingUser) {
      return desiredUsername;
    }

    return `${desiredUsername}_${authSourceUserId}`;
  }

  private async claimUnownedChannels(user: User): Promise<void> {
    const channelNames = Array.from(
      new Set([user.username, user.displayName].filter(Boolean))
    );

    await this.channelRepository
      .createQueryBuilder()
      .update(Channel)
      .set({ ownerUserId: user.id })
      .where('"channelName" IN (:...channelNames)', { channelNames })
      .andWhere('"ownerUserId" IS NULL')
      .execute();
  }
}
