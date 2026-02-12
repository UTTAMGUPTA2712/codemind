"use client";

import { useState } from 'react';
import { FolderPicker } from '../features/code-base/components/FolderPicker';
import { useFileScanner } from '../features/code-base/hooks/useFileScanner';
import { useIndexer } from '../features/indexing/hooks/useIndexer';
import { ChatInterface } from '../features/chat/components/ChatInterface';
import { ModelManager } from '../features/indexing/components/ModelManager';
import { Database } from 'lucide-react';
import { clsx } from 'clsx';

export default function Home() {
    const [isModelReady, setIsModelReady] = useState(false);
    const { rootPath, files, isScanning, openFolder } = useFileScanner();
    const { isIndexing, progress, statusMessage, indexFiles } = useIndexer();

    const handleIndex = async () => {
        if (files.length > 0) {
            await indexFiles(files);
        }
    };

    if (!isModelReady) {
        return <ModelManager onReady={() => setIsModelReady(true)} />;
    }

    return (
        <main className="flex h-screen bg-white dark:bg-black text-gray-900 dark:text-gray-100 overflow-hidden">
            {/* Sidebar */}
            <aside className="w-64 border-r border-gray-200 dark:border-gray-800 flex flex-col bg-gray-50 dark:bg-gray-950">
                <div className="p-4 border-b border-gray-200 dark:border-gray-800">
                    <h1 className="text-xl font-bold flex items-center gap-2">
                        <span className="text-blue-600">Code</span>Mind
                    </h1>
                </div>

                <FolderPicker
                    onFolderSelect={openFolder}
                    currentPath={rootPath}
                    isScanning={isScanning}
                />

                <div className="flex-1 p-4 overflow-y-auto">
                    {rootPath && (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-gray-500">Files Found</span>
                                <span className="text-xs bg-gray-200 dark:bg-gray-800 px-2 py-1 rounded-full">{files.length}</span>
                            </div>

                            <button
                                onClick={handleIndex}
                                disabled={isIndexing || files.length === 0}
                                className={clsx(
                                    "w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors",
                                    isIndexing || files.length === 0
                                        ? "bg-gray-300 dark:bg-gray-800 text-gray-500 cursor-not-allowed"
                                        : "bg-green-600 hover:bg-green-700 text-white"
                                )}
                            >
                                <Database size={16} />
                                {isIndexing ? 'Indexing...' : 'Index Codebase'}
                            </button>

                            {statusMessage && (
                                <div className="text-xs text-gray-500 mt-2">
                                    <p className="truncate">{statusMessage}</p>
                                    {isIndexing && (
                                        <div className="w-full bg-gray-200 dark:bg-gray-700 h-1 mt-1 rounded-full overflow-hidden">
                                            <div
                                                className="bg-blue-600 h-full transition-all duration-300"
                                                style={{ width: `${progress}%` }}
                                            />
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {!rootPath && (
                        <div className="text-sm text-gray-400 text-center mt-10">
                            No folder selected.
                        </div>
                    )}
                </div>
            </aside>

            {/* Main Content */}
            <section className="flex-1 flex flex-col h-full relative">
                <ChatInterface />
            </section>
        </main>
    );
}
