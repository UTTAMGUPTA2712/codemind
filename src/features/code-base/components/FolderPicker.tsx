import React from 'react';
import { FolderOpen } from 'lucide-react';

interface FolderPickerProps {
    onFolderSelect: () => void;
    currentPath: string | null;
    isScanning: boolean;
}

export const FolderPicker: React.FC<FolderPickerProps> = ({ onFolderSelect, currentPath, isScanning }) => {
    return (
        <div className="p-4 border-b border-gray-200 dark:border-gray-800">
            <button
                onClick={onFolderSelect}
                disabled={isScanning}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors w-full justify-center"
            >
                <FolderOpen size={18} />
                {isScanning ? 'Scanning...' : 'Open Folder'}
            </button>
            {currentPath && (
                <div className="mt-2 text-xs text-gray-500 truncate" title={currentPath}>
                    {currentPath}
                </div>
            )}
        </div>
    );
};
