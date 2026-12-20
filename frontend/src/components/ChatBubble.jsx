import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'

const REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏']
const idOf = (value) => String(value?._id || value || '')
const clock = (value) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

export default function ChatBubble({ message, mine = false, onEdit, onDelete, onReact }) {
  const { userData } = useSelector((state) => state.user)
  const meId = String(userData?._id || '')
  const rowRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(message.message || '')
  const deleted = Boolean(message.deletedAt)
  const ownReaction = message.reactions?.find((reaction) => idOf(reaction.user) === meId)
  const grouped = Object.entries((message.reactions || []).reduce((all, reaction) => {
    all[reaction.emoji] = (all[reaction.emoji] || 0) + 1
    return all
  }, {}))
  const seen = mine && message.seenBy?.some((viewer) => idOf(viewer) !== meId)

  useEffect(() => {
    rowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [message.message, message.image])

  const toggle = () => { if (!deleted && !editing) setOpen((value) => !value) }
  const saveEdit = async (event) => {
    event.preventDefault()
    if (onEdit && await onEdit(message._id, draft)) { setEditing(false); setOpen(false) }
  }

  return (
    <article ref={rowRef} className={`chat-row ${mine ? 'chat-row--mine' : ''}`}>
      <div className="chat-stack">
        <div
          className={`chat-bubble ${mine ? 'chat-bubble--mine' : 'chat-bubble--theirs'}`}
          role={editing ? undefined : 'button'}
          tabIndex={editing ? undefined : 0}
          aria-expanded={editing ? undefined : open}
          onClick={toggle}
          onDoubleClick={() => { if (!deleted && onReact) onReact(message._id, '❤️') }}
          onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggle() } }}
        >
          {deleted ? (
            <p className="italic opacity-70">This message was deleted.</p>
          ) : editing ? (
            <form className="chat-edit" onClick={(event) => event.stopPropagation()} onSubmit={saveEdit}>
              <label className="sr-only" htmlFor={`edit-${message._id}`}>Edit message</label>
              <textarea id={`edit-${message._id}`} maxLength={5000} value={draft} onChange={(event) => setDraft(event.target.value)} />
              <div>
                <button type="button" onClick={() => { setDraft(message.message || ''); setEditing(false) }}>Cancel</button>
                <button type="submit" disabled={!draft.trim()}>Save</button>
              </div>
            </form>
          ) : (
            <>
              {message.image && <img src={message.image} alt="Image attachment" loading="lazy" className="chat-image" />}
              {message.message && <p className="chat-text">{message.message}</p>}
            </>
          )}
        </div>

        {grouped.length > 0 && !deleted && (
          <div className="chat-reactions" aria-label="Message reactions">
            {grouped.map(([emoji, count]) => <span key={emoji}>{emoji}{count > 1 ? ` ${count}` : ''}</span>)}
          </div>
        )}

        {open && !deleted && !editing && (
          <div className="chat-tray" role="toolbar" aria-label="Message actions">
            {onReact && REACTIONS.map((emoji) => (
              <button key={emoji} type="button" aria-label={`React ${emoji}`} aria-pressed={ownReaction?.emoji === emoji}
                className={ownReaction?.emoji === emoji ? 'is-on' : ''}
                onClick={() => { onReact(message._id, emoji); setOpen(false) }}>{emoji}</button>
            ))}
            {mine && onEdit && message.message && <button type="button" className="chat-tray__text" onClick={() => { setDraft(message.message); setEditing(true) }}>Edit</button>}
            {mine && onDelete && <button type="button" className="chat-tray__text chat-tray__danger" onClick={() => { setOpen(false); onDelete(message._id) }}>Delete</button>}
          </div>
        )}

        <p className="chat-meta">{clock(message.createdAt)}{message.editedAt && !deleted ? ' · Edited' : ''}{seen ? ' · Seen' : ''}</p>
      </div>
    </article>
  )
}
