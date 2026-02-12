import ollama from 'ollama/browser';

const EMBEDDING_MODEL = 'nomic-embed-text';
const CHAT_MODEL = 'qwen2.5-coder:14b'; // Default, can be configurable

export interface OllamaResponse {
    message: {
        role: string;
        content: string;
    };
}

export class OllamaService {
    async generateEmbedding(prompt: string): Promise<number[]> {
        try {
            const response = await ollama.embeddings({
                model: EMBEDDING_MODEL,
                prompt,
            });
            return response.embedding;
        } catch (error) {
            console.error('Error generating embedding:', error);
            throw error;
        }
    }

    async chat(messages: { role: string; content: string }[], onChunk?: (chunk: string) => void): Promise<void> {
        try {
            const response = await ollama.chat({
                model: CHAT_MODEL,
                messages,
                stream: true,
            });

            for await (const part of response) {
                if (onChunk) {
                    onChunk(part.message.content);
                }
            }
        } catch (error) {
            console.error('Error in chat:', error);
            throw error;
        }
    }

    async listModels(): Promise<string[]> {
        try {
            const response = await ollama.list();
            return response.models.map(m => m.name);
        } catch (error) {
            console.error('Error listing models:', error);
            return [];
        }
    }

    async checkModelExists(model: string): Promise<boolean> {
        try {
            const response = await ollama.list();
            return response.models.some(m => m.name.startsWith(model));
        } catch (error) {
            console.error('Error listing models:', error);
            return false;
        }
    }

    async pullModel(model: string, onProgress?: (progress: number, status: string) => void): Promise<void> {
        try {
            const response = await ollama.pull({
                model,
                stream: true,
            });

            for await (const part of response) {
                if (onProgress) {
                    let percent = 0;
                    if (part.total && part.completed) {
                        percent = Math.round((part.completed / part.total) * 100);
                    }
                    onProgress(percent, part.status);
                }
            }
        } catch (error) {
            console.error(`Error pulling model ${model}:`, error);
            throw error;
        }
    }

    get embeddingModel() {
        return EMBEDDING_MODEL;
    }

    get chatModel() {
        return CHAT_MODEL;
    }
}


export const ollamaService = new OllamaService();
