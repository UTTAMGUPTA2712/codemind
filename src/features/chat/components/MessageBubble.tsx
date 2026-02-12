import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Message } from '../hooks/useChat';
import { User, Bot, FileText, ChevronDown, ChevronRight, Brain, ClipboardList, Info } from 'lucide-react';
import { clsx } from 'clsx';
import { motion, AnimatePresence } from 'framer-motion';
import { parseClaudeResponse } from '../utils/responseParser';

interface MessageBubbleProps {
    message: Message;
}

const CollapsibleSection: React.FC<{ title: string; icon: React.ReactNode; content: string; defaultOpen?: boolean }> = ({ title, icon, content, defaultOpen = false }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    if (!content) return null;

    return (
        <div className="mb-4 last:mb-0 border border-border/40 rounded-lg overflow-hidden bg-zinc-900/10">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-muted-foreground hover:bg-[var(--sidebar-accent)]/20 transition-colors"
            >
                <div className="flex items-center gap-2">
                    {icon}
                    <span>{title}</span>
                </div>
                {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
            <AnimatePresence initial={false}>
                {isOpen && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                    >
                        <div className="px-3 pb-3 pt-1 text-xs text-[var(--sidebar-foreground)]/80 leading-relaxed prose prose-invert prose-xs max-w-none">
                            <ReactMarkdown>{content}</ReactMarkdown>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
    const isUser = message.role === 'user';
    const structured = !isUser ? parseClaudeResponse(message.content) : null;

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={clsx("flex gap-4 max-w-4xl mx-auto group", isUser ? "flex-row-reverse" : "flex-row")}
        >
            <div className={clsx(
                "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-sm transition-transform group-hover:scale-105",
                isUser ? "bg-blue-600 text-white" : "bg-card border border-border text-foreground"
            )}>
                {isUser ? <User size={16} /> : <Bot size={16} />}
            </div>

            <div className={clsx(
                "flex-1 overflow-hidden p-4 rounded-2xl shadow-sm border",
                isUser
                    ? "bg-blue-600/10 border-blue-600/20 text-foreground rounded-tr-sm"
                    : "bg-card border-border text-card-foreground rounded-tl-sm transition-shadow hover:shadow-md"
            )}>
                {!isUser && structured && (
                    <div className="space-y-2">
                        <CollapsibleSection
                            title="Thinking Process"
                            icon={<Brain size={14} className="text-purple-400" />}
                            content={structured.thinking || ''}
                        />
                        <CollapsibleSection
                            title="Execution Plan"
                            icon={<ClipboardList size={14} className="text-blue-400" />}
                            content={structured.plan || ''}
                        />

                        {structured.explanation && (
                            <div className="flex gap-2 p-3 bg-blue-500/5 border border-blue-500/10 rounded-lg mb-4 italic">
                                <Info size={14} className="shrink-0 text-blue-400 mt-1" />
                                <div className="text-sm text-foreground/80 leading-relaxed">
                                    <ReactMarkdown>{structured.explanation}</ReactMarkdown>
                                </div>
                            </div>
                        )}

                        <div className="prose prose-invert prose-sm max-w-none prose-p:leading-relaxed prose-pre:bg-zinc-900 prose-pre:border prose-pre:border-zinc-800">
                            <ReactMarkdown>{structured.response || ''}</ReactMarkdown>
                        </div>
                    </div>
                )}

                {isUser && (
                    <div className="prose prose-invert prose-sm max-w-none prose-p:leading-relaxed">
                        <ReactMarkdown>{message.content}</ReactMarkdown>
                    </div>
                )}

                {message.sources && message.sources.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-border">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-2">References</p>
                        <div className="flex flex-wrap gap-2">
                            {message.sources.map((source, i) => (
                                <div key={i} className="flex items-center gap-1.5 text-xs bg-secondary/50 hover:bg-secondary border border-border px-2.5 py-1.5 rounded-md text-foreground transition-colors cursor-default">
                                    <FileText size={12} className="text-blue-500" />
                                    <span className="truncate max-w-[200px]">{source.split('/').pop()}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </motion.div>
    );
};
