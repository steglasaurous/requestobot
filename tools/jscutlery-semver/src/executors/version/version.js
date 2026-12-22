"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.versionWorkspace = versionWorkspace;
exports.versionProject = versionProject;
exports._generateChangelogs = _generateChangelogs;
const tslib_1 = require("tslib");
const changelog_1 = require("./utils/changelog");
const commit_1 = require("./utils/commit");
const git_1 = require("./utils/git");
const logger_1 = require("./utils/logger");
const project_1 = require("./utils/project");
const workspace_1 = require("./utils/workspace");
function versionWorkspace(_a) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        var { skipRootChangelog, commitMessage, newVersion, dryRun, noVerify, tagSign, projectName, tag, skipCommit, skipStage, projectRoot } = _a, options = tslib_1.__rest(_a, ["skipRootChangelog", "commitMessage", "newVersion", "dryRun", "noVerify", "tagSign", "projectName", "tag", "skipCommit", "skipStage", "projectRoot"]);
        const projectRoots = (0, workspace_1.getProjectRoots)(options.workspaceRoot, options.workspace);
        const [changelogPaths, packageJsonPaths] = yield Promise.all([
            _generateChangelogs(Object.assign({ projectRoots,
                skipRootChangelog,
                commitMessage,
                newVersion,
                dryRun,
                noVerify,
                tagSign,
                projectName,
                skipCommit,
                skipStage,
                tag }, options)),
            Promise.all(projectRoots.map((projectRoot) => (0, project_1.updatePackageJson)({
                projectRoot,
                newVersion,
                projectName,
                dryRun,
            }))).then((paths) => paths.filter(isNotNull)),
        ]);
        const paths = [...changelogPaths, ...packageJsonPaths];
        yield (0, git_1.addToStage)({
            paths,
            dryRun,
            skipStage,
        });
        yield (0, commit_1.commit)({
            skipCommit,
            dryRun,
            noVerify,
            commitMessage,
            projectName,
        });
        const commitHash = yield (0, git_1.getLastCommitHash)({ projectRoot });
        return (0, git_1.createTag)({
            dryRun,
            tag,
            commitHash,
            commitMessage,
            projectName,
            tagSign,
        });
    });
}
function versionProject(_a) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        var { workspaceRoot, projectRoot, newVersion, dryRun, commitMessage, noVerify, tagPrefix, tagSign, projectName, skipCommit, skipStage, tag } = _a, options = tslib_1.__rest(_a, ["workspaceRoot", "projectRoot", "newVersion", "dryRun", "commitMessage", "noVerify", "tagPrefix", "tagSign", "projectName", "skipCommit", "skipStage", "tag"]);
        const changelogPaths = yield _generateChangelogs(Object.assign({ projectName, projectRoots: [projectRoot], skipRootChangelog: true, workspaceRoot,
            newVersion,
            commitMessage,
            dryRun,
            skipCommit,
            skipStage,
            noVerify,
            tagPrefix,
            tag,
            tagSign }, options));
        /* If --skipProjectChangelog is passed `changelogPaths` has length 0, otherwise it has 1 single entry. */
        if (changelogPaths.length === 1) {
            const changelogPath = yield (0, changelog_1.insertChangelogDependencyUpdates)({
                changelogPath: changelogPaths[0],
                version: newVersion,
                dryRun,
                dependencyUpdates: options.dependencyUpdates,
            });
            yield (0, git_1.addToStage)({ paths: [changelogPath], dryRun, skipStage });
        }
        const packageFile = yield (0, project_1.updatePackageJson)({
            newVersion,
            projectRoot,
            projectName,
            dryRun,
        });
        if (packageFile !== null) {
            yield (0, git_1.addToStage)({
                paths: [packageFile],
                dryRun,
                skipStage,
            });
        }
        yield (0, commit_1.commit)({
            skipCommit,
            dryRun,
            noVerify,
            commitMessage,
            projectName,
        });
        const commitHash = yield (0, git_1.getLastCommitHash)({ projectRoot });
        return (0, git_1.createTag)({
            dryRun,
            tag,
            commitHash,
            commitMessage,
            projectName,
            tagSign,
        });
    });
}
/* istanbul ignore next */
function _generateChangelogs(_a) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        var { projectRoots, workspaceRoot, skipRootChangelog, skipProjectChangelog, projectName } = _a, options = tslib_1.__rest(_a, ["projectRoots", "workspaceRoot", "skipRootChangelog", "skipProjectChangelog", "projectName"]);
        const changelogRoots = projectRoots
            .filter((projectRoot) => !(skipProjectChangelog && projectRoot !== workspaceRoot))
            .filter((projectRoot) => !(skipRootChangelog && projectRoot === workspaceRoot));
        if (changelogRoots.length === 0) {
            return [];
        }
        return Promise.all(changelogRoots.map((projectRoot) => (0, changelog_1.updateChangelog)(Object.assign({ projectRoot }, options)).then((changelogPath) => {
            (0, logger_1.logStep)({
                step: 'changelog_success',
                message: `Generated CHANGELOG.md.`,
                projectName,
            });
            return changelogPath;
        })));
    });
}
function isNotNull(path) {
    return path !== null;
}
//# sourceMappingURL=version.js.map