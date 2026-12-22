import { UnauthorizedException } from '@nestjs/common';
import { Channel } from '../data-store/entities/channel.entity';
import {
  assertChannelOwner,
  isChannelOwner,
} from './channel-ownership';
import { UserJwt } from '../auth/models/user-jwt';

describe('channel-ownership', () => {
  const channel = new Channel();
  channel.ownerUserId = 7;

  const owner: UserJwt = {
    username: 'owner',
    displayName: 'owner',
    sub: 7,
  };

  it('authorizes the channel owner by JWT subject', () => {
    expect(isChannelOwner(channel, owner)).toBe(true);
  });

  it('denies users whose subject does not match ownerUserId', () => {
    expect(
      isChannelOwner(channel, { ...owner, username: 'owner', sub: 8 })
    ).toBe(false);
  });

  it('denies ownership when ownerUserId is missing', () => {
    const unowned = new Channel();
    expect(isChannelOwner(unowned, owner)).toBe(false);
  });

  it('throws when asserting a non-owner', () => {
    expect(() =>
      assertChannelOwner(channel, { ...owner, sub: 99 })
    ).toThrow(UnauthorizedException);
  });
});
