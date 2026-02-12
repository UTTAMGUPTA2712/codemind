import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip } from 'lucide-react';
import { Message } from '../hooks/useChat';
import { MessageBubble } from './MessageBubble';
import { GreetingHeader } from './GreetingHeader';
import { clsx } from 'clsx';

interface ChatInterfaceProps {
    messages: Message[];
    isLoading: boolean;
    sendMessage: (text: string) => Promise<void>;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({ messages, isLoading, sendMessage }) => {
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
                isEmpty ? "flex flex-col items-center justify-center p-0" : "p-4 space-y-6 pb-32"
            )}>
                {isEmpty ? (
                    <div className="w-full max-w-3xl px-4 flex flex-col items-center">
                        <GreetingHeader />
                    </div>
                ) : (
                    <>
                        {messages.map((msg, idx) => (
                            <MessageBubble key={idx} message={msg} />
                        ))}
                        <div ref={bottomRef} />
                    </>
                )}
            </div>

            {/* Input Area */}
            <div className={clsx(
                "w-full transition-all duration-500 ease-in-out",
                isEmpty ? "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 mt-16 max-w-2xl px-4" : "fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-background via-background to-transparent md:pl-[280px]" // md:pl-[280px] to account for sidebar width if fixed, but here we are in the main section. actually page.tsx layout handles the sidebar, so this is inside the flex-1 section.
            )}>
                {/* 
                    Wait, if we use fixed positioning for the bottom input, it might overlap with the sidebar if we are not careful.
                    Better to keep it sticky or absolute bottom of the container. 
                    If the container is relative, absolute bottom works.
                 */}
                <div className={clsx(
                    "mx-auto transition-all duration-500",
                    isEmpty ? "w-full" : "max-w-3xl"
                )}>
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
                                <button type="button" className="p-2 text-muted-foreground hover:text-foreground rounded-lg transition-colors">
                                    <Paperclip size={18} />
                                </button>
                                <button
                                    type="submit"
                                    disabled={!input.trim() || isLoading}
                                    className="p-1.5 bg-[var(--foreground)] text-[var(--background)] rounded-lg disabled:opacity-50 transition-colors hover:opacity-90"
                                >
                                    <Send size={16} />
                                </button>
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

            {/* Empty State Footer/Disclaimer */}
            {isEmpty && (
                <div className="absolute bottom-4 left-0 right-0 text-center">
                    {/* Optional buttons or chips could go here */}
                </div>
            )}
        </div>
    );
};
