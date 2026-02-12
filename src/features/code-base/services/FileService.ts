import { open } from '@tauri-apps/plugin-dialog';
import { readDir, readTextFile } from '@tauri-apps/plugin-fs';
import { join } from '@tauri-apps/api/path';

const IGNORED_DIRS = new Set([
    'node_modules',
    '.git',
    '.firebase',
    '.vscode',
    '.idea',
    'dist',
    'build',
    'out',
    '.next',
    'target',
    'coverage',
    'tmp',
    'coverage'
]);

const IGNORED_FILES = new Set([
    'package-lock.json',
    'yarn.lock',
    'pnpm-lock.yaml',
    'bun.lockb',
    'cargo.lock',
    'gemfile.lock',
    'composer.lock'
]);

const ALLOWED_EXTENSIONS = new Set(['ts', 'tsx', 'js', 'jsx', 'py', 'md', 'rs', 'go', 'java', 'c', 'cpp', 'h', 'css', 'html', 'json', 'sql', 'yaml', 'yml']);

export class FileService {
    async selectFolder(): Promise<string | null> {
        const selected = await open({
            directory: true,
            multiple: false,
        });
        return selected as string | null;
    }

    async scanDirectory(path: string): Promise<string[]> {
        const files: string[] = [];

        // Helper to read recursively
        async function scan(currentPath: string) {
            try {
                const entries = await readDir(currentPath);
                for (const entry of entries) {
                    const fullPath = await join(currentPath, entry.name);

                    if (entry.isSymlink) {
                        continue;
                    }

                    if (entry.isDirectory) {
                        // Ignore hidden directories and those in ignore list
                        if (!entry.name.startsWith('.') && !IGNORED_DIRS.has(entry.name)) {
                            await scan(fullPath);
                        }
                    } else if (entry.isFile) {
                        // Ignore hidden files and those in ignore list
                        if (entry.name.startsWith('.') || IGNORED_FILES.has(entry.name)) {
                            continue;
                        }
                        const ext = entry.name.split('.').pop()?.toLowerCase();
                        if (ext && ALLOWED_EXTENSIONS.has(ext)) {
                            files.push(fullPath);
                        }
                    }
                }
            } catch (error) {
                // Log but continue scanning other directories
                console.warn(`Skipping accessible directory ${currentPath}:`, error);
            }
        }

        await scan(path);
        return files;
    }

    async readFile(path: string): Promise<string> {
        return await readTextFile(path);
    }
}

export const fileService = new FileService();
