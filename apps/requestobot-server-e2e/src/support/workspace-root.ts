import fs from 'fs';
import path from 'path';

export function getWorkspaceRoot(startDir = process.cwd()): string {
  let dir = startDir;

  while (true) {
    if (fs.existsSync(path.join(dir, 'nx.json'))) {
      return dir;
    }

    const parent = path.dirname(dir);
    if (parent === dir) {
      throw new Error(`Unable to find workspace root from ${startDir}`);
    }
    dir = parent;
  }
}
