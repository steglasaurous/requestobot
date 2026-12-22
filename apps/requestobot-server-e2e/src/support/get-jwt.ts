import { execSync } from 'child_process';
import { getWorkspaceRoot } from './workspace-root';

const jwtPattern = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

export const getJwt = (channelName: string, twitchUserId?: string): string => {
  if (!twitchUserId) {
    // make up a random one
    twitchUserId = channelName;
  }

  const output = execSync(
    `node dist/apps/requestobot-server/main.js generate-jwt "${twitchUserId}" ${channelName}`,
    { cwd: getWorkspaceRoot() }
  ).toString();

  const token = output
    .split('\n')
    .map((line) => line.trim())
    .reverse()
    .find((line) => jwtPattern.test(line));

  if (!token) {
    throw new Error(`generate-jwt did not return a JWT:\n${output}`);
  }

  return token;
};
