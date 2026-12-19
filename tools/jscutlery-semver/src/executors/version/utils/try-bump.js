"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProjectVersion = getProjectVersion;
exports.tryBump = tryBump;
exports._semverBump = _semverBump;
exports._manualBump = _manualBump;
exports._getDependencyVersions = _getDependencyVersions;
exports._isNewVersion = _isNewVersion;
exports._isInitialVersion = _isInitialVersion;
const tslib_1 = require("tslib");
const conventional_commits_parser_1 = require("conventional-commits-parser");
const conventionalRecommendedBump = require("conventional-recommended-bump");
const semver = require("semver");
const get_last_version_1 = require("./get-last-version");
const get_project_dependencies_1 = require("./get-project-dependencies");
const git_1 = require("./git");
const logger_1 = require("./logger");
const tag_1 = require("./tag");
const initialVersion = '0.0.0';
function getProjectVersion(_a) {
    return tslib_1.__awaiter(this, arguments, void 0, function* ({ tagPrefix, projectRoot, releaseType, since, projectName, preid, }) {
        let lastVersion;
        try {
            lastVersion = yield (0, get_last_version_1.getLastVersion)({
                tagPrefix,
                preid,
                releaseType,
            });
        }
        catch (_b) {
            (0, logger_1.logStep)({
                step: 'warning',
                level: 'warn',
                message: `No previous version tag found, fallback to version 0.0.0.
        New version will be calculated based on all changes since first commit.
        If your project is already versioned, please tag the latest release commit with ${tagPrefix}x.y.z and run this command again.`,
                projectName,
            });
            lastVersion = initialVersion;
        }
        /** If lastVersion equals 0.0.0 it means no tag exist,
         * then get the first commit ref to compute the initial version. */
        const lastVersionGitRef = _isInitialVersion({ lastVersion })
            ? yield (0, git_1.getFirstCommitRef)()
            : (0, tag_1.formatTag)({ tagPrefix, version: lastVersion });
        const commits = yield (0, git_1.getCommits)({
            projectRoot,
            since: since !== null && since !== void 0 ? since : lastVersionGitRef,
        });
        return { lastVersion, commits, lastVersionGitRef };
    });
}
/**
 * Return new version or null if nothing changed.
 */
