"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCommits = getCommits;
exports.getLastCommitHash = getLastCommitHash;
exports.tryPush = tryPush;
exports.addToStage = addToStage;
exports.getFirstCommitRef = getFirstCommitRef;
exports.createTag = createTag;
const tslib_1 = require("tslib");
const gitRawCommits = require("git-raw-commits");
const exec_1 = require("../../common/exec");
const logger_1 = require("./logger");
/**
 * Return the list of commit bodies since `since` commit.
 */
function getCommits({ projectRoot, since, }) {
    return getFormattedCommits({
        since,
        projectRoot,
        ignoreMergeCommits: true,
        format: '%B',
    });
}
/**
 * Return hash of last commit of a project
 */
function getLastCommitHash(_a) {
    return tslib_1.__awaiter(this, arguments, void 0, function* ({ projectRoot, }) {
        const [commit] = yield getFormattedCommits({
            projectRoot,
            ignoreMergeCommits: false,
            format: '%H',
        });
        return commit.trim();
    });
}
function getFormattedCommits({ projectRoot, format, ignoreMergeCommits, since = '', }) {
    return new Promise((resolve, reject) => {
        const params = {
            from: since,
            format,
            path: projectRoot,
            'full-history': true,
        };
        if (ignoreMergeCommits) {
            params['no-merges'] = ignoreMergeCommits;
        }
        const commits = [];
        gitRawCommits(params)
            .on('data', (data) => commits.push(data.toString()))
            .on('error', (error) => reject(error))
            .on('close', () => resolve(commits))
            .on('finish', () => resolve(commits));
    });
}
function tryPush(_a) {
    return tslib_1.__awaiter(this, arguments, void 0, function* ({ remote, branch, noVerify, enforceAtomicPush, projectName, tag, }) {
        if (remote == null || branch == null) {
            throw new Error('Missing option --remote or --branch, see: https://github.com/jscutlery/semver#configure.');
        }
        const gitPushOptions = [...(noVerify ? ['--no-verify'] : [])];
        let result;
        try {
            result = yield (0, exec_1.exec)('git', [
                'push',
                ...gitPushOptions,
                '--atomic',
                remote,
                branch,
                tag,
            ]);
        }
        catch (error) {
            if (!enforceAtomicPush && /atomic/.test(error)) {
                (0, logger_1.logStep)({
                    step: 'warning',
                    level: 'warn',
                    message: 'Git push --atomic failed, attempting non-atomic push.',
                    projectName,
                });
                result = yield (0, exec_1.exec)('git', [
                    'push',
                    ...gitPushOptions,
                    remote,
                    branch,
                    tag,
                ]);
            }
            else {
                throw error;
            }
        }
        (0, logger_1.logStep)({
            step: 'push_success',
            message: `Pushed to "${remote}" "${branch}".`,
            projectName,
        });
        return result;
    });
}
function addToStage(_a) {
    return tslib_1.__awaiter(this, arguments, void 0, function* ({ paths, dryRun, skipStage, }) {
        if (paths.length === 0) {
            return;
        }
        else if (skipStage) {
            // skip stage and return like this to ensure the chain will continue.
            return;
        }
        const gitAddOptions = [...(dryRun ? ['--dry-run'] : []), ...paths];
        yield (0, exec_1.exec)('git', ['add', ...gitAddOptions]);
    });
}
function getFirstCommitRef() {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        var _a;
        const output = yield (0, exec_1.exec)('git', ['rev-list', '--max-parents=0', 'HEAD']);
        return ((_a = output
            .split('\n')
            .map((c) => c.trim())
            .filter(Boolean)
            .pop()) !== null && _a !== void 0 ? _a : '');
    });
}
function createTag(_a) {
    return tslib_1.__awaiter(this, arguments, void 0, function* ({ dryRun, tag, commitHash, commitMessage, projectName, tagSign, }) {
        if (dryRun) {
            return undefined;
        }
        const gitTagOptions = [...(true === tagSign ? ['--sign'] : [])];
        try {
            yield (0, exec_1.exec)('git', [
                'tag',
                '-a',
                tag,
                commitHash,
                '-m',
                commitMessage,
                ...gitTagOptions,
            ]);
        }
        catch (error) {
            if (/already exists/.test(error)) {
                throw new Error(`Failed to tag "${tag}", this tag already exists.
            This error occurs because the same version was previously created but the tag does not point to a commit referenced in your base branch.
            Please delete the tag by running "git tag -d ${tag}", make sure the tag has been removed from the remote repository as well and run this command again.`);
            }
            throw error;
        }
        (0, logger_1.logStep)({
            step: 'tag_success',
            message: `Tagged "${tag}".`,
            projectName,
        });
        return tag;
    });
}
//# sourceMappingURL=git.js.map