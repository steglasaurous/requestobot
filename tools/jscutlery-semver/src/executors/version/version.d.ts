import { ProjectsConfigurations } from '@nx/devkit';
import type { Options as CommitParserOptions } from 'conventional-commits-parser';
import { PresetOpt } from './schema';
export type Version = {
    type: 'project';
    version: string | null;
} | {
    type: 'dependency';
    version: string | null;
    dependencyName: string;
};
export interface CommonVersionOptions {
    tag: string;
    dryRun: boolean;
    trackDeps: boolean;
    newVersion: string;
    noVerify: boolean;
    workspaceRoot: string;
    tagPrefix: string;
    tagSign: boolean;
    changelogHeader: string;
    skipCommit: boolean;
    skipStage: boolean;
    commitMessage: string;
    projectName: string;
    skipProjectChangelog: boolean;
    dependencyUpdates: Version[];
    preset: PresetOpt;
    workspace: ProjectsConfigurations | undefined;
    commitParserOptions?: CommitParserOptions;
}
export declare function versionWorkspace({ skipRootChangelog, commitMessage, newVersion, dryRun, noVerify, tagSign, projectName, tag, skipCommit, skipStage, projectRoot, ...options }: {
    skipRootChangelog: boolean;
    projectRoot: string;
} & CommonVersionOptions): Promise<string | undefined>;
export declare function versionProject({ workspaceRoot, projectRoot, newVersion, dryRun, commitMessage, noVerify, tagPrefix, tagSign, projectName, skipCommit, skipStage, tag, ...options }: {
    projectRoot: string;
} & CommonVersionOptions): Promise<string | undefined>;
export declare function _generateChangelogs({ projectRoots, workspaceRoot, skipRootChangelog, skipProjectChangelog, projectName, ...options }: CommonVersionOptions & {
    skipRootChangelog: boolean;
    projectRoots: string[];
}): Promise<string[]>;
