import { open } from '@tauri-apps/plugin-dialog';
import { readDir, readTextFile } from '@tauri-apps/plugin-fs';
import { join } from '@tauri-apps/api/path';

const IGNORED_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'out', '.next', 'target']);
const ALLOWED_EXTENSIONS = new Set(['ts', 'tsx', 'js', 'jsx', 'py', 'md', 'rs', 'go', 'java', 'c', 'cpp', 'h', 'css', 'html', 'json']);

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

                    if (entry.isDirectory) {
                        if (!IGNORED_DIRS.has(entry.name)) {
                            await scan(fullPath);
                        }
                    } else if (entry.isFile) {
                        const ext = entry.name.split('.').pop()?.toLowerCase();
                        if (ext && ALLOWED_EXTENSIONS.has(ext)) {
                            files.push(fullPath);
                        }
                    }
                }
            } catch (error) {
                console.error(`Error reading directory ${currentPath}:`, error);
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
