"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createConventionalCommitStream = createConventionalCommitStream;
const path = require("node:path");
const conventionalChangelog = require("conventional-changelog");
/* istanbul ignore next */
function createConventionalCommitStream(config, newVersion) {
    return conventionalChangelog(Object.assign(Object.assign({}, resolvePresetOptions(config)), { tagPrefix: config.tagPrefix, pkg: {
            path: path.join(config.projectRoot, 'package.json'),
        } }), { version: newVersion }, 
    /// @ts-expect-error - Partially typed API
    { path: config.projectRoot }, config.commitParserOptions);
}
function resolvePresetOptions(config) {
    var _a;
    if (typeof config.preset === 'string') {
        return { preset: config.preset };
    }
    if (!config.preset.name) {
        return { config: config.preset };
    }
    return {
        preset: (_a = config.preset.name) !== null && _a !== void 0 ? _a : 'conventionalcommits',
        config: config.preset,
    };
}
//# sourceMappingURL=conventional-commit.js.map