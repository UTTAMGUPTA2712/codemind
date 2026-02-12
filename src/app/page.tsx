"use client";
import { useState, useEffect, useCallback } from 'react';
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
        conversations,
        activeConversationId: currentConvId
    } = useChat(currentProject?.id, activeConversationId);

    const { recents, addProject } = useRecentProjects();

    // Sync state id if useChat creates a new one
    useEffect(() => {
        if (currentConvId && currentConvId !== activeConversationId) {
            setActiveConversationId(currentConvId);
        }
    }, [currentConvId, activeConversationId]);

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
        setActiveConversationId(null); // Reset to new chat or latest when project changes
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
                {currentProject && (
                    <div className="absolute top-4 left-4 z-10">
                        <div className="flex items-center gap-2 px-3 py-1.5 bg-[var(--sidebar-accent)]/50 backdrop-blur-sm rounded-full border border-[var(--sidebar-border)] shadow-sm">
                            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Context: {currentProject.name}</span>
                        </div>
                    </div>
                )}
                <ChatInterface
                    messages={messages}
                    isLoading={isLoading}
                    sendMessage={sendMessage}
                />
            </section>
        </main>
    );
}
