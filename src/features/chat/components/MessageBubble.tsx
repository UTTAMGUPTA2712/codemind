import React, { useState, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import { Message } from '../hooks/useChat';
import { User, Bot, FileText, ChevronDown, ChevronRight, ClipboardList, Info, Copy, Check, Terminal } from 'lucide-react';
import { clsx } from 'clsx';
import { motion, AnimatePresence } from 'framer-motion';
import { parseClaudeResponse } from '../utils/responseParser';

interface MessageBubbleProps {
    message: Message;
    isLast?: boolean;
}

const CodeBlock: React.FC<{ children: any; className?: string }> = ({ children, className }) => {
    const [copied, setCopied] = useState(false);
    const code = String(children).replace(/\n$/, '');

    const handleCopy = useCallback(() => {
        navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }, [code]);

    return (
        <div className="relative group/code my-4 first:mt-0 last:mb-0">
            <button
                onClick={handleCopy}
                className="absolute right-2 top-2 p-1.5 rounded-md bg-zinc-800/80 text-zinc-400 opacity-0 group-hover/code:opacity-100 transition-all hover:bg-zinc-700 hover:text-white z-10"
                title="Copy code"
            >
                {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
            </button>
            <pre className={clsx(className, "overflow-x-auto p-4 rounded-xl border border-zinc-800 bg-zinc-950/50 font-mono text-sm leading-relaxed")}>
                <code>{code}</code>
            </pre>
        </div>
    );
};

const CollapsibleSection: React.FC<{ title: string; icon: React.ReactNode; content: string; variant?: 'default' | 'log'; defaultOpen?: boolean }> = ({ title, icon, content, variant = 'default', defaultOpen = false }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    if (!content) return null;

    const isLog = variant === 'log';

    return (
        <div className={clsx(
            "mb-4 last:mb-0 rounded-xl overflow-hidden border transition-all duration-200",
            isOpen ? "shadow-sm" : "shadow-none",
            isLog
                ? "bg-zinc-950/40 border-zinc-800/50"
                : "bg-[var(--sidebar-accent)]/5 border-border/40"
        )}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={clsx(
                    "w-full flex items-center justify-between px-3 py-2.5 transition-colors",
                    isLog ? "bg-zinc-900/30" : "hover:bg-[var(--sidebar-accent)]/10"
                )}
            >
                <div className="flex items-center gap-2">
                    <div className={clsx(
                        "p-1 rounded-md",
                        isLog ? "bg-purple-500/10 text-purple-400" : "bg-blue-500/10 text-blue-400"
                    )}>
                        {icon}
                    </div>
                    <span className={clsx(
                        "text-[10px] font-bold uppercase tracking-wider",
                        isLog ? "text-purple-400/80" : "text-muted-foreground"
                    )}>
                        {title}
                    </span>
                </div>
                <div className="text-muted-foreground/50">
                    {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </div>
            </button>
            <AnimatePresence initial={false}>
                {isOpen && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                    >
                        <div className={clsx(
                            "px-4 pb-4 pt-1",
                            isLog ? "font-mono text-[11px] text-zinc-400 leading-normal" : "text-xs text-foreground/80 leading-relaxed"
                        )}>
                            <ReactMarkdown
                                components={{
                                    pre: ({ children }) => <div className="not-prose">{children}</div>,
                                    code: ({ node, children, ...props }) => (
                                        <code className="bg-zinc-800/50 px-1 rounded text-zinc-300" {...(props as any)}>
                                            {children}
                                        </code>
                                    ),
                                }}
                            >
                                {content}
                            </ReactMarkdown>
                            {isLog && <span className="inline-block w-1.5 h-3 ml-1 bg-purple-500/40 animate-pulse" />}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message, isLast }) => {
    const isUser = message.role === 'user';
    const structured = !isUser ? parseClaudeResponse(message.content) : null;

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={clsx(
                "flex gap-4 max-w-4xl mx-auto group w-full px-4",
                isUser ? "flex-row-reverse" : "flex-row"
            )}
        >
            <div className={clsx(
                "w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-sm transition-all duration-300 group-hover:scale-110",
                isUser ? "bg-gradient-to-br from-blue-600 to-blue-700 text-white" : "bg-card border border-border text-foreground overflow-hidden"
            )}>
                {isUser ? <User size={16} /> : <Bot size={16} />}
            </div>

            <div className={clsx(
                "flex-1 overflow-hidden",
                isUser ? "max-w-[80%]" : "w-full"
            )}>
                <div className={clsx(
                    "p-4 rounded-2xl shadow-sm border transition-shadow hover:shadow-md",
                    isUser
                        ? "bg-blue-600/10 border-blue-600/20 text-foreground rounded-tr-sm"
                        : "bg-card border-border text-card-foreground rounded-tl-sm"
                )}>
                    {!isUser && structured && (
                        <div className="space-y-3">
                            <CollapsibleSection
                                title="Thinking Process"
                                variant="log"
                                icon={<Terminal size={14} />}
                                content={structured.thinking || ''}
                                defaultOpen={isLast}
                            />

                            <CollapsibleSection
                                title="Execution Plan"
                                icon={<ClipboardList size={14} />}
                                content={structured.plan || ''}
                            />

                            {structured.explanation && (
                                <div className="flex gap-3 p-3.5 bg-blue-500/5 border border-blue-500/10 rounded-xl mb-4 italic">
                                    <Info size={14} className="shrink-0 text-blue-400 mt-1" />
                                    <div className="text-sm text-foreground/80 leading-relaxed">
                                        <ReactMarkdown>{structured.explanation}</ReactMarkdown>
                                    </div>
                                </div>
                            )}

                            <div className="prose prose-invert prose-sm max-w-none prose-p:leading-relaxed">
                                <ReactMarkdown
                                    components={{
                                        pre: ({ children }) => <div className="not-prose">{children}</div>,
                                        code: ({ node, className, children, ...props }) => {
                                            const match = /language-(\w+)/.exec(className || '');
                                            const isInline = !match;
                                            return isInline ? (
                                                <code className="bg-[var(--sidebar-accent)]/20 px-1 rounded text-blue-400 font-medium" {...(props as any)}>
                                                    {children}
                                                </code>
                                            ) : (
                                                <CodeBlock className={className}>
                                                    {children}
                                                </CodeBlock>
                                            );
                                        }
                                    }}
                                >
                                    {structured.response || ''}
                                </ReactMarkdown>
                            </div>
                        </div>
                    )}

                    {isUser && (
                        <div className="prose prose-invert prose-sm max-w-none prose-p:leading-relaxed">
                            <ReactMarkdown>{message.content}</ReactMarkdown>
                        </div>
                    )}

                    {message.sources && message.sources.length > 0 && (
                        <div className="mt-5 pt-4 border-t border-border/50">
                            <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-3 flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-blue-500/50" />
                                References
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {message.sources.map((source, i) => (
                                    <div key={i} className="flex items-center gap-1.5 text-[11px] bg-secondary/30 hover:bg-secondary/50 border border-border px-2.5 py-1.5 rounded-lg text-foreground/80 transition-all cursor-default hover:border-blue-500/30 group/src">
                                        <FileText size={10} className="text-blue-500/70 group-hover/src:text-blue-500 transition-colors" />
                                        <span className="truncate max-w-[150px]">{source.split('/').pop()}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </motion.div>
    );
};

