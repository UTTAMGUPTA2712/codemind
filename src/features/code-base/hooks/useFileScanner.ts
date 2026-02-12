import { useState } from 'react';
import { fileService } from '../services/FileService';

export function useFileScanner() {
    const [rootPath, setRootPath] = useState<string | null>(null);
    const [files, setFiles] = useState<string[]>([]);
    const [isScanning, setIsScanning] = useState(false);

    const scanPath = async (path: string) => {
        try {
            setRootPath(path);
            setIsScanning(true);
            const scannedFiles = await fileService.scanDirectory(path);
            setFiles(scannedFiles);
            setIsScanning(false);
        } catch (error) {
            console.error('Error scanning path:', error);
            setIsScanning(false);
        }
    };

    const openFolder = async (): Promise<string | undefined> => {
        try {
            const path = await fileService.selectFolder();
            if (path) {
                await scanPath(path);
                return path;
            }
        } catch (error) {
            console.error('Error opening folder:', error);
            setIsScanning(false);
        }
        return undefined;
    };

    return {
        rootPath,
        files,
        isScanning,
        openFolder,
        scanPath
    };
}
