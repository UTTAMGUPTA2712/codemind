import { useState, useEffect, useCallback } from 'react';
import { getDB } from '../../database/db';

export interface Project {
    id?: number;
    name: string;
    path: string;
    last_opened?: string;
}

export function useRecentProjects() {
    const [recents, setRecents] = useState<Project[]>([]);

    const loadRecents = useCallback(async () => {
        try {
            const db = await getDB();
            const results = await db.select<Project[]>(
                'SELECT * FROM projects ORDER BY last_opened DESC LIMIT 10'
            );
            setRecents(results);
        } catch (error) {
            console.error('Failed to load recent projects:', error);
        }
    }, []);

    useEffect(() => {
        loadRecents();
    }, [loadRecents]);

    const addProject = async (path: string) => {
        try {
            const db = await getDB();
            const name = path.split(/[/\\]/).pop() || path;

            // Upsert in SQLite
            await db.execute(
                `INSERT INTO projects (path, name, last_opened) 
                 VALUES ($1, $2, CURRENT_TIMESTAMP)
                 ON CONFLICT(path) DO UPDATE SET last_opened = CURRENT_TIMESTAMP`,
                [path, name]
            );

            await loadRecents();
        } catch (error) {
            console.error('Failed to add project:', error);
        }
    };

    const removeProject = async (path: string) => {
        try {
            const db = await getDB();
            await db.execute('DELETE FROM projects WHERE path = $1', [path]);
            await loadRecents();
        } catch (error) {
            console.error('Failed to remove project:', error);
        }
    };

    return {
        recents,
        addProject,
        removeProject,
        refresh: loadRecents
    };
}
