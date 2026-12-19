"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.exists = exists;
exports.readFile = readFile;
exports.readFileIfExists = readFileIfExists;
exports.readJsonFile = readJsonFile;
exports.writeFile = writeFile;
const tslib_1 = require("tslib");
const fs = require("fs");
const fsPromises = fs.promises;
/* istanbul ignore next */
function exists(filePath) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        try {
            yield fsPromises.access(filePath, fs.constants.R_OK | fs.constants.W_OK);
            return true;
        }
        catch (_a) {
            return false;
        }
    });
}
function readFile(filePath) {
    return fsPromises.readFile(filePath, { encoding: 'utf-8' });
}
function readFileIfExists(filePath_1) {
    return tslib_1.__awaiter(this, arguments, void 0, function* (filePath, fallback = '') {
        return (yield exists(filePath)) ? readFile(filePath) : fallback;
    });
}
function readJsonFile(filePath) {
    return tslib_1.__awaiter(this, void 0, void 0, function* () {
        return JSON.parse(yield readFile(filePath));
    });
}
/* istanbul ignore next */
function writeFile(filePath, data) {
    return fsPromises.writeFile(filePath, data, { encoding: 'utf-8' });
}
//# sourceMappingURL=filesystem.js.map