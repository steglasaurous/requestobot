/**
 * Return the list of commit bodies since `since` commit.
 */
export declare function getCommits({ projectRoot, since, }: {
    projectRoot: string;
    since?: string;
}): Promise<string[]>;
/**
 * Return hash of last commit of a project
 */
export declare function getLastCommitHash({ projectRoot, }: {
    projectRoot: string;
}): Promise<string>;
export declare function tryPush({ remote, branch, noVerify, enforceAtomicPush, projectName, tag, }: {
    tag: string;
    remote: string;
    branch: string;
    noVerify: boolean;
    enforceAtomicPush: boolean;
    projectName: string;
}): Promise<string>;
export declare function addToStage({ paths, dryRun, skipStage, }: {
    paths: string[];
    dryRun: boolean;
    skipStage: boolean;
}): Promise<void>;
export declare function getFirstCommitRef(): Promise<string>;
export declare function createTag({ dryRun, tag, commitHash, commitMessage, projectName, tagSign, }: {
    dryRun: boolean;
    tag: string;
    commitHash: string;
    commitMessage: string;
    projectName: string;
    tagSign?: boolean;
}): Promise<string | undefined>;
