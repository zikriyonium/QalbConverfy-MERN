import { useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'

const REACTIONS = ['👍', '❤️', '😂', '😮']
const idOf = (value) => String(value?._id || value || '')

export default function ReceiverMessage({ message, onReact }) {
  const { selectedUser } = useSelector((state) => state.message)
  const { userData } = useSelector((state) => state.user)
  const scroll = useRef(null)
  const ownReaction = message.reactions?.find((reaction) => idOf(reaction.user) === String(userData?._id))

  useEffect(() => {
    scroll.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [message.message, message.image])

  return (
    <article ref={scroll} className="flex w-fit max-w-[88%] flex-col items-start gap-2">
      <div className="rounded-t-2xl rounded-br-2xl bg-slate-800 px-3 py-2.5 text-white">
        {message.deletedAt ? (
          <p className="italic text-white/60">This message was deleted.</p>
        ) : (
          <>
            {message.image && <img src={message.image} alt="Image attachment" className="mb-2 max-h-[40dvh] max-w-full rounded-xl object-contain" />}
            {message.message && <p className="whitespace-pre-wrap break-words text-sm sm:text-base">{message.message}</p>}
          </>
        )}
      </div>
      {message.reactions?.length > 0 && (
        <div className="flex gap-1" aria-label="Message reactions">
          {message.reactions.map((reaction) => <span key={idOf(reaction.user)} className="rounded-full bg-slate-800 px-2 py-0.5 text-xs" title={reaction.emoji}>{reaction.emoji}</span>)}
        </div>
      )}
      {!message.deletedAt && (
        <div className="flex gap-1">
          {REACTIONS.map((emoji) => (
            <button key={emoji} type="button" aria-label={`React ${emoji}`} aria-pressed={ownReaction?.emoji === emoji} className={`rounded-full px-2 py-1 text-xs ${ownReaction?.emoji === emoji ? 'bg-violet-500/30' : 'bg-white/5 hover:bg-white/10'}`} onClick={() => onReact(message._id, emoji)}>{emoji}</button>
          ))}
        </div>
      )}
      {message.sender?.profileImage || selectedUser?.profileImage ? (
        <img src={message.sender?.profileImage || selectedUser?.profileImage} alt="" className="h-6 w-6 rounded-full object-cover" />
      ) : null}
    </article>
  )
}
