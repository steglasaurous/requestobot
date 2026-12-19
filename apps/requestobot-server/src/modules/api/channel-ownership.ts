import { UnauthorizedException } from '@nestjs/common';
import { Channel } from '../data-store/entities/channel.entity';
import { UserJwt } from '../auth/models/user-jwt';

export function getAuthenticatedUserId(user: UserJwt | undefined): number | null {
  if (!user || user.sub === undefined || user.sub === null) {
    return null;
  }

  const userId = Number(user.sub);
  return Number.isFinite(userId) ? userId : null;
}

export function isChannelOwner(
  channel: Channel | null | undefined,
  user: UserJwt | undefined
): boolean {
  const userId = getAuthenticatedUserId(user);
  return !!channel && userId !== null && channel.ownerUserId === userId;
}

export function assertChannelOwner(
  channel: Channel | null | undefined,
  user: UserJwt | undefined
): void {
  if (!isChannelOwner(channel, user)) {
    throw new UnauthorizedException('You are not the owner of this channel.');
  }
}
