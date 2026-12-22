"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readPackageJson = readPackageJson;
exports.getPackageJsonPath = getPackageJsonPath;
exports.updatePackageJson = updatePackageJson;
const tslib_1 = require("tslib");
const path_1 = require("path");
const filesystem_1 = require("./filesystem");
const logger_1 = require("./logger");
const detectIndent = require("detect-indent");
function readPackageJson(projectRoot) {
    return (0, filesystem_1.readJsonFile)(getPackageJsonPath(projectRoot));
}
function getPackageJsonPath(projectRoot) {
    return (0, path_1.resolve)(projectRoot, 'package.json');
}
/* istanbul ignore next */
function updatePackageJson(_a) {
    return tslib_1.__awaiter(this, arguments, void 0, function* ({ newVersion, projectRoot, projectName, dryRun, }) {
        if (dryRun) {
            return null;
        }
        const path = getPackageJsonPath(projectRoot);
        const packageJson = yield (0, filesystem_1.readFileIfExists)(path);
        if (!packageJson.length) {
            return null;
        }
        const newPackageJson = _updatePackageVersion(packageJson, newVersion);
        yield (0, filesystem_1.writeFile)(path, newPackageJson);
        (0, logger_1.logStep)({
            step: 'package_json_success',
            message: `Updated package.json version.`,
            projectName,
        });
        return path;
    });
}
/* istanbul ignore next */
function _updatePackageVersion(packageJson, version) {
    const data = JSON.parse(packageJson);
    const { indent } = detectIndent(packageJson);
    return _stringifyJson(Object.assign(Object.assign({}, data), { version }), indent);
}
/* istanbul ignore next */
function _stringifyJson(data, indent) {
    // We need to add a newline at the end so that Prettier will not complain about the new file.
    return JSON.stringify(data, null, indent).concat('\n');
}
//# sourceMappingURL=project.js.map