/* eslint-disable */

import { execSync } from 'child_process';
import { getWorkspaceRoot } from './workspace-root';

module.exports = async function () {
  console.log('Stopping requestobot server');
  if (globalThis.serverInstance) {
    globalThis.serverInstance.kill('SIGTERM');
  }

  console.log('Stopping test chat server');
  if (globalThis.testChatServer) {
    await globalThis.testChatServer.stop();
  }

  console.log('Stopping database server');
  console.log(
    execSync(
      'docker compose -f docker-compose.yml -f docker-compose.e2e.yml down',
      { cwd: getWorkspaceRoot() }
    ).toString()
  );
};
