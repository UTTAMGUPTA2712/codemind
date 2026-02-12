import { useState } from 'react';
import { ollamaService } from '../../indexing/services/OllamaService';
import { vectorStore } from '../../indexing/services/VectorStore';

export interface Message {
    role: 'user' | 'assistant';
    content: string;
    sources?: string[];
}

export function useChat() {
    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    const sendMessage = async (text: string) => {
        // Add user message
        const userMessage: Message = { role: 'user', content: text };
        setMessages(prev => [...prev, userMessage]);
        setIsLoading(true);

        try {
            // 1. Get embedding for query
            const queryEmbedding = await ollamaService.generateEmbedding(text);

            // 2. Search vector store
            const context = await vectorStore.search(queryEmbedding, 5);
            const sources = Array.from(new Set(context.map(c => c.path)));

            // 3. Construct prompt
            const contextBlock = context.map(c => `File: ${c.path}\nContent:\n${c.chunk}`).join('\n---\n');
            const systemPrompt = `You are a helpful coding assistant. Use the following context to answer the user's question. 
If the answer is not in the context, say so. 
Context:
${contextBlock}
`;

            // 4. Call LLM
            let assistantMessage = '';
            setMessages(prev => [...prev, { role: 'assistant', content: '', sources }]);

            await ollamaService.chat([
                { role: 'system', content: systemPrompt },
                ...messages.map(m => ({ role: m.role, content: m.content })),
                { role: 'user', content: text }
            ], (chunk) => {
                assistantMessage += chunk;
                setMessages(prev => {
                    const newMessages = [...prev];
                    const lastMsg = newMessages[newMessages.length - 1];
                    if (lastMsg.role === 'assistant') {
                        lastMsg.content = assistantMessage;
                    }
                    return newMessages;
                });
            });

        } catch (error) {
            console.error('Error in chat:', error);
            setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, an error occurred.' }]);
        } finally {
            setIsLoading(false);
        }
    };

    const clearMessages = () => {
        setMessages([]);
    };

    return { messages, isLoading, sendMessage, clearMessages };
}