function tryBump(_a) {
    return tslib_1.__awaiter(this, arguments, void 0, function* ({ commitParserOptions, preset, projectRoot, tagPrefix, dependencyRoots = [], releaseType, preid, versionTagPrefix, syncVersions, allowEmptyRelease, skipCommitTypes, projectName, workspace, visitedProjects = [], }) {
        const { lastVersion, commits, lastVersionGitRef } = yield getProjectVersion({
            tagPrefix,
            projectRoot,
            releaseType,
            projectName,
            preid,
        });
        if (releaseType && releaseType !== 'prerelease') {
            const version = yield _manualBump({
                since: lastVersion,
                releaseType,
                preid,
            });
            return version
                ? {
                    version,
                    previousVersion: lastVersion,
                    dependencyUpdates: [],
                }
                : null;
        }
        const [projectVersion, dependencyVersions] = yield Promise.all([
            _semverBump({
                since: lastVersion,
                preset,
                projectRoot,
                tagPrefix,
                releaseType,
                preid,
                commitParserOptions,
            }).then((version) => ({ type: 'project', version })),
            _getDependencyVersions({
                commitParserOptions,
                lastVersionGitRef,
                dependencyRoots,
                preset,
                releaseType,
                versionTagPrefix,
                skipCommitTypes,
                syncVersions,
                projectName,
                preid,
                workspace,
                visitedProjects: [...visitedProjects, projectName],
            }),
        ]);
        const dependencyUpdates = dependencyVersions.filter(_isNewVersion);
        const newVersion = {
            version: projectVersion.version || lastVersion,
            previousVersion: lastVersion,
            dependencyUpdates,
        };
        /* bump patch version if dependency updates are available */
        if (projectVersion.version === null && dependencyUpdates.length) {
            const version = yield _manualBump({
                since: lastVersion,
                releaseType: 'patch',
                preid: preid,
            });
            return version
                ? Object.assign(Object.assign({}, newVersion), { version: version || lastVersion, previousVersion: lastVersion }) : null;
        }
        const filteredCommits = commits.filter((commit) => shouldCommitBeCalculated({
            commit,
            commitParserOptions,
            skipCommitTypes,
        }));
        /* No commits since last release & no dependency updates so don't bump if the `releastAtLeast` flag is not present. */
        if (!dependencyUpdates.length &&
            !filteredCommits.length &&
            !allowEmptyRelease) {
            return null;
        }
        return newVersion;
    });
}
/* istanbul ignore next */
function _semverBump(_a) {
    return tslib_1.__awaiter(this, arguments, void 0, function* ({ since, preset, projectRoot, tagPrefix, releaseType, preid, commitParserOptions, }) {
        var _b, _c;
        const recommended = yield conventionalRecommendedBump(Object.assign({ path: projectRoot, tagPrefix }, (typeof preset === 'string'
            ? { preset }
            : { preset: (_b = preset.name) !== null && _b !== void 0 ? _b : 'conventionalcommits', config: preset })), commitParserOptions);
        let recommendedReleaseType = recommended.releaseType;
        if (recommendedReleaseType && releaseType === 'prerelease') {
            recommendedReleaseType =
                ((_c = semver.parse(since)) === null || _c === void 0 ? void 0 : _c.prerelease.length) === 0
                    ? `pre${recommendedReleaseType}`
                    : releaseType;
        }
        return recommendedReleaseType
            ? semver.inc(since, recommendedReleaseType, preid)
            : null;
    });
}
/* istanbul ignore next */
function _manualBump(_a) {
    return tslib_1.__awaiter(this, arguments, void 0, function* ({ since, releaseType, preid, }) {
        const semverArgs = [
            since,
            releaseType,
            ...(preid ? [preid] : []),
        ];
        return semver.inc(...semverArgs);
    });
}
function shouldCommitBeCalculated({ commit, commitParserOptions, skipCommitTypes, }) {
    const { type } = (0, conventional_commits_parser_1.sync)(commit, commitParserOptions !== null && commitParserOptions !== void 0 ? commitParserOptions : {});
    const shouldSkip = skipCommitTypes.some((typeToSkip) => typeToSkip === type);
    return !shouldSkip;
}
function _getDependencyVersions(_a) {
    return tslib_1.__awaiter(this, arguments, void 0, function* ({ commitParserOptions, preset, dependencyRoots, releaseType, versionTagPrefix, syncVersions, lastVersionGitRef, skipCommitTypes, projectName, preid, workspace, visitedProjects, }) {
        if (dependencyRoots.length === 0) {
            return [];
        }
        return Promise.all(dependencyRoots.map((_a) => tslib_1.__awaiter(this, [_a], void 0, function* ({ path: projectRoot, name: dependencyName, options: dependencyOptions, }) {
            const dependencyVersionTagPrefix = dependencyOptions === null || dependencyOptions === void 0 ? void 0 : dependencyOptions.tagPrefix;
            /* Get dependency version changes since last project version */
            const tagPrefix = (0, tag_1.formatTagPrefix)({
                versionTagPrefix: dependencyVersionTagPrefix || versionTagPrefix,
                projectName: dependencyName,
                syncVersions,
            });
            const { lastVersion: dependencyLastVersion, commits } = yield getProjectVersion({
                tagPrefix,
                projectRoot,
                releaseType,
                since: lastVersionGitRef,
                projectName: dependencyName,
                preid,
            });
            const filteredCommits = commits.filter((commit) => shouldCommitBeCalculated({
                commit,
                commitParserOptions,
                skipCommitTypes,
            }));
            if (filteredCommits.length === 0) {
                return getDependencyVersionFromTrackedDependencies({
                    dependencyName,
                    dependencyLastVersion,
                    projectRoot,
                    preset,
                    tagPrefix,
                    releaseType,
                    preid,
                    versionTagPrefix,
                    syncVersions,
                    skipCommitTypes,
                    commitParserOptions,
                    workspace,
                    visitedProjects,
                });
            }
            /* Dependency has changes but has no tagged version */
            if (_isInitialVersion({ lastVersion: dependencyLastVersion })) {
                const version = yield _semverBump({
                    since: dependencyLastVersion,
                    preset,
                    projectRoot,
                    tagPrefix,
                    commitParserOptions,
                });
                return {
                    type: 'dependency',
                    version,
                    dependencyName: dependencyName,
                };
            }
            /* Return the changed version of dependency since last commit within project */
            return {
                type: 'dependency',
                version: dependencyLastVersion,
                dependencyName: dependencyName,
            };
        })));
    });
}
function getDependencyVersionFromTrackedDependencies(_a) {
    return tslib_1.__awaiter(this, arguments, void 0, function* ({ dependencyName, dependencyLastVersion, projectRoot, preset, tagPrefix, releaseType, preid, versionTagPrefix, syncVersions, skipCommitTypes, commitParserOptions, workspace, visitedProjects, }) {
        if (workspace == null || visitedProjects.includes(dependencyName)) {
            return {
                type: 'dependency',
                version: null,
                dependencyName,
            };
        }
        try {
            const dependencyRoots = (0, get_project_dependencies_1.getDependencyRootsFromProjectNames)(yield (0, get_project_dependencies_1.getProjectDependencies)(dependencyName), workspace);
            const newVersion = yield tryBump({
                commitParserOptions,
                preset,
                projectRoot,
                tagPrefix,
                dependencyRoots,
                releaseType,
                preid,
                versionTagPrefix,
                syncVersions,
                skipCommitTypes,
                projectName: dependencyName,
                workspace,
                visitedProjects,
            });
            const version = newVersion != null && semver.gt(newVersion.version, dependencyLastVersion)
                ? newVersion.version
                : null;
            return {
                type: 'dependency',
                version,
                dependencyName,
            };
        }
        catch (_b) {
            return {
                type: 'dependency',
                version: null,
                dependencyName,
            };
        }
    });
}
function _isNewVersion(version) {
    return version.version !== null && version.version !== initialVersion;
}
function _isInitialVersion({ lastVersion, }) {
    return lastVersion === initialVersion;
}
//# sourceMappingURL=try-bump.js.map