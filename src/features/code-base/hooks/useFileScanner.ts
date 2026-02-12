import { useState } from 'react';
import { fileService } from '../services/FileService';

export function useFileScanner() {
    const [rootPath, setRootPath] = useState<string | null>(null);
    const [files, setFiles] = useState<string[]>([]);
    const [isScanning, setIsScanning] = useState(false);

    const openFolder = async () => {
        try {
            const path = await fileService.selectFolder();
            if (path) {
                setRootPath(path);
                setIsScanning(true);
                const scannedFiles = await fileService.scanDirectory(path);
                setFiles(scannedFiles);
                setIsScanning(false);
            }
        } catch (error) {
            console.error('Error opening folder:', error);
            setIsScanning(false);
        }
    };

    return {
        rootPath,
        files,
        isScanning,
        openFolder
    };
}
