import { Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Channel } from '../entities/channel.entity';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Channel)
    private channelRepository: Repository<Channel>
  ) {}

  async loginTwitchUser(
    twitchUserId: string,
    twitchLogin: string
  ): Promise<User> {
    const existingUser = await this.userRepository.findOne({
      where: { twitchUserId },
    });
    if (existingUser) {
      await this.updateUsernameIfAvailable(existingUser, twitchLogin);
      await this.claimUnownedChannels(existingUser);
      return existingUser;
    }

    // Identify users by Twitch ID only. Do not attach a new login to an
    // existing account just because the usernames match.
    const username = await this.resolveAvailableUsername(
      twitchLogin,
      twitchUserId
    );
    const newUser = new User();
    newUser.username = username;
    newUser.displayName = twitchLogin;
    newUser.twitchUserId = twitchUserId;
    const user = await this.userRepository.save(newUser);

    await this.claimUnownedChannels(user);
    return user;
  }

  getUser(userId: number): Promise<User> {
    return this.userRepository.findOne({ where: { id: userId } });
  }

  async getUserByTwitchUserId(twitchUserId: string): Promise<User | null> {
    if (!twitchUserId) {
      return null;
    }

    return this.userRepository.findOne({
      where: { twitchUserId },
    });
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
    twitchUserId: string
  ): Promise<string> {
    const existingUser = await this.userRepository.findOne({
      where: { username: desiredUsername },
    });
    if (!existingUser) {
      return desiredUsername;
    }

    return `${desiredUsername}_${twitchUserId}`;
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
