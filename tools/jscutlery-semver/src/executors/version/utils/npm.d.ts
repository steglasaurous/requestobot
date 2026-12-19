import type { ExecutorContext } from '@nx/devkit';
/**
 * Verify npm registry authentication by building the package and running a
 * dry-run publish. A plain "npm whoami" doesn't work with OIDC-based
 * Trusted Publishing, since no token is exchanged until an actual publish
 * is attempted.
 */
export declare function verifyNpmAuth({ context, projectName, }: {
    context: ExecutorContext;
    projectName: string;
}): Promise<void>;
