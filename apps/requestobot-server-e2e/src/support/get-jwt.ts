import { execSync } from 'child_process';

export const getJwt = (
  channelName: string,
  twitchUserId?: string
): string => {
  if (!twitchUserId) {
    // make up a random one
    twitchUserId = channelName;
  }

  return execSync(
    `node dist/apps/requestobot-server/main.js generate-jwt "${twitchUserId}" ${channelName}`
  )
    .toString()
    .trim();
};
