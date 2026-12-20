import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { MdOutlineKeyboardBackspace } from 'react-icons/md'
import { LuImage } from 'react-icons/lu'
import { IoMdSend } from 'react-icons/io'
import dp from '../assets/dp.webp'
import SenderMessage from '../components/SenderMessage'
import ReceiverMessage from '../components/ReceiverMessage'
import axios from 'axios'
import { serverUrl } from '../config'
import { setMessages } from '../redux/messageSlice'

const idOf = (value) => String(value?._id || value || '')

function MessageArea() {
  const { selectedUser, messages } = useSelector((state) => state.message)
  const { userData } = useSelector((state) => state.user)
  const { socket } = useSelector((state) => state.socket)
  const messageList = useMemo(() => Array.isArray(messages) ? messages : [], [messages])
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const imageInput = useRef(null)
  const messagesRef = useRef(messageList)
  const seenRequests = useRef(new Set())
  const [input, setInput] = useState('')
  const [frontendImage, setFrontendImage] = useState(null)
  const [backendImage, setBackendImage] = useState(null)
  const [isTyping, setIsTyping] = useState(false)
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    messagesRef.current = messageList
  }, [messageList])

  useEffect(() => () => {
    if (frontendImage) URL.revokeObjectURL(frontendImage)
  }, [frontendImage])

  const updateMessage = useCallback((incoming) => {
    if (!incoming?._id) return
    const current = messagesRef.current
    const index = current.findIndex((message) => idOf(message) === idOf(incoming))
    const next = index < 0
      ? [...current, incoming]
      : current.map((message, itemIndex) => itemIndex === index ? { ...message, ...incoming } : message)
    messagesRef.current = next
    dispatch(setMessages(next))
  }, [dispatch])

  const updateSeen = useCallback(({ messageId, userId }) => {
    const current = messagesRef.current
    const message = current.find((item) => idOf(item) === idOf(messageId))
    if (!message) return
    const seenBy = Array.isArray(message.seenBy) ? message.seenBy : []
    if (seenBy.some((viewer) => idOf(viewer) === idOf(userId))) return
    updateMessage({ ...message, seenBy: [...seenBy, userId] })
  }, [updateMessage])

  useEffect(() => {
    if (!selectedUser?._id) return undefined
    let active = true
    setLoading(true)
    setError('')
    messagesRef.current = []
    dispatch(setMessages([]))
    seenRequests.current.clear()
    axios.get(`${serverUrl}/api/message/getAll/${selectedUser._id}`, { withCredentials: true })
      .then((result) => {
        if (active) {
          const fetchedMessages = Array.isArray(result.data) ? result.data : []
          messagesRef.current = fetchedMessages
          dispatch(setMessages(fetchedMessages))
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Could not load this conversation.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [selectedUser?._id, dispatch])

  useEffect(() => {
    if (!socket || !selectedUser?._id || !userData?._id) return undefined
    const currentUserId = idOf(userData)
    const selectedUserId = idOf(selectedUser)
    const belongsToConversation = (message) => {
      const sender = idOf(message.sender)
      const receiver = idOf(message.receiver)
      return (sender === currentUserId && receiver === selectedUserId) ||
        (sender === selectedUserId && receiver === currentUserId)
    }
    const onNewMessage = (message) => {
      if (belongsToConversation(message)) updateMessage(message)
    }
    const onMessageEdited = (message) => {
      if (belongsToConversation(message)) updateMessage(message)
    }
    const onMessageDeleted = ({ messageId, deletedAt }) => {
      const message = messagesRef.current.find((item) => idOf(item) === idOf(messageId))
      if (message) updateMessage({ ...message, deletedAt: deletedAt || new Date().toISOString() })
    }
    const onMessageReaction = (message) => {
      if (belongsToConversation(message)) updateMessage(message)
    }
    const onMessageSeen = (event) => updateSeen(event)
    const onTyping = ({ userId }) => {
      if (idOf(userId) === selectedUserId) setIsTyping(true)
    }
    const onStopTyping = ({ userId }) => {
      if (idOf(userId) === selectedUserId) setIsTyping(false)
    }

    socket.on('newMessage', onNewMessage)
    socket.on('messageEdited', onMessageEdited)
    socket.on('messageDeleted', onMessageDeleted)
    socket.on('messageReaction', onMessageReaction)
    socket.on('messageSeen', onMessageSeen)
    socket.on('typing', onTyping)
    socket.on('stopTyping', onStopTyping)
    return () => {
      socket.off('newMessage', onNewMessage)
      socket.off('messageEdited', onMessageEdited)
      socket.off('messageDeleted', onMessageDeleted)
      socket.off('messageReaction', onMessageReaction)
      socket.off('messageSeen', onMessageSeen)
      socket.off('typing', onTyping)
      socket.off('stopTyping', onStopTyping)
    }
  }, [socket, selectedUser, userData, updateMessage, updateSeen])

  useEffect(() => {
    if (!userData?._id || !selectedUser?._id) return
    messageList.forEach((message) => {
      if (
        idOf(message.receiver) === idOf(userData) &&
        !message.seenBy?.some((viewer) => idOf(viewer) === idOf(userData)) &&
        !seenRequests.current.has(idOf(message))
      ) {
        seenRequests.current.add(idOf(message))
        axios.post(`${serverUrl}/api/message/${message._id}/seen`, {}, { withCredentials: true })
          .then(() => updateSeen({ messageId: message._id, userId: userData._id }))
          .catch(() => seenRequests.current.delete(idOf(message)))
      }
    })
  }, [messageList, selectedUser?._id, userData, updateSeen])

  const handleSendMessage = async (event) => {
    event.preventDefault()
    if (sending || !selectedUser?._id || (!input.trim() && !backendImage)) return
    setError('')
    setSending(true)
    try {
      const formData = new FormData()
      formData.append('message', input.trim())
      if (backendImage) formData.append('image', backendImage)
      const result = await axios.post(`${serverUrl}/api/message/send/${selectedUser._id}`, formData, { withCredentials: true })
      updateMessage(result.data)
      setInput('')
      setBackendImage(null)
      setFrontendImage(null)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Message could not be sent. Please try again.')
    } finally {
      setSending(false)
    }
  }

  const editMessage = async (messageId, message) => {
    try {
      const result = await axios.patch(`${serverUrl}/api/message/${messageId}`, { message: message.trim() }, { withCredentials: true })
      updateMessage(result.data)
      return true
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Message could not be edited.')
      return false
    }
  }

  const deleteMessage = async (messageId) => {
    if (!window.confirm('Delete this message for everyone?')) return
    try {
      const result = await axios.delete(`${serverUrl}/api/message/${messageId}`, { withCredentials: true })
      updateMessage(result.data)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Message could not be deleted.')
    }
  }

  const reactToMessage = async (messageId, emoji) => {
    try {
      const result = await axios.post(`${serverUrl}/api/message/${messageId}/reactions`, { emoji }, { withCredentials: true })
      updateMessage(result.data)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Reaction could not be saved.')
    }
  }

  if (!selectedUser) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-center text-slate-200">
        <div>
          <p className="font-semibold">Choose a conversation to view messages.</p>
          <button type="button" className="mt-4 rounded-xl bg-violet-600 px-4 py-2 font-semibold text-white" onClick={() => navigate('/messages')}>Back to messages</button>
        </div>
      </main>
    )
  }

  return (
    <main className="relative h-screen h-[100dvh] w-full overflow-hidden bg-[#090d1b]">
      <header className="fixed inset-x-0 top-0 z-[100] flex h-[calc(72px+env(safe-area-inset-top))] items-center gap-3 border-b border-white/10 bg-[#0b1020]/90 px-3 pt-[env(safe-area-inset-top)] backdrop-blur sm:px-5 lg:pl-20">
        <button type="button" aria-label="Back to messages" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white hover:bg-white/10" onClick={() => navigate('/messages')}>
          <MdOutlineKeyboardBackspace aria-hidden="true" className="h-6 w-6" />
        </button>
        <button type="button" className="h-10 w-10 shrink-0 overflow-hidden rounded-full" aria-label={`View @${selectedUser.userName} profile`} onClick={() => navigate(`/profile/${encodeURIComponent(selectedUser.userName)}`)}>
          <img src={selectedUser.profileImage || dp} alt="" className="h-full w-full object-cover" />
        </button>
        <div className="min-w-0 text-white">
          <p className="truncate text-base font-semibold">@{selectedUser.userName}</p>
          <p className="truncate text-xs text-slate-400" aria-live="polite">{isTyping ? 'Typing…' : selectedUser.name}</p>
        </div>
      </header>

      <section className="absolute inset-x-0 top-[calc(72px+env(safe-area-inset-top))] bottom-[calc(72px+env(safe-area-inset-bottom))] flex flex-col gap-1.5 overflow-y-auto px-3 py-4 sm:px-8 lg:pl-20" aria-label={`Conversation with ${selectedUser.userName}`}>
        {error && <p className="mx-auto w-full max-w-3xl rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-200" role="alert">{error}</p>}
        {loading && <p className="text-center text-sm text-slate-500" role="status">Loading conversation…</p>}
        {!loading && messageList.length === 0 && <p className="m-auto text-center text-sm text-slate-500">No messages yet. Send a message to start the conversation.</p>}
        {messageList.map((message) => (
          idOf(message.sender) === idOf(userData) ? (
            <SenderMessage key={message._id} message={message} onEdit={editMessage} onDelete={deleteMessage} onReact={reactToMessage} />
          ) : (
            <ReceiverMessage key={message._id} message={message} onReact={reactToMessage} />
          )
        ))}
      </section>

      <footer className="fixed inset-x-0 bottom-0 z-[100] flex h-[calc(72px+env(safe-area-inset-bottom))] items-center justify-center border-t border-white/10 bg-[#0b1020]/90 px-3 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:pl-20">
        <form className="relative flex h-14 w-full max-w-[800px] items-center gap-2 rounded-full bg-white/[0.07] ring-1 ring-white/10 px-3 sm:gap-3 sm:px-4" onSubmit={handleSendMessage}>
          {frontendImage && (
            <div className="absolute bottom-[calc(100%+12px)] right-2 h-24 w-24 overflow-hidden rounded-2xl border border-white/10">
              <img src={frontendImage} alt="Selected image preview" className="h-full w-full object-cover" />
              <button type="button" className="absolute right-1 top-1 rounded-full bg-black/70 px-2 py-1 text-xs text-white" onClick={() => { setBackendImage(null); setFrontendImage(null) }}>Remove</button>
            </div>
          )}
          <input type="file" accept="image/*" hidden ref={imageInput} onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) {
              setBackendImage(file)
              setFrontendImage(URL.createObjectURL(file))
            }
            event.target.value = ''
          }} />
          <label className="sr-only" htmlFor="message-input">Write a message</label>
          <input
            id="message-input"
            type="text"
            placeholder="Message"
            className="h-full min-w-0 flex-1 bg-transparent px-2 text-base text-white outline-0"
            onChange={(event) => {
              setInput(event.target.value)
              socket?.emit('typing', { receiverId: selectedUser._id })
            }}
            onBlur={() => socket?.emit('stopTyping', { receiverId: selectedUser._id })}
            value={input}
          />
          <button type="button" aria-label="Attach image" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white hover:bg-white/10" onClick={() => imageInput.current?.click()}>
            <LuImage aria-hidden="true" className="h-6 w-6" />
          </button>
          {(input.trim() || frontendImage) && (
            <button type="submit" aria-label={sending ? "Sending message" : "Send message"} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl qalb-grad-br text-white disabled:opacity-50" disabled={sending || (!input.trim() && !frontendImage)}>
              <IoMdSend aria-hidden="true" className="h-5 w-5" />
            </button>
          )}
        </form>
      </footer>
    </main>
  )
}

export default MessageArea
