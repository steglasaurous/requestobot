"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getLastVersion = getLastVersion;
const tslib_1 = require("tslib");
const gitSemverTags = require("git-semver-tags");
const semver = require("semver");
function getLastVersion(_a) {
    return tslib_1.__awaiter(this, arguments, void 0, function* ({ tagPrefix, releaseType, preid, }) {
        const tags = yield gitSemverTags({ tagPrefix });
        return getLastVersionFromTags({ tags, tagPrefix, preid });
    });
}
function getLastVersionFromTags({ tags, tagPrefix, preid, }) {
    const versions = tags
        .map((tag) => tag.substring(tagPrefix.length))
        .filter((v) => {
        const prerelease = semver.prerelease(v);
        /* Filter-in all versions. */
        if (prerelease == null) {
            return true;
        }
        /* Filter-in all prereleases if no preid is specified. */
        if (preid == null) {
            return true;
        }
        /* Filter-in if preids match. */
        const [versionPreid] = prerelease;
        if (versionPreid === preid) {
            return true;
        }
        /* Filter-out only prereleases with different preids. */
        return false;
    });
    const [version] = versions.sort(semver.rcompare);
    if (version == null) {
        throw new Error('No semver tag found');
    }
    return version;
}
//# sourceMappingURL=get-last-version.js.map