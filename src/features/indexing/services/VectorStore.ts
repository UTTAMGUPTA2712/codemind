import { getDB } from '../../database/db';

export interface VectorRecord {
    id?: number;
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

    async save(projectId: number) {
        try {
            const db = await getDB();

            // Save each record to DB
            for (const record of this.records) {
                await db.execute(
                    `INSERT INTO embeddings (project_id, file_path, content, embedding) 
                     VALUES ($1, $2, $3, $4)
                     ON CONFLICT(project_id, file_path) DO UPDATE SET content = $3, embedding = $4`,
                    [projectId, record.path, record.chunk, JSON.stringify(record.embedding)]
                );
            }
            console.log('Index saved to DB for project', projectId);
        } catch (error) {
            console.error('Failed to save index to DB:', error);
        }
    }

    async load(projectId: number): Promise<boolean> {
        try {
            const db = await getDB();
            // Always clear current records before loading new ones
            this.clear();

            const results = await db.select<{ file_path: string, content: string, embedding: string }[]>(
                'SELECT file_path, content, embedding FROM embeddings WHERE project_id = $1',
                [projectId]
            );

            if (results.length > 0) {
                this.records = results.map((r: { file_path: string, content: string, embedding: string }) => ({
                    path: r.file_path,
                    chunk: r.content,
                    embedding: JSON.parse(r.embedding)
                }));
                console.log('Index loaded from DB for project', projectId);
                return true;
            } else {
                console.log('No index found in DB for project', projectId);
                return false;
            }
        } catch (error) {
            console.error('Failed to load index from DB:', error);
            this.clear(); // Ensure clear on error too
        }
        return false;
    }
    async searchGlobal(queryEmbedding: number[], topK: number = 5, minScore: number = 0.5): Promise<(VectorRecord & { projectId: number })[]> {
        try {
            const db = await getDB();
            const results = await db.select<{ project_id: number, file_path: string, content: string, embedding: string }[]>(
                'SELECT project_id, file_path, content, embedding FROM embeddings'
            );

            if (results.length === 0) return [];

            const allRecords = results.map(r => ({
                projectId: r.project_id,
                path: r.file_path,
                chunk: r.content,
                embedding: JSON.parse(r.embedding)
            }));

            const similarities = allRecords.map(record => ({
                ...record,
                score: this.cosineSimilarity(queryEmbedding, record.embedding),
            }));

            return similarities
                .filter(record => record.score >= minScore)
                .sort((a, b) => b.score - a.score)
                .slice(0, topK);
        } catch (error) {
            console.error('Failed to search global index:', error);
            return [];
        }
    }
}

export const vectorStore = new VectorStore();
