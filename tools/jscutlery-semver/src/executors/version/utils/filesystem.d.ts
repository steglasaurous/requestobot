import * as fs from 'fs';
declare const fsPromises: typeof fs.promises;
export declare function exists(filePath: string): Promise<boolean>;
export declare function readFile(filePath: string): Promise<string>;
export declare function readFileIfExists(filePath: string, fallback?: string): Promise<string>;
export declare function readJsonFile(filePath: string): Promise<unknown>;
export declare function writeFile(filePath: string, data: Parameters<typeof fsPromises.writeFile>[1]): Promise<void>;
export {};
