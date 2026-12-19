"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = runExecutor;
const tslib_1 = require("tslib");
const devkit_1 = require("@nx/devkit");
const exec_1 = require("../common/exec");
function runExecutor(_a) {
    return tslib_1.__awaiter(this, arguments, void 0, function* ({ tag, files, notes, notesFile, target, draft, title, prerelease, discussionCategory, repo, generateNotes, notesStartTag, }) {
        try {
            yield (0, exec_1.exec)('gh', [
                'release',
                'create',
                tag,
                ...(files ? files : []),
                ...(notes ? ['--notes', notes] : []),
                ...(notesFile ? ['--notes-file', notesFile] : []),
                ...(target ? ['--target', target] : []),
                ...(draft ? ['--draft'] : []),
                ...(title ? ['--title', title] : []),
                ...(prerelease ? ['--prerelease'] : []),
                ...(discussionCategory
                    ? [`--discussion-category`, discussionCategory]
                    : []),
                ...(repo ? [`--repo`, repo] : []),
                ...(generateNotes ? [`--generate-notes`] : []),
                ...(notesStartTag ? [`--notes-start-tag`, notesStartTag] : []),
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