import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Message } from '../hooks/useChat';
import { User, Bot, FileText, Copy, Check } from 'lucide-react';
import { clsx } from 'clsx';
import { motion } from 'framer-motion';

interface MessageBubbleProps {
    message: Message;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
    const isUser = message.role === 'user';

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={clsx("flex gap-4 max-w-4xl mx-auto", isUser ? "flex-row-reverse" : "flex-row")}
        >
            <div className={clsx(
                "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-sm",
                isUser ? "bg-blue-600 text-white" : "bg-card border border-border text-foreground"
            )}>
                {isUser ? <User size={16} /> : <Bot size={16} />}
            </div>

            <div className={clsx(
                "flex-1 overflow-hidden p-4 rounded-2xl shadow-sm border",
                isUser
                    ? "bg-blue-600/10 border-blue-600/20 text-foreground rounded-tr-sm"
                    : "bg-card border-border text-card-foreground rounded-tl-sm"
            )}>
                <div className="prose prose-invert prose-sm max-w-none prose-p:leading-relaxed prose-pre:bg-zinc-900 prose-pre:border prose-pre:border-zinc-800">
                    <ReactMarkdown>{message.content}</ReactMarkdown>
                </div>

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
