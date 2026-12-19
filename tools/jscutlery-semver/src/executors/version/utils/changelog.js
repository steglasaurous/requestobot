"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.defaultHeader = void 0;
exports.getChangelogPath = getChangelogPath;
exports.updateChangelog = updateChangelog;
exports.insertChangelogDependencyUpdates = insertChangelogDependencyUpdates;
exports.calculateChangelogChanges = calculateChangelogChanges;
exports._calculateDependencyUpdates = _calculateDependencyUpdates;
const tslib_1 = require("tslib");
const path_1 = require("path");
const write_changelog_1 = require("./write-changelog");
const diff_1 = require("./diff");
const filesystem_1 = require("./filesystem");
exports.defaultHeader = `# Changelog

This file was generated using [@jscutlery/semver](https://github.com/jscutlery/semver).
`;
/* istanbul ignore next */
function getChangelogPath(projectRoot) {
    return (0, path_1.resolve)(projectRoot, 'CHANGELOG.md');
}
/* istanbul ignore next */
function updateChangelog(_a) {
    return tslib_1.__awaiter(this, arguments, void 0, function* ({ projectRoot, dryRun, preset, newVersion, changelogHeader, tagPrefix, commitParserOptions, }) {
        const changelogPath = getChangelogPath(projectRoot);
        yield (0, write_changelog_1.default)({
            changelogHeader,
            changelogPath,
            dryRun,
            projectRoot,
            preset,
            tagPrefix,
            commitParserOptions,
        }, newVersion);
        return changelogPath;
    });
}
/* istanbul ignore next */
function insertChangelogDependencyUpdates(_a) {
    return tslib_1.__awaiter(this, arguments, void 0, function* ({ changelogPath, version, dryRun, dependencyUpdates, }) {
        const skipDependencyUpdates = !dependencyUpdates.length || dryRun;
        if (skipDependencyUpdates) {
            return changelogPath;
        }
        const changelog = _calculateDependencyUpdates({
            changelog: yield (0, filesystem_1.readFile)(changelogPath),
            version,
            dependencyUpdates,
        });
        yield (0, filesystem_1.writeFile)(changelogPath, changelog);
        return changelogPath;
    });
}
/* istanbul ignore next */
function calculateChangelogChanges(_a) {
    return tslib_1.__awaiter(this, arguments, void 0, function* ({ changelogPath, changelogHeader, run, }) {
        const input = yield (0, filesystem_1.readFileIfExists)(changelogPath, changelogHeader);
        const result = yield run();
        const output = yield (0, filesystem_1.readFileIfExists)(changelogPath, changelogHeader);
        return { result, notes: (0, diff_1.diff)(input, output) };
    });
}
/* istanbul ignore next */
function _calculateDependencyUpdates({ changelog, version, dependencyUpdates, }) {
    const match = changelog.match(new RegExp(`##? \\[?${version}\\]? ?\\(.*\\)`));
    if (match && match.index !== undefined) {
        const dependencyNames = dependencyUpdates.reduce((acc, ver) => {
            if (ver.type === 'dependency') {
                acc.push(`* \`${ver.dependencyName}\` updated to version \`${ver.version}\``);
            }
            return acc;
        }, []);
        const headerEnd = match.index + match[0].length;
        const rest = changelog.substring(headerEnd).replace(/^\n+/, '');
        changelog =
            `${changelog.substring(0, headerEnd)}` +
                `\n\n### Dependency Updates\n\n${dependencyNames.join('\n')}\n\n` +
                rest;
    }
    return changelog;
}
//# sourceMappingURL=changelog.js.map