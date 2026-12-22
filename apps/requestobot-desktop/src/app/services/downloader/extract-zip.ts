import * as fs from 'fs';
import * as path from 'path';
import * as yauzl from 'yauzl';

const SYMLINK_MODE = 0o120000;
const FILE_TYPE_MASK = 0o170000;

function isPathInside(parentDir: string, candidatePath: string): boolean {
  const relative = path.relative(parentDir, candidatePath);
  return (
    relative === '' ||
    (!relative.startsWith('..') && !path.isAbsolute(relative))
  );
}

function isSymlinkEntry(entry: yauzl.Entry): boolean {
  const unixMode = (entry.externalFileAttributes >> 16) & 0xffff;
  return (unixMode & FILE_TYPE_MASK) === SYMLINK_MODE;
}

function resolveEntryPath(destDir: string, fileName: string): string {
  const invalidReason = yauzl.validateFileName(fileName);
  if (invalidReason) {
    throw new Error(`Rejected zip entry "${fileName}": ${invalidReason}`);
  }

  const destinationRoot = path.resolve(destDir);
  const destinationPath = path.resolve(destinationRoot, fileName);
  if (!isPathInside(destinationRoot, destinationPath)) {
    throw new Error(`Rejected zip entry outside destination: ${fileName}`);
  }

  return destinationPath;
}

export function extractZip(zipPath: string, destDir: string): Promise<void> {
  return new Promise((resolve, reject) => {
    fs.mkdirSync(destDir, { recursive: true });

    yauzl.open(
      zipPath,
      { lazyEntries: true, strictFileNames: true },
      (err, zipFile) => {
        if (err || !zipFile) {
          reject(err ?? new Error(`Failed to open zip file: ${zipPath}`));
          return;
        }

        const fail = (error: Error) => {
          zipFile.close();
          reject(error);
        };

        zipFile.on('error', fail);
        zipFile.on('end', () => resolve());
        zipFile.on('entry', (entry: yauzl.Entry) => {
          try {
            if (entry.isEncrypted()) {
              throw new Error(`Rejected encrypted zip entry: ${entry.fileName}`);
            }
            if (isSymlinkEntry(entry)) {
              throw new Error(`Rejected symlink zip entry: ${entry.fileName}`);
            }

            const destinationPath = resolveEntryPath(destDir, entry.fileName);
            if (entry.fileName.endsWith('/')) {
              fs.mkdirSync(destinationPath, { recursive: true });
              zipFile.readEntry();
              return;
            }

            fs.mkdirSync(path.dirname(destinationPath), { recursive: true });
            zipFile.openReadStream(entry, (streamErr, readStream) => {
              if (streamErr || !readStream) {
                fail(
                  streamErr ??
                    new Error(`Failed to read zip entry: ${entry.fileName}`)
                );
                return;
              }

              const writer = fs.createWriteStream(destinationPath);
              readStream.on('error', fail);
              writer.on('error', fail);
              writer.on('finish', () => zipFile.readEntry());
              readStream.pipe(writer);
            });
          } catch (error) {
            fail(error instanceof Error ? error : new Error(String(error)));
          }
        });

        zipFile.readEntry();
      }
    );
  });
}
