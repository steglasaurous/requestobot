"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = runExecutor;
const tslib_1 = require("tslib");
const devkit_1 = require("@nx/devkit");
const exec_1 = require("../common/exec");
function runExecutor(_a) {
    return tslib_1.__awaiter(this, arguments, void 0, function* ({ tag, ref, assets, description, milestones, name, releasedAt, }) {
        try {
            yield (0, exec_1.exec)('release-cli', [
                'create',
                ...['--tag-name', tag],
                ...(name ? ['--name', name] : []),
                ...(description ? ['--description', description] : []),
                ...(milestones
                    ? milestones.map((milestone) => ['--milestone', milestone]).flat()
                    : []),
                ...(releasedAt ? ['--released-at', releasedAt] : []),
                ...(ref ? ['--ref', ref] : []),
                ...(assets
                    ? assets
                        .map((asset) => [
                        '--assets-link',
                        `{"name": "${asset.name}", "url": "${asset.url}"}`,
                    ])
                        .flat()
                    : []),
            ]);
            return { success: true };
        }
        catch (response) {
            devkit_1.logger.error(response);
            return { success: false };
        }
    });
}
//# sourceMappingURL=executor.js.map