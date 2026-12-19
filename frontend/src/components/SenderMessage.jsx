import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'

const REACTIONS = ['👍', '❤️', '😂', '😮']
const idOf = (value) => String(value?._id || value || '')

export default function SenderMessage({ message, onEdit, onDelete, onReact }) {
  const { userData } = useSelector((state) => state.user)
  const scroll = useRef(null)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(message.message || '')
  const ownReaction = message.reactions?.find((reaction) => idOf(reaction.user) === String(userData?._id))

  useEffect(() => {
    scroll.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [message.message, message.image])

  const saveEdit = async (event) => {
    event.preventDefault()
    if (await onEdit(message._id, draft)) setEditing(false)
  }

  return (
    <article ref={scroll} className="ml-auto flex w-fit max-w-[88%] flex-col items-end gap-2">
      <div className="rounded-t-2xl rounded-bl-2xl bg-gradient-to-br from-blue-700 via-violet-700 to-fuchsia-600 px-3 py-2.5 text-white">
        {message.deletedAt ? (
          <p className="italic text-white/70">This message was deleted.</p>
        ) : editing ? (
          <form className="flex min-w-[min(60vw,20rem)] flex-col gap-2" onSubmit={saveEdit}>
            <label className="sr-only" htmlFor={`edit-message-${message._id}`}>Edit message</label>
            <textarea id={`edit-message-${message._id}`} className="min-h-20 rounded-lg bg-black/20 p-2 text-sm text-white outline-none" maxLength={5000} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <div className="flex justify-end gap-2">
              <button type="button" className="rounded-lg px-3 py-1 text-xs text-white/80 hover:bg-black/15" onClick={() => { setDraft(message.message || ''); setEditing(false) }}>Cancel</button>
              <button type="submit" className="rounded-lg bg-white/15 px-3 py-1 text-xs font-semibold disabled:opacity-50" disabled={!draft.trim()}>Save</button>
            </div>
          </form>
        ) : (
          <>
            {message.image && <img src={message.image} alt="Image attachment" className="mb-2 max-h-[40dvh] max-w-full rounded-xl object-contain" />}
            {message.message && <p className="whitespace-pre-wrap break-words text-sm sm:text-base">{message.message}</p>}
          </>
        )}
      </div>
      {message.editedAt && !message.deletedAt && <span className="text-[10px] text-slate-500">Edited</span>}
      {message.reactions?.length > 0 && (
        <div className="flex gap-1" aria-label="Message reactions">
          {message.reactions.map((reaction) => <span key={idOf(reaction.user)} className="rounded-full bg-slate-800 px-2 py-0.5 text-xs" title={reaction.emoji}>{reaction.emoji}</span>)}
        </div>
      )}
      {!message.deletedAt && !editing && (
        <div className="flex flex-wrap justify-end gap-1">
          {REACTIONS.map((emoji) => (
            <button key={emoji} type="button" aria-label={`React ${emoji}`} aria-pressed={ownReaction?.emoji === emoji} className={`rounded-full px-2 py-1 text-xs ${ownReaction?.emoji === emoji ? 'bg-violet-500/30' : 'bg-white/5 hover:bg-white/10'}`} onClick={() => onReact(message._id, emoji)}>{emoji}</button>
          ))}
          {message.message && <button type="button" className="rounded-full px-2 py-1 text-xs text-slate-400 hover:bg-white/10 hover:text-white" onClick={() => { setDraft(message.message); setEditing(true) }}>Edit</button>}
          <button type="button" className="rounded-full px-2 py-1 text-xs text-rose-300 hover:bg-rose-500/10" onClick={() => onDelete(message._id)}>Delete</button>
        </div>
      )}
      {message.seenBy?.some((viewer) => idOf(viewer) !== String(userData?._id)) && <span className="text-[10px] text-slate-500">Seen</span>}
    </article>
  )
}
