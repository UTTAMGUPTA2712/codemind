import React from 'react';
import { FolderOpen } from 'lucide-react';
import { clsx } from 'clsx';
import { motion } from 'framer-motion';

interface FolderPickerProps {
    onFolderSelect: () => void;
    currentPath: string | null;
    isScanning: boolean;
}

export const FolderPicker: React.FC<FolderPickerProps> = ({ onFolderSelect, currentPath, isScanning }) => {
    return (
        <div className="w-full">
            <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onFolderSelect}
                disabled={isScanning}
                className={clsx(
                    "group w-full flex flex-col items-center justify-center p-6 border-2 border-dashed border-border rounded-xl hover:border-blue-500/50 hover:bg-blue-500/5 transition-all duration-200",
                    currentPath ? "border-solid bg-card" : ""
                )}
            >
                <div className="w-12 h-12 bg-blue-500/10 rounded-full flex items-center justify-center text-blue-500 mb-3 group-hover:scale-110 transition-transform duration-200">
                    <FolderOpen size={24} />
                </div>
                {currentPath ? (
                    <div className="text-center w-full">
                        <p className="text-sm font-semibold text-foreground truncate px-2">{currentPath.split(/[/\\]/).pop()}</p>
                        <p
                            className="text-[10px] text-muted-foreground px-2 max-w-full opacity-70 overflow-hidden text-ellipsis whitespace-nowrap"
                            style={{ direction: 'rtl', textAlign: 'left', unicodeBidi: 'plaintext' }}
                            title={currentPath}
                        >
                            {currentPath}
                        </p>
                    </div>
                ) : (
                    <>
                        <p className="text-sm font-medium text-foreground">Open Project</p>
                        <p className="text-xs text-muted-foreground mt-1">Select a folder to analyze</p>
                    </>
                )}
            </motion.button>
        </div>
    );
};
