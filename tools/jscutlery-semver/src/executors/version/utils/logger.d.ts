import { logger } from '@nx/devkit';
type Step = 'nothing_changed' | 'failure' | 'warning' | 'calculate_version_success' | 'package_json_success' | 'changelog_success' | 'tag_success' | 'post_target_success' | 'push_success' | 'commit_success' | 'npm_auth_success';
export declare function logStep({ step, message, projectName, level, }: {
    step: Step;
    message: string;
    projectName: string;
    level?: keyof typeof logger;
}): void;
export {};
