export interface VectorRecord {
    id: string;
    path: string;
    chunk: string;
    embedding: number[];
}

export class VectorStore {
    private records: VectorRecord[] = [];

    add(records: VectorRecord[]) {
        this.records.push(...records);
    }

    clear() {
        this.records = [];
    }

    async search(queryEmbedding: number[], topK: number = 5, minScore: number = 0.5): Promise<VectorRecord[]> {
        if (this.records.length === 0) return [];

        const similarities = this.records.map(record => ({
            ...record,
            score: this.cosineSimilarity(queryEmbedding, record.embedding),
        }));

        // Sort descending by score and filter by threshold
        return similarities
            .filter(record => record.score >= minScore)
            .sort((a, b) => b.score - a.score)
            .slice(0, topK);
    }

    private cosineSimilarity(a: number[], b: number[]): number {
        let dotProduct = 0;
        let normA = 0;
        let normB = 0;

        for (let i = 0; i < a.length; i++) {
            dotProduct += a[i] * b[i];
            normA += a[i] * a[i];
            normB += b[i] * b[i];
        }

        return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
    }
}

export const vectorStore = new VectorStore();
