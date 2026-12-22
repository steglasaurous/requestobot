"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyNpmAuth = verifyNpmAuth;
const tslib_1 = require("tslib");
const devkit_1 = require("@nx/devkit");
const path_1 = require("path");
const exec_1 = require("../../common/exec");
const filesystem_1 = require("./filesystem");
const logger_1 = require("./logger");
/**
 * Verify npm registry authentication by building the package and running a
 * dry-run publish. A plain "npm whoami" doesn't work with OIDC-based
 * Trusted Publishing, since no token is exchanged until an actual publish
 * is attempted.
 */
function verifyNpmAuth(_a) {
    return tslib_1.__awaiter(this, arguments, void 0, function* ({ context, projectName, }) {
        try {
            const distFolderPath = yield _buildAndBumpVerifyVersion({
                context,
                projectName,
            });
            yield (0, exec_1.exec)('npm', [
                'publish',
                '--dry-run',
                '--access',
                'public',
                '--tag',
                'verify',
                distFolderPath,
            ]);
        }
        catch (_b) {
            throw new Error('Failed to authenticate with the npm registry. Run "npm login" or check your NPM_TOKEN, then try again.');
        }
        (0, logger_1.logStep)({
            step: 'npm_auth_success',
            message: 'Verified npm registry authentication.',
            projectName,
        });
    });
}
function _buildAndBumpVerifyVersion(_a) {
    return tslib_1.__awaiter(this, arguments, void 0, function* ({ context, projectName, }) {
        var _b, e_1, _c, _d;
        const target = (0, devkit_1.parseTargetString)(`${projectName}:build`, context);
        const { outputPath } = (0, devkit_1.readTargetOptions)(target, context);
        try {
            for (var _e = true, _f = tslib_1.__asyncValues(yield (0, devkit_1.runExecutor)(target, {}, context)), _g; _g = yield _f.next(), _b = _g.done, !_b; _e = true) {
                _d = _g.value;
                _e = false;
                const { success } = _d;
                if (!success) {
                    throw new Error(`Failed to build "${projectName}".`);
                }
            }
        }
        catch (e_1_1) { e_1 = { error: e_1_1 }; }
        finally {
            try {
                if (!_e && !_b && (_c = _f.return)) yield _c.call(_f);
            }
            finally { if (e_1) throw e_1.error; }
        }
        const distFolderPath = (0, path_1.resolve)(context.root, outputPath);
        const packageJsonPath = (0, path_1.resolve)(distFolderPath, 'package.json');
        const packageJson = (yield (0, filesystem_1.readJsonFile)(packageJsonPath));
        yield (0, filesystem_1.writeFile)(packageJsonPath, JSON.stringify(Object.assign(Object.assign({}, packageJson), { version: `${packageJson.version}-verify.0` }), null, 2).concat('\n'));
        return distFolderPath;
    });
}
//# sourceMappingURL=npm.js.map