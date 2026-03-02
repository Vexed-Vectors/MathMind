import Database from 'better-sqlite3';

const db = new Database('mathmind.db');

// Initialize database schema
db.exec(`
  CREATE TABLE IF NOT EXISTS stacks (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS chats (
    id TEXT PRIMARY KEY,
    stack_id TEXT,
    title TEXT NOT NULL,
    summary TEXT,
    concepts TEXT, -- JSON string
    fingerprint TEXT, -- JSON string
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (stack_id) REFERENCES stacks(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    chat_id TEXT NOT NULL,
    role TEXT NOT NULL, -- 'user' or 'model'
    content TEXT NOT NULL,
    file_url TEXT,
    file_mime_type TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS chat_connections (
    id TEXT PRIMARY KEY,
    source_chat_id TEXT NOT NULL,
    target_chat_id TEXT NOT NULL,
    relationship_type TEXT NOT NULL, -- 'SAME_TOPIC', 'ONE_FOLLOWS_FROM_OTHER', 'RELATED'
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (source_chat_id) REFERENCES chats(id) ON DELETE CASCADE,
    FOREIGN KEY (target_chat_id) REFERENCES chats(id) ON DELETE CASCADE
  );
`);

export default db;
