
import React from 'react';
import { Plus, LayoutGrid, Database, Loader2, MessageSquare, ChevronDown, ChevronRight, Folder } from 'lucide-react'; // Updated icons
import { clsx } from 'clsx';
import { SettingsModal } from '../../settings/components/SettingsModal';
import { FolderPicker } from '../../code-base/components/FolderPicker';
import { motion, AnimatePresence } from 'framer-motion';
import { Conversation } from '../../chat/hooks/useChat';
import { Project } from '../../projects/hooks/useRecentProjects';

interface SidebarProps {
    onNewChat: () => void;
    onFolderSelect: () => void;
    currentPath: string | null;
    currentProject: Project | null;
    isScanning: boolean;
    onIndex?: () => void;
    isIndexing?: boolean;
    progress?: number;
    statusMessage?: string;
    filesCount?: number;
    recents: { name: string; path: string }[];
    onRecentClick: (path: string) => void;
    conversations: Conversation[];
    activeConversationId: number | null;
    onConversationClick: (id: number) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
    onNewChat,
    onFolderSelect,
    currentPath,
    currentProject,
    isScanning,
    onIndex,
    isIndexing,
    progress,
    statusMessage,
    filesCount,
    recents,
    onRecentClick,
    conversations,
    activeConversationId,
    onConversationClick
}) => {
    const [isProjectsExpanded, setIsProjectsExpanded] = React.useState(true);
    const [isChatsExpanded, setIsChatsExpanded] = React.useState(true);

    return (
        <aside className="w-[260px] h-full flex flex-col bg-[var(--sidebar-background)] text-[var(--sidebar-foreground)] border-r border-[var(--sidebar-border)]">
            {/* Header / Logo Area */}
            <div className="p-3">
                <div className="flex items-center justify-between px-2 py-2 mb-2">
                    <div className="font-serif text-lg font-medium opacity-80 px-1">CodeMind</div>
                    <button className="p-1.5 hover:bg-[var(--sidebar-accent)] rounded-lg transition-colors">
                        <LayoutGrid size={20} className="opacity-60" />
                    </button>
                </div>

                <button
                    onClick={onNewChat}
                    className="w-full flex items-center gap-2 bg-[var(--sidebar-accent)] hover:bg-[var(--sidebar-accent)]/80 text-[var(--sidebar-foreground)] px-3 py-2 rounded-lg transition-colors border border-[var(--sidebar-border)] shadow-sm group"
                >
                    <div className="bg-white/10 p-0.5 rounded-md group-hover:scale-110 transition-transform">
                        <Plus size={16} />
                    </div>
                    <span className="text-sm font-medium">New chat</span>
                </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto custom-scrollbar px-3 py-2 space-y-6">

                {/* Projects Section */}
                <div className="space-y-1">
                    <button
                        onClick={() => setIsProjectsExpanded(!isProjectsExpanded)}
                        className="w-full flex items-center justify-between px-2 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-[var(--sidebar-accent)]/30 rounded-md transition-colors group"
                    >
                        <div className="flex items-center gap-2">
                            <Folder size={12} className="opacity-70" />
                            <span>Projects</span>
                        </div>
                        {isProjectsExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>

                    <AnimatePresence initial={false}>
                        {isProjectsExpanded && (
                            <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="overflow-hidden"
                            >
                                <div className="space-y-0.5 pt-1">
                                    {recents.length === 0 ? (
                                        <div className="px-2 py-1.5 text-xs text-muted-foreground italic opacity-60">No recent projects</div>
                                    ) : (
                                        recents.map((project) => (
                                            <button
                                                key={project.path}
                                                onClick={() => onRecentClick(project.path)}
                                                className={clsx(
                                                    "w-full text-left px-2 py-1.5 text-sm rounded-md transition-colors truncate",
                                                    currentPath === project.path
                                                        ? "bg-blue-500/10 text-blue-500 font-medium"
                                                        : "text-[var(--sidebar-foreground)]/80 hover:bg-[var(--sidebar-accent)]/50"
                                                )}
                                                title={project.path}
                                            >
                                                {project.name}
                                            </button>
                                        ))
                                    )}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Conversations Section (Scoped to Current Project or General) */}
                <div className="space-y-1">
                    <button
                        onClick={() => setIsChatsExpanded(!isChatsExpanded)}
                        className="w-full flex items-center justify-between px-2 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-[var(--sidebar-accent)]/30 rounded-md transition-colors group"
                    >
                        <div className="flex items-center gap-2">
                            <MessageSquare size={12} />
                            <span>{currentProject ? 'Chats' : 'General Chats'}</span>
                        </div>
                        {isChatsExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>

                    <AnimatePresence initial={false}>
                        {isChatsExpanded && (
                            <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="overflow-hidden"
                            >
                                <div className="space-y-0.5 pt-1">
                                    {conversations.length === 0 ? (
                                        <div className="px-2 py-1.5 text-xs text-muted-foreground italic opacity-60">No chats yet</div>
                                    ) : (
                                        conversations.map((conv) => (
                                            <button
                                                key={conv.id}
                                                onClick={() => onConversationClick(conv.id)}
                                                className={clsx(
                                                    "w-full text-left px-2 py-1.5 text-sm rounded-md transition-colors truncate group flex items-center gap-2",
                                                    activeConversationId === conv.id
                                                        ? "bg-[var(--sidebar-accent)] text-[var(--sidebar-foreground)] font-medium"
                                                        : "text-[var(--sidebar-foreground)]/70 hover:bg-[var(--sidebar-accent)]/50"
                                                )}
                                            >
                                                <MessageSquare size={14} className={clsx("shrink-0", activeConversationId === conv.id ? "opacity-100" : "opacity-40")} />
                                                <span className="truncate">{conv.title}</span>
                                            </button>
                                        ))
                                    )}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Project Management Section */}
                <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-muted-foreground px-2 mb-2 flex items-center justify-between">
                        <span>Project Status</span>
                        {filesCount !== undefined && filesCount > 0 && (
                            <span className="bg-[var(--sidebar-accent)] text-[var(--sidebar-foreground)] px-1.5 py-0.5 rounded text-[10px]">{filesCount} files</span>
                        )}
                    </h3>
                    <div className="px-1">
                        <FolderPicker
                            onFolderSelect={onFolderSelect}
                            currentPath={currentPath}
                            isScanning={isScanning}
                        />
                    </div>

                    {/* Indexing Controls */}
                    {currentPath && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className="px-1 space-y-2 pt-2"
                        >
                            <button
                                onClick={onIndex}
                                disabled={isIndexing || !filesCount}
                                className={clsx(
                                    "w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-lg transition-all duration-200 border",
                                    isIndexing || !filesCount
                                        ? "bg-[var(--sidebar-accent)]/50 text-muted-foreground cursor-not-allowed border-transparent"
                                        : "bg-[var(--sidebar-accent)] hover:bg-[var(--sidebar-accent)]/80 text-[var(--sidebar-foreground)] border-[var(--sidebar-border)] shadow-sm"
                                )}
                            >
                                {isIndexing ? <Loader2 size={14} className="animate-spin" /> : <Database size={14} />}
                                {isIndexing ? 'Indexing...' : 'Index Codebase'}
                            </button>

                            {/* Progress Bar & Status */}
                            {statusMessage && (
                                <div className="space-y-1.5 bg-[var(--sidebar-accent)]/30 p-2 rounded-lg border border-[var(--sidebar-border)]/50">
                                    <div className="flex flex-col gap-1 text-[10px] font-medium text-muted-foreground">
                                        <div className="flex justify-between items-center">
                                            <span className="opacity-70">Progress</span>
                                            <span>{progress}%</span>
                                        </div>
                                        <div className="line-clamp-2 text-[9px] opacity-90 break-all leading-tight" title={statusMessage}>
                                            {statusMessage}
                                        </div>
                                    </div>
                                    {isIndexing && (
                                        <div className="w-full bg-[var(--sidebar-accent)] h-1 rounded-full overflow-hidden mt-1">
                                            <motion.div
                                                className="bg-blue-500 h-full"
                                                initial={{ width: 0 }}
                                                animate={{ width: `${progress}%` }}
                                                transition={{ ease: "linear" }}
                                            />
                                        </div>
                                    )}
                                </div>
                            )}
                        </motion.div>
                    )}
                </div>

            </div>

            {/* Footer / User Profile */}
            <div className="p-3 border-t border-[var(--sidebar-border)]">
                <div className="flex items-center gap-3 px-2 py-2 hover:bg-[var(--sidebar-accent)] rounded-lg cursor-pointer transition-colors group">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white text-xs font-bold ring-2 ring-[var(--sidebar-background)] group-hover:ring-[var(--sidebar-accent)] transition-all">
                        U
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">Uttam</div>
                        <div className="text-xs text-muted-foreground truncate">Free plan</div>
                    </div>
                    <SettingsModal />
                </div>
            </div>
        </aside>
    );
};

