import ollama from 'ollama/browser';

// Ensure we point to the default localhost
// In some environments, this might default differently
// ollama.config({ host: 'http://127.0.0.1:11434' }); 
// Note: ollama-js browser build usually defaults to current origin if not specified, 
// or has specific logic. Let's force it if possible or leave as imported.
// Actually, for browser usage, we often need to ensure CORS is allowed on the Ollama server.


export interface OllamaResponse {
    message: {
        role: string;
        content: string;
    };
}

export class OllamaService {
    async generateEmbedding(prompt: string, model: string): Promise<number[]> {
        try {
            const response = await ollama.embeddings({
                model,
                prompt,
            });
            return response.embedding;
        } catch (error) {
            console.error('Error generating embedding:', error);
            throw error;
        }
    }

    async chat(messages: { role: string; content: string }[], model: string, onChunk?: (chunk: string) => void, signal?: AbortSignal): Promise<void> {
        try {
            const response = await ollama.chat({
                model,
                messages,
                stream: true,
            });

            // Signal check if possible or manually break the loop
            for await (const part of response) {
                if (signal?.aborted) {
                    console.log('Chat generation aborted');
                    break;
                }
                if (onChunk) {
                    onChunk(part.message.content);
                }
            }
        } catch (error: any) {
            if (error.name === 'AbortError' || signal?.aborted) {
                console.log('Chat generation aborted (caught error)');
                return;
            }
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
            // If model is empty, it doesn't exist
            if (!model) return false;

            const response = await ollama.list();
            return response.models.some(m => m.name === model || m.name.startsWith(model + ':'));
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
}


export const ollamaService = new OllamaService();
