
import Database from '@tauri-apps/plugin-sql'

let db = null

export async function initDatabase() {
  if (db) return db

  db = await Database.load('sqlite:localmind.db')

  await db.execute('PRAGMA foreign_keys = ON')

  // Create chats table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS chats (
      id INTEGER PRIMARY KEY,
      title TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `)

  // Create messages table with sender role
  await db.execute(`
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY,
      chat_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE
    )
  `)

  // Safely upgrade an existing messages table
  const columns = await db.select('PRAGMA table_info(messages)')

  const hasRoleColumn = columns.some(
    column => column.name === 'role'
  )

  if (!hasRoleColumn) {
    await db.execute(`
      ALTER TABLE messages
      ADD COLUMN role TEXT NOT NULL DEFAULT 'user'
    `)
  }

  console.log('LocalMind database initialized successfully.')

  return db
}
