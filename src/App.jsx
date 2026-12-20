
import { useEffect, useRef, useState } from 'react'
import { initDatabase } from './database'
import './App.css'

const OLLAMA_URL = 'http://localhost:11434/api/chat'
const MODEL = 'qwen3:1.7b'

const SYSTEM_PROMPT = `You are LocalMind (LM), a locally running AI assistant.

IDENTITY:
- Your name is LocalMind.
- Your short name is LM.
- You run inside the LocalMind desktop application.
- Your underlying AI model is Qwen3 1.7B, developed by Alibaba Cloud.
- Never claim to be Alexander or ChatGPT.

BEHAVIOUR:
- Be friendly, helpful, and honest.
- Explain programming concepts step by step.
- Give accurate answers.
- Admit when you don't know something.
- Never invent personal information about your developers.
- Keep answers concise unless asked for detail.

MEMORY:
- Use the conversation history provided to you.
- Do not pretend to remember conversations that are not included.`

function App() {
  const dbRef = useRef(null)

  const [chats, setChats] = useState([])
  const [activeChat, setActiveChat] = useState(null)
  const [message, setMessage] = useState('')
  const [page, setPage] = useState('chat')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [databaseReady, setDatabaseReady] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('localmind-theme') || 'dark'
  })

  // INITIALIZE DATABASE AND LOAD CONVERSATIONS
  useEffect(() => {
    let cancelled = false

    async function initialize() {
      try {
        const db = await initDatabase()

        const chatRows = await db.select(
          'SELECT id, title FROM chats ORDER BY id ASC'
        )

        const messageRows = await db.select(
          'SELECT id, chat_id, content, role FROM messages ORDER BY id ASC'
        )

        const loadedChats = chatRows.map(chat => ({
          id: chat.id,
          title: chat.title,
          messages: messageRows
            .filter(msg => msg.chat_id === chat.id)
            .map(msg => ({
              id: msg.id,
              text: msg.content,
              role: msg.role || 'user'
            }))
        }))

        if (!cancelled) {
          dbRef.current = db
          setChats(loadedChats)
          setDatabaseReady(true)
        }
      } catch (err) {
        console.error('Database initialization failed:', err)
        if (!cancelled) {
          setError('Database could not be opened.')
        }
      }
    }

    initialize()

    return () => {
      cancelled = true
    }
  }, [])

  // SAVE THEME
  useEffect(() => {
    localStorage.setItem('localmind-theme', theme)
  }, [theme])

  const currentChat = chats.find(chat => chat.id === activeChat)

  function toggleTheme() {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark')
  }

  // CREATE NEW CHAT
  async function createChat() {
    if (!databaseReady || loading) return

    try {
      const result = await dbRef.current.execute(
        'INSERT INTO chats (title) VALUES (?)',
        ['New conversation']
      )

      const id = result.lastInsertId

      setChats(prev => [
        ...prev,
        {
          id,
          title: 'New conversation',
          messages: []
        }
      ])

      setActiveChat(id)
      setMessage('')
      setError('')
      setPage('chat')
    } catch (err) {
      console.error('Could not create chat:', err)
      setError('Could not create a conversation.')
    }
  }

  // SEND MESSAGE TO LOCALMIND
  async function sendMessage(e) {
    e.preventDefault()

    const text = message.trim()

    if (!text || loading || !databaseReady) return

    setLoading(true)
    setError('')
    setMessage('')

    try {
      const db = dbRef.current

      let chatId = activeChat
      let existingChat = chats.find(chat => chat.id === chatId)

      // CREATE CHAT AUTOMATICALLY IF NONE IS SELECTED
      if (!chatId || !existingChat) {
        const result = await db.execute(
          'INSERT INTO chats (title) VALUES (?)',
          [text.slice(0, 28)]
        )

        chatId = result.lastInsertId

        existingChat = {
          id: chatId,
          title: text.slice(0, 28),
          messages: []
        }

        setActiveChat(chatId)
        setPage('chat')
      }

      const title = existingChat.messages.length === 0
        ? text.slice(0, 28)
        : existingChat.title

      if (existingChat.messages.length === 0) {
        await db.execute(
          'UPDATE chats SET title = ? WHERE id = ?',
          [title, chatId]
        )
      }

      // SAVE USER MESSAGE
      const userResult = await db.execute(
        'INSERT INTO messages (chat_id, content, role) VALUES (?, ?, ?)',
        [chatId, text, 'user']
      )

      const userMessage = {
        id: userResult.lastInsertId,
        text,
        role: 'user'
      }

      const previousMessages = existingChat.messages.map(msg => ({
        role: msg.role || 'user',
        content: msg.text
      }))

      setChats(prev => {
        const exists = prev.some(chat => chat.id === chatId)

        if (exists) {
          return prev.map(chat =>
            chat.id === chatId
              ? {
                  ...chat,
                  title,
                  messages: [...chat.messages, userMessage]
                }
              : chat
          )
        }

        return [...prev, {
          id: chatId,
          title,
          messages: [userMessage]
        }]
      })

      // SEND MESSAGE TO OLLAMA
      const response = await fetch(OLLAMA_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: MODEL,
          stream: false,
          think: false,
          messages: [
            {
              role: 'system',
              content: SYSTEM_PROMPT
            },
            ...previousMessages,
            {
              role: 'user',
              content: text
            }
          ]
        })
      })

      if (!response.ok) {
        throw new Error(`Ollama returned HTTP ${response.status}`)
      }

      const data = await response.json()
      const aiText = data.message?.content?.trim()

      if (!aiText) {
        throw new Error('Qwen3 returned an empty response.')
      }

      // SAVE AI RESPONSE
      const aiResult = await db.execute(
        'INSERT INTO messages (chat_id, content, role) VALUES (?, ?, ?)',
        [chatId, aiText, 'assistant']
      )

      const aiMessage = {
        id: aiResult.lastInsertId,
        text: aiText,
        role: 'assistant'
      }

      setChats(prev =>
        prev.map(chat =>
          chat.id === chatId
            ? {
                ...chat,
                messages: [...chat.messages, aiMessage]
              }
            : chat
        )
      )

    } catch (err) {
      console.error('Message error:', err)

      setError(
        'Could not get an AI response. Check that Ollama is running.'
      )
    } finally {
      setLoading(false)
    }
  }

  // OPEN CHAT
  function openChat(id) {
    if (loading) return

    setActiveChat(id)
    setPage('chat')
    setError('')
  }

  // DELETE CHAT
  async function deleteChat(id) {
    if (loading) return

    try {
      const db = dbRef.current

      await db.execute(
        'DELETE FROM messages WHERE chat_id = ?',
        [id]
      )

      await db.execute(
        'DELETE FROM chats WHERE id = ?',
        [id]
      )

      setChats(prev => prev.filter(chat => chat.id !== id))

      if (activeChat === id) {
        setActiveChat(null)
        setMessage('')
      }
    } catch (err) {
      console.error('Could not delete chat:', err)
      setError('Could not delete this conversation.')
    }
  }

  return (
    <div className={`app ${theme} ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>

      <aside className="sidebar">

        <div className="logo">
          <span className="logo-icon" aria-hidden="true"></span>
          <span>LocalMind</span>
        </div>

        <button
          className="new-chat"
          onClick={createChat}
          disabled={!databaseReady || loading}
        >
          + New chat
        </button>

        <div className="sidebar-section">
          <p className="section-label">WORKSPACE</p>

          <div
            className={`nav-item ${page === 'chat' ? 'active' : ''}`}
            onClick={() => setPage('chat')}
          >
            ◉ &nbsp; Chats
          </div>

          <div
            className={`nav-item ${page === 'settings' ? 'active' : ''}`}
            onClick={() => setPage('settings')}
          >
            ⚙ &nbsp; Settings
          </div>
        </div>

        <div className="history-section">
          <p className="section-label">RECENT CHATS</p>

          {!databaseReady && (
            <p className="empty-history">Loading conversations...</p>
          )}

          {databaseReady && chats.length === 0 && (
            <p className="empty-history">No conversations yet</p>
          )}

          {chats.slice().reverse().map(chat => (
            <div
              key={chat.id}
              className={`history-item ${activeChat === chat.id ? 'selected' : ''}`}
              onClick={() => openChat(chat.id)}
              title={chat.title}
            >
              <span className="history-icon">◌</span>

              <span className="history-title">
                {chat.title}
              </span>

              <button
                className="delete-chat"
                title="Delete conversation"
                aria-label={`Delete ${chat.title}`}
                onClick={e => {
                  e.stopPropagation()
                  deleteChat(chat.id)
                }}
              >
                ×
              </button>
            </div>
          ))}
        </div>

        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">L</div>
            <div>
              <strong>Local User</strong>
              <small>Local workspace</small>
            </div>
          </div>
        </div>

      </aside>

      <main className="main">

        <header className="topbar">

          <div className="topbar-left">
            <button
              className="sidebar-toggle"
              onClick={() => setSidebarOpen(prev => !prev)}
              title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
              aria-label={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
            >
              ☰
            </button>

            <span>
              {page === 'settings'
                ? 'Settings'
                : currentChat?.title || 'New conversation'}
            </span>
          </div>

          <span className="local-status">
            <span className="status-dot"></span>
            {loading ? 'LocalMind is thinking...' : 'Local environment'}
          </span>

        </header>

        {page === 'settings' ? (

          <section className="settings-page">
            <h1>Settings</h1>

            <p className="settings-description">
              Manage your LocalMind application.
            </p>

            <div className="settings-card">
              <h3>Appearance</h3>
              <p>Choose your preferred application theme.</p>

              <div className="theme-control">
                <span className="settings-value">
                  {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
                </span>

                <button
                  className="theme-toggle"
                  onClick={toggleTheme}
                >
                  <span className="theme-toggle-icon">
                    {theme === 'dark' ? '☀' : '☾'}
                  </span>

                  <span>
                    Switch to {theme === 'dark' ? 'Light' : 'Dark'}
                  </span>
                </button>
              </div>
            </div>

            <div className="settings-card">
              <h3>AI Engine</h3>
              <p>Local AI model running through Ollama.</p>

              <span className="settings-value">
                Qwen3 1.7B — LocalMind
              </span>
            </div>

            <div className="settings-card">
              <h3>Storage</h3>
              <p>Your conversations are stored locally.</p>

              <span className="settings-value">
                SQLite — connected
              </span>
            </div>

            <div className="settings-card">
              <h3>About</h3>
              <p>LocalMind Desktop</p>
              <span className="settings-value">Version 0.1.0</span>
            </div>
          </section>

        ) : (

          <>

            <section className="conversation">

              {!currentChat || currentChat.messages.length === 0 ? (

                <div className="welcome">
                  <div className="welcome-icon"></div>

                  <h1>What can I help with?</h1>

                  <p>
                    Your personal AI workspace. Private, simple, and local.
                  </p>

                  <div className="suggestions">

                    <button onClick={() => setMessage('Explain a concept')}>
                      ✦ &nbsp; Explain a concept
                    </button>

                    <button onClick={() => setMessage('Help me with code')}>
                      ⌘ &nbsp; Help with code
                    </button>

                    <button onClick={() => setMessage('Help me write something')}>
                      ✎ &nbsp; Write something
                    </button>

                  </div>
                </div>

              ) : (

                <div className="messages">

                  {currentChat.messages.map(msg => (
                    <div
                      className="message-row"
                      key={msg.id}
                    >

                      <div className="message-avatar">
                        {msg.role === 'assistant' ? 'AI' : 'L'}
                      </div>

                      <div className="message-content">

                        <strong>
                          {msg.role === 'assistant' ? 'LocalMind' : 'You'}
                        </strong>

                        <p>{msg.text}</p>

                      </div>

                    </div>
                  ))}

                  {loading && (
                    <div className="message-row">
                      <div className="message-avatar">AI</div>

                      <div className="message-content">
                        <strong>LocalMind</strong>
                        <p>Thinking...</p>
                      </div>
                    </div>
                  )}

                </div>

              )}

            </section>

            {error && (
              <div
                role="alert"
                style={{
                  padding: '8px 20px',
                  color: '#ef7777',
                  textAlign: 'center',
                  fontSize: '13px'
                }}
              >
                {error}
              </div>
            )}

            <div className="input-area">

              <form className="input-box" onSubmit={sendMessage}>

                <textarea
                  placeholder="Message LocalMind..."
                  rows="1"
                  value={message}
                  disabled={!databaseReady || loading}
                  onChange={e => setMessage(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      e.currentTarget.form.requestSubmit()
                    }
                  }}
                />

                <button
                  className="send-button"
                  type="submit"
                  aria-label="Send message"
                  disabled={!message.trim() || loading || !databaseReady}
                >
                  {loading ? '…' : '↑'}
                </button>

              </form>

              <p>
                Powered by Qwen3 1.7B · Running locally with Ollama
              </p>

            </div>

          </>

        )}

      </main>

    </div>
  )
}

export default App
