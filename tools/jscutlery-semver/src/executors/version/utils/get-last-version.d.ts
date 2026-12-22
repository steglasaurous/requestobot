import * as semver from 'semver';
export declare function getLastVersion({ tagPrefix, releaseType, preid, }: {
    tagPrefix: string;
    releaseType?: semver.ReleaseType;
    preid?: string;
}): Promise<string>;
