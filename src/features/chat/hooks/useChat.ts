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

export function useChat(projectId?: number, conversationId?: number | null, onConversationCreated?: (id: number) => void) {
    const { settings } = useSettings();
    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [conversations, setConversations] = useState<Conversation[]>([]);

    const getGeneralProjectId = async () => {
        const db = await getDB();
        const results = await db.select<{ id: number }[]>('SELECT id FROM projects WHERE path = "__general__"');
        return results[0]?.id;
    };

    // Load conversation list when project changes
    useEffect(() => {
        const load = async () => {
            const pId = projectId || await getGeneralProjectId();
            if (pId) {
                console.log(`[useChat] Loading conversations for project ${pId} ${!projectId ? '(General)' : ''}`);
                loadConversations(pId);
            }
        };
        load();
    }, [projectId]);

    // Load messages when conversationId or projectId changes
    useEffect(() => {
        if (conversationId) {
            console.log(`[useChat] Loading messages for conversation ${conversationId}`);
            loadConversationMessages(conversationId);
        } else {
            console.log('[useChat] No conversation selected, clearing messages');
            setMessages([]);
        }
    }, [conversationId, projectId]);

    const loadConversations = async (pId: number) => {
        try {
            const db = await getDB();
            const results = await db.select<Conversation[]>(
                'SELECT * FROM conversations WHERE project_id = $1 ORDER BY created_at DESC',
                [pId]
            );
            console.log(`[useChat] Found ${results.length} conversations for project ${pId}`);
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
            const pId = projectId || await getGeneralProjectId();
            if (pId) loadConversations(pId);
        } catch (error) {
            console.error('Failed to update conversation title:', error);
        }
    };

    const sendMessage = async (text: string) => {
        if (!settings.chatModel || !settings.embeddingModel) {
            setMessages(prev => [...prev, { role: 'user', content: text }, { role: 'assistant', content: 'Please configure models in settings first.' }]);
            return;
        }

        const effectiveProjectId = projectId || await getGeneralProjectId();
        if (!effectiveProjectId) {
            setMessages(prev => [...prev, { role: 'user', content: text }, { role: 'assistant', content: 'Database error: Could not find general project.' }]);
            return;
        }

        let convId = conversationId;
        const db = await getDB();

        // If no active conversation, create a new one
        if (!convId) {
            try {
                const result = await db.execute(
                    'INSERT INTO conversations (project_id, title) VALUES ($1, $2)',
                    [effectiveProjectId, 'New Conversation']
                );
                convId = result.lastInsertId as number;
                console.log(`[useChat] Created new conversation ${convId} for project ${effectiveProjectId}`);
                if (onConversationCreated) onConversationCreated(convId);
                // Updating title with the first message
                await updateConversationTitle(convId, text);
            } catch (error) {
                console.error('Failed to create conversation:', error);
                return;
            }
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
            let context: any[] = [];
            let sources: string[] = [];

            const genId = await getGeneralProjectId();

            // Only search vector store if we have a real project (not general)
            if (projectId && projectId !== genId) {
                const queryEmbedding = await ollamaService.generateEmbedding(text, settings.embeddingModel);
                context = await vectorStore.search(queryEmbedding, 5, 0.4);
                sources = Array.from(new Set(context.map(c => c.path)));
            }

            const isGeneral = !projectId || projectId === genId;
            const contextBlock = context.length > 0
                ? "Context:\n" + context.map(c => `File: ${c.path}\nContent:\n${c.chunk}`).join('\n---\n')
                : "No codebase context provided. Answer based on your general knowledge.";

            const systemPrompt = `You are CodeMind, an intelligent AI, a world-class computer science engineer focused on clean, production-ready code.
You MUST structure your responses using the following XML tags:

<thinking>
Visible only for your internal reasoning process. Analyze the query, identify constraints, and reflect on the best approach.
</thinking>

<plan>
Outline the steps you will take to address the request.
</plan>

<explanation>
A concise explanation of your findings or logic.
</explanation>

<response>
Your final answer, code, or results.
</response>

${!isGeneral ? "You have been provided with code snippets from the codebase that MIGHT be relevant to the user's query." : "You are in general chat mode without specific codebase context."}

Rules:
1. ALWAYS use the tags in the order shown above.
2. DO NOT include any text outside these tags.
3. Be precise, structured, and helpful.
4. If code is requested, put it inside markdown blocks within the <response> tag.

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
                    if (newMessages.length > 0) {
                        const lastMsg = newMessages[newMessages.length - 1];
                        if (lastMsg.role === 'assistant') {
                            lastMsg.content = assistantMessage;
                        }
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
        conversations
    };
}
