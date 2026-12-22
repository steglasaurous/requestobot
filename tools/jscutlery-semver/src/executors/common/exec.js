"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.exec = exec;
const child_process_1 = require("child_process");
function exec(cmd, args = []) {
    return new Promise((resolve, reject) => {
        let settled = false;
        const childProcess = (0, child_process_1.execFile)(cmd, args, (error, stdout, stderr) => {
            if (settled) {
                return;
            }
            settled = true;
            _removeEvents();
            if (error) {
                reject(new Error(stderr));
                return;
            }
            resolve(stdout);
        });
        const _removeEvents = _listenExitEvent(() => {
            if (settled) {
                return;
            }
            settled = true;
            _removeEvents();
            _killProcess(childProcess);
            resolve('');
        });
    });
}
function _killProcess(process) {
    if (process.stdout) {
        process.stdout.removeAllListeners();
    }
    if (process.stderr) {
        process.stderr.removeAllListeners();
    }
    process.removeAllListeners();
    process.kill('SIGKILL');
}
function _listenExitEvent(fn, events = ['SIGINT', 'SIGBREAK']) {
    events.forEach((name) => process.on(name, fn));
    process.on('exit', fn);
    return () => {
        events.forEach((name) => process.off(name, fn));
        process.off('exit', fn);
    };
}
//# sourceMappingURL=exec.js.map