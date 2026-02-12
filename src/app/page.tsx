"use client";
import { useState } from 'react';
import { useFileScanner } from '../features/code-base/hooks/useFileScanner';
import { useIndexer } from '../features/indexing/hooks/useIndexer';
import { ChatInterface } from '../features/chat/components/ChatInterface';
import { ModelManager } from '../features/indexing/components/ModelManager';
import { Sidebar } from '../features/home/components/Sidebar';
import { useChat } from '../features/chat/hooks/useChat';

export default function Home() {
    const [isModelReady, setIsModelReady] = useState(false);
    const { rootPath, files, isScanning, openFolder } = useFileScanner();
    const { isIndexing, progress, statusMessage, indexFiles } = useIndexer();
    const chat = useChat();

    // Indexing logic might need to be moved or triggered differently?
    // For now, let's keep it but maybe we need a place to show indexing status if it's not in the sidebar?
    // The new Sidebar doesn't have an "Index" button.
    // The original designs had an "Index Codebase" button in the sidebar.
    // I should probably add that to the new Sidebar or ensure it's handled.
    // In the Implementation Plan, I mentioned "Projects" section.
    // Let's add the Indexing status/trigger to the Sidebar or a modal?
    // For now, I'll pass the indexing props to Sidebar (I might need to update Sidebar to accept them if I want to show status there).
    // Wait, Sidebar.tsx currently doesn't have indexing props.
    // I should probably update Sidebar.tsx to include the indexing button/status in the "Project" section or similar.

    // Let's first overwrite page.tsx to get the layout right, then iterate on Sidebar to add indexing support if missing.
    // Actually, I can add the indexing logic to the Sidebar in a later step or right now.
    // I'll stick to the plan: Implement Global Layout. I'll add the index button to the Sidebar in a follow-up or generic way.
    // For now, let's just use the Sidebar as is.
    // I'll assume for this iteration that indexing is either auto or I'll add the button back to Sidebar in a bit.

    // Oh, looking at Sidebar.tsx I created, it has "Project" section but just FolderPicker.
    // I should probably add the Index button there.
    // But let's first get the layout rendering.

    const handleIndex = async () => {
        if (files.length > 0) {
            await indexFiles(files);
        }
    };

    if (!isModelReady) {
        return <ModelManager onReady={() => setIsModelReady(true)} />;
    }

    return (
        <main className="flex h-screen bg-[var(--background)] text-[var(--foreground)] overflow-hidden font-sans">
            <Sidebar
                onNewChat={chat.clearMessages}
                onFolderSelect={openFolder}
                currentPath={rootPath}
                isScanning={isScanning}
                onIndex={handleIndex}
                isIndexing={isIndexing}
                progress={progress}
                statusMessage={statusMessage}
                filesCount={files.length}
            />

            {/* Main Content */}
            <section className="flex-1 flex flex-col h-full relative bg-[var(--background)]">
                <ChatInterface
                    messages={chat.messages}
                    isLoading={chat.isLoading}
                    sendMessage={chat.sendMessage}
                />
            </section>
        </main>
    );
}
