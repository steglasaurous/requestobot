"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.commit = commit;
exports.formatCommitMessage = formatCommitMessage;
const tslib_1 = require("tslib");
const exec_1 = require("../../common/exec");
const logger_1 = require("./logger");
const template_string_1 = require("./template-string");
function commit(_a) {
    return tslib_1.__awaiter(this, arguments, void 0, function* ({ dryRun, noVerify, skipCommit, commitMessage, projectName, }) {
        if (dryRun || skipCommit) {
            return;
        }
        yield (0, exec_1.exec)('git', [
            'commit',
            ...(noVerify ? ['--no-verify'] : []),
            '-m',
            commitMessage,
        ]);
        (0, logger_1.logStep)({
            step: 'commit_success',
            message: `Committed "${commitMessage}".`,
            projectName,
        });
    });
}
function formatCommitMessage({ commitMessageFormat, version, projectName, }) {
    return (0, template_string_1.createTemplateString)(commitMessageFormat, {
        projectName,
        version,
    });
}
//# sourceMappingURL=commit.js.map