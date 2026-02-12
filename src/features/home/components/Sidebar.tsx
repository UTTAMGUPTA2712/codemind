
import React from 'react';
import { Plus, LayoutGrid, Database, Loader2 } from 'lucide-react'; // Updated icons
import { clsx } from 'clsx';
import { SettingsModal } from '../../settings/components/SettingsModal';
import { FolderPicker } from '../../code-base/components/FolderPicker';
import { motion } from 'framer-motion';

interface SidebarProps {
    onNewChat: () => void;
    onFolderSelect: () => void;
    currentPath: string | null;
    isScanning: boolean;
    onIndex?: () => void;
    isIndexing?: boolean;
    progress?: number;
    statusMessage?: string;
    filesCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
    onNewChat,
    onFolderSelect,
    currentPath,
    isScanning,
    onIndex,
    isIndexing,
    progress,
    statusMessage,
    filesCount
}) => {
    return (
        <aside className="w-[260px] h-full flex flex-col bg-[var(--sidebar-background)] text-[var(--sidebar-foreground)] border-r border-[var(--sidebar-border)]">
            {/* Header / Logo Area */}
            <div className="p-3">
                <div className="flex items-center justify-between px-2 py-2 mb-2">
                    {/* Placeholder for user/team selector if needed, for now just a spacer or logo could go here if requested, 
                        but Claude usually has a user profile top left or just the New Chat button prominent. 
                        Image 2 shows "Claude" top left but it looks like a sidebar header. 
                        Let's stick to the New Chat button prominence.
                     */}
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

                {/* Recent Chats Section (Mocked for now as we don't have history persistence yet) */}
                <div className="space-y-1">
                    <h3 className="text-xs font-semibold text-muted-foreground px-2 mb-2">Recents</h3>
                    {/* Mock items based on Image 2 style */}
                    {['Database schema migration', 'Rotating gears with static text', 'Next.js image display'].map((item, i) => (
                        <button key={i} className="w-full text-left px-2 py-1.5 text-sm text-[var(--sidebar-foreground)]/80 hover:bg-[var(--sidebar-accent)]/50 rounded-md transition-colors truncate">
                            {item}
                        </button>
                    ))}
                    <button className="w-full text-left px-2 py-1.5 text-sm text-[var(--sidebar-foreground)]/80 hover:bg-[var(--sidebar-accent)]/50 rounded-md transition-colors truncate">
                        View all
                    </button>
                </div>

                {/* Project Section */}
                <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-muted-foreground px-2 mb-2 flex items-center justify-between">
                        <span>Project</span>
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
                                    <div className="flex justify-between text-[10px] font-medium text-muted-foreground">
                                        <span className="truncate max-w-[120px]">{statusMessage}</span>
                                        <span>{progress}%</span>
                                    </div>
                                    {isIndexing && (
                                        <div className="w-full bg-[var(--sidebar-accent)] h-1 rounded-full overflow-hidden">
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

