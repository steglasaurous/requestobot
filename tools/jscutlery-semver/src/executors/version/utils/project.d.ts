export declare function readPackageJson(projectRoot: string): Promise<{
    version?: string;
}>;
export declare function getPackageJsonPath(projectRoot: string): string;
export declare function updatePackageJson({ newVersion, projectRoot, projectName, dryRun, }: {
    newVersion: string;
    projectRoot: string;
    projectName: string;
    dryRun: boolean;
}): Promise<string | null>;
