import type { Version } from '../version';
import { PresetOpt } from '../schema';
import { Options as CommitParserOptions } from 'conventional-commits-parser';
export declare const defaultHeader = "# Changelog\n\nThis file was generated using [@jscutlery/semver](https://github.com/jscutlery/semver).\n";
export declare function getChangelogPath(projectRoot: string): string;
export declare function updateChangelog({ projectRoot, dryRun, preset, newVersion, changelogHeader, tagPrefix, commitParserOptions, }: {
    projectRoot: string;
    dryRun: boolean;
    preset: PresetOpt;
    newVersion: string;
    tagPrefix: string;
    changelogHeader: string;
    commitParserOptions?: CommitParserOptions;
}): Promise<string>;
export declare function insertChangelogDependencyUpdates({ changelogPath, version, dryRun, dependencyUpdates, }: {
    changelogPath: string;
    version: string;
    dryRun: boolean;
    dependencyUpdates: Version[];
}): Promise<string>;
export declare function calculateChangelogChanges<T>({ changelogPath, changelogHeader, run, }: {
    changelogPath: string;
    changelogHeader: string;
    run: () => Promise<T>;
}): Promise<{
    result: T;
    notes: string;
}>;
export declare function _calculateDependencyUpdates({ changelog, version, dependencyUpdates, }: {
    changelog: string;
    version: string;
    dependencyUpdates: Version[];
}): string;
