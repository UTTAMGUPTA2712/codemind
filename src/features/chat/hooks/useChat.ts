import { useState } from 'react';
import { ollamaService } from '../../indexing/services/OllamaService';
import { vectorStore } from '../../indexing/services/VectorStore';
import { useSettings } from '../../settings/hooks/useSettings';

export interface Message {
    role: 'user' | 'assistant';
    content: string;
    sources?: string[];
}

export function useChat() {
    const { settings } = useSettings();
    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    const sendMessage = async (text: string) => {
        if (!settings.chatModel || !settings.embeddingModel) {
            setMessages(prev => [...prev, { role: 'user', content: text }, { role: 'assistant', content: 'Please configure models in settings first.' }]);
            return;
        }

        // Add user message
        const userMessage: Message = { role: 'user', content: text };
        setMessages(prev => [...prev, userMessage]);
        setIsLoading(true);

        try {
            // 1. Get embedding for query
            const queryEmbedding = await ollamaService.generateEmbedding(text, settings.embeddingModel);

            // 2. Search vector store (threshold 0.4 to filter irrelevant context)
            const context = await vectorStore.search(queryEmbedding, 5, 0.4);
            const sources = Array.from(new Set(context.map(c => c.path)));

            // 3. Construct prompt
            const contextBlock = context.map(c => `File: ${c.path}\nContent:\n${c.chunk}`).join('\n---\n');
            const systemPrompt = `You are an intelligent coding assistant. 
You have been provided with code snippets from the codebase that MIGHT be relevant to the user's query.
Your task is to:
1. Analyze the provided context.
2. Determine which parts of the context are actually relevant to the question.
3. Answer the user's question using ONLY the relevant information.
4. If the context does not contain the answer, say so.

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
            ], settings.chatModel, (chunk) => {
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
