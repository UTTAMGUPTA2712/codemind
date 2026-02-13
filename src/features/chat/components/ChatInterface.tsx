import React, { useState, useRef, useEffect } from 'react';
import { Send, Square } from 'lucide-react';
import { Message } from '../hooks/useChat';
import { MessageBubble } from './MessageBubble';
import { GreetingHeader } from './GreetingHeader';
import { clsx } from 'clsx';

interface ChatInterfaceProps {
    messages: Message[];
    isLoading: boolean;
    sendMessage: (text: string) => Promise<void>;
    onStop?: () => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({ messages, isLoading, sendMessage, onStop }) => {
    const [input, setInput] = useState('');
    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (messages.length > 0) {
            bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (input.trim() && !isLoading) {
            sendMessage(input);
            setInput('');
        }
    };

    const isEmpty = messages.length === 0;

    return (
        <div className="flex flex-col h-full relative">

            {/* Messages Area */}
            <div className={clsx(
                "flex-1 overflow-y-auto custom-scrollbar transition-all duration-300",
                isEmpty ? "hidden" : "p-4 space-y-6 pb-32"
            )}>
                {!isEmpty && (
                    <>
                        {messages.map((msg, idx) => (
                            <MessageBubble
                                key={idx}
                                message={msg}
                                isLast={idx === messages.length - 1}
                            />
                        ))}
                        <div ref={bottomRef} />
                    </>
                )}
            </div>

            {/* Input Area */}
            <div className={clsx(
                "w-full transition-all duration-500 ease-in-out",
                isEmpty ? "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 max-w-2xl px-4" : "absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-background via-background to-transparent"
            )}>
                <div className={clsx(
                    "mx-auto transition-all duration-500",
                    isEmpty ? "w-full flex flex-col items-center gap-6" : "max-w-3xl"
                )}>
                    {isEmpty && <GreetingHeader />}

                    <div className="w-full">
                        <form onSubmit={handleSubmit} className="relative">
                            <div className="relative flex flex-col bg-[var(--card)] rounded-xl border border-[var(--border)] shadow-sm focus-within:ring-1 focus-within:ring-[var(--ring)] transition-all overflow-hidden">
                                <textarea
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                            e.preventDefault();
                                            handleSubmit(e);
                                        }
                                    }}
                                    disabled={isLoading}
                                    placeholder="How can I help you today?"
                                    className="w-full bg-transparent border-none px-4 py-4 text-foreground placeholder:text-muted-foreground focus:ring-0 focus:outline-none resize-none min-h-[60px] max-h-[200px]"
                                    rows={1}
                                />
                                <div className="flex items-center justify-between px-2 pb-2">
                                    <div className="flex items-center gap-2">
                                        {/* Optional buttons */}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {isLoading && onStop && (
                                            <button
                                                type="button"
                                                onClick={onStop}
                                                className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors border border-red-500/20 group"
                                            >
                                                <Square size={12} className="fill-current animate-pulse group-hover:animate-none" />
                                                <span className="text-[10px] font-bold uppercase tracking-wider">Stop</span>
                                            </button>
                                        )}
                                        <button
                                            type="submit"
                                            disabled={!input.trim() || isLoading}
                                            className="p-1.5 bg-[var(--foreground)] text-[var(--background)] rounded-lg disabled:opacity-50 transition-colors hover:opacity-90"
                                        >
                                            <Send size={16} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </form>

                        {!isEmpty && (
                            <div className="text-center mt-2">
                                <p className="text-[10px] text-muted-foreground">AI can make mistakes. Please double check responses.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Empty State Footer/Disclaimer */}
            {isEmpty && (
                <div className="absolute bottom-4 left-0 right-0 text-center">
                    {/* Optional buttons or chips could go here */}
                </div>
            )}
        </div>
    );
};
