import { useState } from 'react';
import { fileService } from '../../code-base/services/FileService';
import { ollamaService } from '../services/OllamaService';
import { vectorStore, VectorRecord } from '../services/VectorStore';
import { useSettings } from '../../settings/hooks/useSettings';

const CHUNK_SIZE = 500; // characters (approx)
const CHUNK_OVERLAP = 50;

export function useIndexer() {
    const { settings } = useSettings();
    const [isIndexing, setIsIndexing] = useState(false);
    const [progress, setProgress] = useState(0); // 0 to 100
    const [statusMessage, setStatusMessage] = useState('');

    const indexFiles = async (files: string[], projectId: number, rootPath?: string) => {
        if (!settings.embeddingModel) {
            setStatusMessage('Error: No embedding model configured.');
            return;
        }

        setIsIndexing(true);
        setProgress(0);
        setStatusMessage('Starting indexing...');
        vectorStore.clear();

        const totalFiles = files.length;
        let processed = 0;

        for (const file of files) {
            try {
                processed++;
                const displayPath = rootPath ? file.replace(rootPath, '').replace(/^[/\\]/, '') : (file.split(/[/\\]/).pop() || file);
                setStatusMessage(`[${processed}/${totalFiles}] ${displayPath}`);

                const content = await fileService.readFile(file);

                // Simple chunking
                const chunks = splitIntoChunks(content, CHUNK_SIZE, CHUNK_OVERLAP);
                const records: VectorRecord[] = [];

                for (const chunk of chunks) {
                    // Generate embedding
                    const embedding = await ollamaService.generateEmbedding(chunk, settings.embeddingModel);
                    records.push({
                        path: file,
                        chunk,
                        embedding
                    });
                }

                vectorStore.add(records);
            } catch (error) {
                console.error(`Error indexing file ${file}:`, error);
            }

            setProgress(Math.round((processed / totalFiles) * 100));
        }

        await vectorStore.save(projectId); // Save after indexing
        setIsIndexing(false);
        setStatusMessage('Indexing complete!');
    };

    return { isIndexing, progress, statusMessage, indexFiles };
}

function splitIntoChunks(text: string, size: number, overlap: number): string[] {
    const chunks: string[] = [];
    let start = 0;
    while (start < text.length) {
        const end = Math.min(start + size, text.length);
        chunks.push(text.slice(start, end));
        start += size - overlap;
    }
    return chunks;
}
