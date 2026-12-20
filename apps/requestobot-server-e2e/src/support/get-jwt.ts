import { execSync } from 'child_process';
import { getWorkspaceRoot } from './workspace-root';

export const getJwt = (
  channelName: string,
  twitchUserId?: string
): string => {
  if (!twitchUserId) {
    // make up a random one
    twitchUserId = channelName;
  }

  return execSync(
    `node dist/apps/requestobot-server/main.js generate-jwt "${twitchUserId}" ${channelName}`,
    { cwd: getWorkspaceRoot() }
  )
    .toString()
    .trim();
};
