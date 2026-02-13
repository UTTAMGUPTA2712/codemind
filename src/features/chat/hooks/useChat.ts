import { useState, useEffect, useRef } from 'react';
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
    const [isGlobalSearch, setIsGlobalSearch] = useState(false);
    const abortControllerRef = useRef<AbortController | null>(null);
    const justCreatedConversationId = useRef<number | null>(null);

    const getGeneralProjectId = async () => {
        const db = await getDB();
        const results = await db.select<{ id: number }[]>('SELECT id FROM projects WHERE path = "__general__"');
        return results[0]?.id;
    };

    const stopGeneration = () => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
            abortControllerRef.current = null;
            setIsLoading(false);
        }
    };

    // Clean up on unmount
    useEffect(() => {
        return () => {
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
            }
        };
    }, []);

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
            // Fix: If we just created this conversation locally, don't reload from DB immediately
            // as it might overwrite the optimistic/streaming state.
            if (conversationId === justCreatedConversationId.current) {
                console.log(`[useChat] Skipping load for just-created conversation ${conversationId}`);
                justCreatedConversationId.current = null;
                return;
            }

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

                // Mark this conversation as just created locally so we don't overwrite state with empty DB load
                justCreatedConversationId.current = convId;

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

        // Reset abort controller for new request
        abortControllerRef.current = new AbortController();

        // Save user message to DB
        await db.execute(
            'INSERT INTO messages (conversation_id, role, content) VALUES ($1, $2, $3)',
            [convId, 'user', text]
        );

        try {
            let context: any[] = [];
            let sources: string[] = [];

            const genId = await getGeneralProjectId();

            // Search logic: if globalSearch is ON, search all projects. 
            // Otherwise, search current project if it's not general.
            if (isGlobalSearch) {
                const queryEmbedding = await ollamaService.generateEmbedding(text, settings.embeddingModel);
                context = await vectorStore.searchGlobal(queryEmbedding, 8, 0.4);
                sources = Array.from(new Set(context.map(c => c.path)));
            } else if (projectId && projectId !== genId) {
                const queryEmbedding = await ollamaService.generateEmbedding(text, settings.embeddingModel);
                context = await vectorStore.search(queryEmbedding, 5, 0.4);
                sources = Array.from(new Set(context.map(c => c.path)));
            }

            const isGeneral = !projectId || projectId === genId;
            const contextBlock = context.length > 0
                ? "Context:\n" + context.map(c => `File: ${c.path} (Project: ${c.projectId || 'Current'})\nContent:\n${c.chunk}`).join('\n---\n')
                : "No codebase context provided. Answer based on your general knowledge.";

            const systemPrompt = `You are CodeMind, a world-class software engineer.
You MUST ALWAYS use the following XML tags to structure your response. Failing to use these tags correctly is a failure of your mission.

STRUCTURE:
<thinking>
Identify the intent of the user. List the technical steps needed. Self-correct if you initially propose a suboptimal path.
</thinking>

<plan>
1. Step one
2. Step two
...
</plan>

<explanation>
Briefly explain the logic or the code provided.
</explanation>

<response>
The final answer or code. Use markdown blocks for code.
</response>

EXAMPLE RESPONSE:
<thinking>
The user wants to know how to center a div. I will suggest using Flexbox.
</thinking>
<plan>
1. Create a container div.
2. Apply display: flex, justify-content: center, and align-items: center.
</plan>
<explanation>
Flexbox is the modern and most robust way to center elements.
</explanation>
<response>
\`\`\`css
.container {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
}
\`\`\`
</response>

RULES:
1. ONLY use <thinking>, <plan>, and <explanation> if the query is complex or requires multi-step logic.
2. For simple greetings (e.g., "Hi", "Hello") or very direct questions, you MAY skip <thinking>, <plan>, and <explanation> and provide ONLY the <response>.
3. The <response> tag is ALWAYS mandatory and contains your final answer.
4. DO NOT include any text outside the XML tags.
5. The tags MUST be in this exact order: <thinking> -> <plan> -> <explanation> -> <response>.

${!isGeneral || isGlobalSearch ? "Relevant Code Context:\n" + contextBlock : "You are in general chat mode. No specific codebase context provided."}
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
            }, abortControllerRef.current.signal);

            // Save assistant message to DB (if not aborted mid-way and we want partial saves, or just final)
            // If aborted, assistantMessage might be partial.
            await db.execute(
                'INSERT INTO messages (conversation_id, role, content) VALUES ($1, $2, $3)',
                [convId, 'assistant', assistantMessage]
            );

        } catch (error: any) {
            if (error.name === 'AbortError') {
                console.log('Chat aborted by user');
            } else {
                console.error('Error in chat:', error);
                setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, an error occurred.' }]);
            }
        } finally {
            setIsLoading(false);
            abortControllerRef.current = null;
        }
    };

    return {
        messages,
        isLoading,
        sendMessage,
        stopGeneration,
        conversations,
        isGlobalSearch,
        setIsGlobalSearch
    };
}

