import { useState, useEffect } from 'react';
import { ollamaService } from '../../indexing/services/OllamaService';
import { vectorStore } from '../../indexing/services/VectorStore';
import { useSettings } from '../../settings/hooks/useSettings';
import { getDB } from '../../database/db';

export interface Message {
    id?: number;
    role: 'user' | 'assistant';
    content: string;
    sources?: string[];
    created_at?: string;
}

export interface Conversation {
    id: number;
    project_id: number;
    title: string;
    created_at: string;
}

export function useChat(projectId?: number, conversationId?: number | null) {
    const { settings } = useSettings();
    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [activeConversationId, setActiveConversationId] = useState<number | null>(conversationId || null);

    // Load conversation list when project changes
    useEffect(() => {
        if (projectId) {
            loadConversations(projectId);
        } else {
            setConversations([]);
        }
    }, [projectId]);

    // Load messages when conversationId changes
    useEffect(() => {
        if (conversationId) {
            setActiveConversationId(conversationId);
            loadConversationMessages(conversationId);
        } else if (projectId && !conversationId) {
            // If we have a project but no specific conversationId, 
            // we might want to default to the latest or stay in "New Chat" state
            // For now, let's just clear messages if no ID is provided (New Chat state)
            setMessages([]);
            setActiveConversationId(null);
        }
    }, [conversationId, projectId]);

    const loadConversations = async (pId: number) => {
        try {
            const db = await getDB();
            const results = await db.select<Conversation[]>(
                'SELECT * FROM conversations WHERE project_id = $1 ORDER BY created_at DESC',
                [pId]
            );
            setConversations(results);
        } catch (error) {
            console.error('Failed to load conversations:', error);
        }
    };

    const loadConversationMessages = async (convId: number) => {
        try {
            const db = await getDB();
            const results = await db.select<Message[]>(
                'SELECT * FROM messages WHERE conversation_id = $1 ORDER BY created_at ASC',
                [convId]
            );
            setMessages(results);
        } catch (error) {
            console.error('Failed to load messages:', error);
        }
    };

    const updateConversationTitle = async (convId: number, firstMessage: string) => {
        try {
            const db = await getDB();
            const title = firstMessage.length > 30 ? firstMessage.substring(0, 30) + '...' : firstMessage;
            await db.execute(
                'UPDATE conversations SET title = $1 WHERE id = $2',
                [title, convId]
            );
            if (projectId) loadConversations(projectId);
        } catch (error) {
            console.error('Failed to update conversation title:', error);
        }
    };

    const sendMessage = async (text: string) => {
        if (!settings.chatModel || !settings.embeddingModel) {
            setMessages(prev => [...prev, { role: 'user', content: text }, { role: 'assistant', content: 'Please configure models in settings first.' }]);
            return;
        }

        if (!projectId) {
            setMessages(prev => [...prev, { role: 'user', content: text }, { role: 'assistant', content: 'Please open a project first.' }]);
            return;
        }

        let convId = activeConversationId;
        const db = await getDB();

        // If no active conversation, create a new one
        if (!convId) {
            const result = await db.execute(
                'INSERT INTO conversations (project_id, title) VALUES ($1, $2)',
                [projectId, 'New Conversation']
            );
            convId = result.lastInsertId as number;
            setActiveConversationId(convId);
            // Updating title with the first message
            await updateConversationTitle(convId, text);
        }

        // Add user message locally
        const userMessage: Message = { role: 'user', content: text };
        setMessages(prev => [...prev, userMessage]);
        setIsLoading(true);

        // Save user message to DB
        await db.execute(
            'INSERT INTO messages (conversation_id, role, content) VALUES ($1, $2, $3)',
            [convId, 'user', text]
        );

        try {
            const queryEmbedding = await ollamaService.generateEmbedding(text, settings.embeddingModel);
            const context = await vectorStore.search(queryEmbedding, 5, 0.4);
            const sources = Array.from(new Set(context.map(c => c.path)));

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

            // Save assistant message to DB
            await db.execute(
                'INSERT INTO messages (conversation_id, role, content) VALUES ($1, $2, $3)',
                [convId, 'assistant', assistantMessage]
            );

        } catch (error) {
            console.error('Error in chat:', error);
            setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, an error occurred.' }]);
        } finally {
            setIsLoading(false);
        }
    };

    return {
        messages,
        isLoading,
        sendMessage,
        conversations,
        activeConversationId
    };
}
