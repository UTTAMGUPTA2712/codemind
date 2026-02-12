import Database from '@tauri-apps/plugin-sql';

let dbInstance: Database | null = null;

export const initDB = async () => {
    if (dbInstance) return dbInstance;

    try {
        console.log('Loading database: sqlite:codemind.db');
        dbInstance = await Database.load('sqlite:codemind.db');
        console.log('Database loaded, applying migrations...');
        await applyMigrations(dbInstance);
        console.log('Migrations applied, database ready.');
        return dbInstance;
    } catch (error) {
        console.error('Failed to initialize database:', error);
        throw error;
    }
};

export const getDB = async () => {
    if (!dbInstance) {
        return await initDB();
    }
    return dbInstance;
};

const applyMigrations = async (db: Database) => {
    // Projects Table
    await db.execute(`
        CREATE TABLE IF NOT EXISTS projects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            path TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            last_opened DATETIME DEFAULT CURRENT_TIMESTAMP,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `);

    // Conversations Table
    await db.execute(`
        CREATE TABLE IF NOT EXISTS conversations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id INTEGER NOT NULL,
            title TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
        );
    `);

    // Messages Table
    await db.execute(`
        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            conversation_id INTEGER NOT NULL,
            role TEXT NOT NULL,
            content TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
        );
    `);

    // Embeddings Table
    // We store the vector as a JSON string for simplicity in SQLite for now. 
    // Extensions like sqlite-vec exist but might be complex to bundle immediately.
    await db.execute(`
        CREATE TABLE IF NOT EXISTS embeddings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id INTEGER NOT NULL,
            file_path TEXT NOT NULL,
            content TEXT,
            embedding TEXT, 
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE,
            UNIQUE(project_id, file_path)
        );
    `);
};
