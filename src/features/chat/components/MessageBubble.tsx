import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Message } from '../hooks/useChat';
import { User, Bot, FileText } from 'lucide-react';
import { clsx } from 'clsx';

interface MessageBubbleProps {
    message: Message;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
    const isUser = message.role === 'user';

    return (
        <div className={clsx("flex gap-4 p-4", isUser ? "bg-gray-50 dark:bg-gray-900" : "bg-white dark:bg-black")}>
            <div className={clsx("w-8 h-8 rounded-full flex items-center justify-center shrink-0", isUser ? "bg-blue-100 text-blue-600" : "bg-green-100 text-green-600")}>
                {isUser ? <User size={18} /> : <Bot size={18} />}
            </div>
            <div className="flex-1 overflow-hidden">
                <div className="prose dark:prose-invert max-w-none">
                    <ReactMarkdown>{message.content}</ReactMarkdown>
                </div>
                {message.sources && message.sources.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                        <p className="text-xs font-semibold text-gray-500 mb-2">Sources:</p>
                        <div className="flex flex-wrap gap-2">
                            {message.sources.map((source, i) => (
                                <div key={i} className="flex items-center gap-1 text-xs bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded text-gray-600 dark:text-gray-300">
                                    <FileText size={12} />
                                    <span className="truncate max-w-[200px]">{source.split('/').pop()}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
