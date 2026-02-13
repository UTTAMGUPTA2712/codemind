"use client";
import { useState, useEffect, useCallback } from 'react';
import { clsx } from 'clsx';
import { Globe } from 'lucide-react';
import { useFileScanner } from '../features/code-base/hooks/useFileScanner';
import { useIndexer } from '../features/indexing/hooks/useIndexer';
import { ChatInterface } from '../features/chat/components/ChatInterface';
import { ModelManager } from '../features/indexing/components/ModelManager';
import { Sidebar } from '../features/home/components/Sidebar';
import { useChat } from '../features/chat/hooks/useChat';
import { useRecentProjects, Project } from '../features/projects/hooks/useRecentProjects';
import { vectorStore } from '../features/indexing/services/VectorStore';

export default function Home() {
    const [isModelReady, setIsModelReady] = useState(false);
    const [currentProject, setCurrentProject] = useState<Project | null>(null);
    const [activeConversationId, setActiveConversationId] = useState<number | null>(null);

    const handleReady = useCallback(() => {
        setIsModelReady(true);
    }, []);

    const { rootPath, files, isScanning, openFolder, scanPath } = useFileScanner();
    const { isIndexing, progress, statusMessage, indexFiles } = useIndexer();
    const {
        messages,
        isLoading,
        sendMessage,
        stopGeneration,
        conversations,
        isGlobalSearch,
        setIsGlobalSearch
    } = useChat(currentProject?.id, activeConversationId, (id) => {
        setActiveConversationId(id);
    });

    const { recents, addProject } = useRecentProjects();

    // Set current project when recents update or on initial load
    useEffect(() => {
        if (rootPath && recents.length > 0) {
            const found = recents.find(p => p.path === rootPath);
            if (found) setCurrentProject(found);
        }
    }, [rootPath, recents]);

    const handleOpenFolder = async () => {
        const path = await openFolder();
        if (path) {
            await addProject(path);
        }
    };

    const handleRecentClick = async (path: string) => {
        await scanPath(path);
        await addProject(path);
        setActiveConversationId(null); // Reset to new chat when project changes
    };

    const handleConversationClick = (id: number) => {
        setActiveConversationId(id);
    };

    const startNewChat = () => {
        setActiveConversationId(null);
    };

    // Trigger load when currentProject changes
    useEffect(() => {
        if (currentProject?.id) {
            vectorStore.load(currentProject.id);
        } else {
            vectorStore.clear();
        }
    }, [currentProject]);

    const handleIndex = async () => {
        if (files.length > 0 && currentProject?.id) {
            await indexFiles(files, currentProject.id, rootPath || undefined);
        }
    };

    if (!isModelReady) {
        return <ModelManager onReady={handleReady} />;
    }

    return (
        <main className="flex h-screen bg-[var(--background)] text-[var(--foreground)] overflow-hidden font-sans">
            <Sidebar
                onNewChat={startNewChat}
                onFolderSelect={handleOpenFolder}
                currentPath={rootPath}
                currentProject={currentProject}
                isScanning={isScanning}
                onIndex={handleIndex}
                isIndexing={isIndexing}
                progress={progress}
                statusMessage={statusMessage}
                filesCount={files.length}
                recents={recents}
                onRecentClick={handleRecentClick}
                conversations={conversations}
                activeConversationId={activeConversationId}
                onConversationClick={handleConversationClick}
            />

            {/* Main Content */}
            <section className="flex-1 flex flex-col h-full relative bg-[var(--background)]">
                <div className="absolute top-4 left-4 right-4 z-10 flex items-center justify-between pointer-events-none">
                    <div className="flex items-center gap-3 px-3 py-1.5 bg-[var(--sidebar-accent)]/50 backdrop-blur-sm rounded-full border border-[var(--sidebar-border)] shadow-sm pointer-events-auto">
                        <div className="flex items-center gap-2">
                            <div className={clsx(
                                "w-2 h-2 rounded-full animate-pulse",
                                currentProject ? "bg-green-500" : "bg-blue-500"
                            )} />
                            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                                {currentProject ? `Context: ${currentProject.name}` : "Context: Global Knowledge"}
                            </span>
                        </div>

                        <div className="h-3 w-[1px] bg-[var(--sidebar-border)]" />

                        <button
                            onClick={() => setIsGlobalSearch(!isGlobalSearch)}
                            className={clsx(
                                "flex items-center gap-1.5 px-2 py-0.5 rounded-md transition-all text-[10px] font-bold uppercase",
                                isGlobalSearch
                                    ? "bg-blue-600/20 text-blue-400 border border-blue-500/30 shadow-[0_0_10px_rgba(37,99,235,0.1)]"
                                    : "text-muted-foreground hover:bg-white/5"
                            )}
                        >
                            <Globe size={10} />
                            <span>Global Search</span>
                        </button>
                    </div>
                </div>
                <ChatInterface
                    messages={messages}
                    isLoading={isLoading}
                    sendMessage={sendMessage}
                    onStop={stopGeneration}
                />
            </section>
        </main>
    );
}
