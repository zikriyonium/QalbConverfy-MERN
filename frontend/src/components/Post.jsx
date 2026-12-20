import React, { useEffect, useMemo, useRef, useState } from 'react'
import dp from '../assets/dp.webp'
import VideoPlayer from './VideoPlayer'
import { GoHeart, GoHeartFill } from 'react-icons/go'
import { MdOutlineBookmarkBorder, MdOutlineComment } from 'react-icons/md'
import { FiMoreHorizontal, FiShare2 } from 'react-icons/fi'
import { IoSendSharp } from 'react-icons/io5'
import { useDispatch, useSelector } from 'react-redux'
import axios from 'axios'
import { serverUrl } from '../config'
import { setPostData } from '../redux/postSlice'
import { setUserData } from '../redux/userSlice'
import FollowButton from './FollowButton'
import ReportButton from './ReportButton'
import { useNavigate } from 'react-router-dom'

const recordId = (record) => (typeof record === 'string' ? record : record?._id)
const timeAgo = (value) => {
  const date = new Date(value)
  if (!value || Number.isNaN(date.getTime())) return ''
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (seconds < 60) return 'now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d`
  const sameYear = date.getFullYear() === new Date().getFullYear()
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) })
}
function Post({ post, onPostUpdate, onPostDelete }) {
  const { userData } = useSelector((state) => state.user)
  const postData = useSelector((state) => Array.isArray(state.post.postData) ? state.post.postData : [])
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const pointerStart = useRef(null)
  const lastTap = useRef(null)
  const heartTimeout = useRef(null)
  const [showComment, setShowComment] = useState(false)
  const [captionExpanded, setCaptionExpanded] = useState(false)
  const [showHeart, setShowHeart] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [replyingTo, setReplyingTo] = useState(null)
  const [replyText, setReplyText] = useState('')
  const [editing, setEditing] = useState(false)
  const [captionDraft, setCaptionDraft] = useState(post.caption || '')
  const [locationDraft, setLocationDraft] = useState(post.location?.name || '')
  const [actionError, setActionError] = useState('')
  const [actionMessage, setActionMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const currentUserId = userData?._id
  const authorId = recordId(post.author)
  const isOwner = Boolean(currentUserId && String(currentUserId) === String(authorId))
  const comments = useMemo(
    () => Array.isArray(post.comments) ? post.comments : [],
    [post.comments]
  )
  const orderedComments = useMemo(
    () => [...comments].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))),
    [comments]
  )
  const mediaItems = useMemo(() => (
    Array.isArray(post.mediaItems) && post.mediaItems.length
      ? post.mediaItems
      : [{ media: post.media, mediaType: post.mediaType, altText: post.altText }]
  ), [post.mediaItems, post.media, post.mediaType, post.altText])
  const [activeMediaIndex, setActiveMediaIndex] = useState(0)
  const activeMedia = mediaItems[Math.min(activeMediaIndex, mediaItems.length - 1)]
  const likes = Array.isArray(post.likes) ? post.likes : []
  const isLiked = Boolean(currentUserId && likes.some((like) => String(recordId(like)) === String(currentUserId)))
  const likesCount = Number.isFinite(post.likesCount) ? post.likesCount : likes.length
  const savedRecords = Array.isArray(userData?.saved) ? userData.saved : []
  const isSaved = savedRecords.some((saved) => String(recordId(saved)) === String(post._id))
  const votedOption = post.poll?.options?.findIndex((option) =>
    option.voters?.some((voter) => String(recordId(voter)) === String(currentUserId))
  ) ?? -1
  const pollEnded = Boolean(post.poll?.endsAt && new Date(post.poll.endsAt).getTime() <= Date.now())

  useEffect(() => () => {
    if (heartTimeout.current) window.clearTimeout(heartTimeout.current)
  }, [])

  const updatePost = (updatedPost) => {
    if (Array.isArray(postData) && postData.some((item) => item._id === post._id)) {
      dispatch(setPostData(postData.map((item) => item._id === post._id ? updatedPost : item)))
    }
    onPostUpdate?.(updatedPost)
  }

  const failAction = (requestError, fallback) => {
    setActionError(requestError.response?.data?.message || fallback)
    setActionMessage('')
  }

  const handleLike = async () => {
    if (!userData) {
      navigate('/signin')
      return
    }
    const previousPost = post
    const nextLikes = isLiked
      ? likes.filter((like) => String(recordId(like)) !== String(currentUserId))
      : [...likes, currentUserId]
    updatePost({
      ...post,
      likes: nextLikes,
      likesCount: Math.max(0, likesCount + (isLiked ? -1 : 1)),
      isLiked: !isLiked
    })
    setActionError('')
    try {
      const result = await axios({
        method: isLiked ? 'delete' : 'post',
        url: `${serverUrl}/api/post/like/${post._id}`,
        withCredentials: true
      })
      updatePost(result.data)
    } catch (requestError) {
      updatePost(previousPost)
      failAction(requestError, 'Could not update your like. Please try again.')
    }
  }

  const showLikeAnimation = () => {
    if (heartTimeout.current) window.clearTimeout(heartTimeout.current)
    setShowHeart(true)
    heartTimeout.current = window.setTimeout(() => setShowHeart(false), 1500)
    if (!isLiked) handleLike()
  }

  const handleComment = async (event) => {
    event.preventDefault()
    if (!userData) {
      navigate('/signin')
      return
    }
    const message = commentText.trim()
    if (!message || busy) return
    setBusy(true)
    setActionError('')
    try {
      const result = await axios.post(
        `${serverUrl}/api/post/comment/${post._id}`,
        { message },
        { withCredentials: true }
      )
      updatePost(result.data)
      setCommentText('')
      setActionMessage('Comment added.')
    } catch (requestError) {
      failAction(requestError, 'Could not add your comment. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const handleReply = async (event, commentId) => {
    event.preventDefault()
    const message = replyText.trim()
    if (!message || busy) return
    setBusy(true)
    setActionError('')
    try {
      const result = await axios.post(
        `${serverUrl}/api/post/${post._id}/comments/${commentId}/replies`,
        { message },
        { withCredentials: true }
      )
      updatePost(result.data)
      setReplyText('')
      setReplyingTo(null)
    } catch (requestError) {
      failAction(requestError, 'Could not add your reply. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const deleteComment = async (commentId) => {
    if (!window.confirm('Delete this comment and its replies?')) return
    setBusy(true)
    setActionError('')
    try {
      const result = await axios.delete(
        `${serverUrl}/api/post/comment/${post._id}/${commentId}`,
        { withCredentials: true }
      )
      updatePost(result.data)
    } catch (requestError) {
      failAction(requestError, 'Could not delete this comment. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const togglePinnedComment = async (commentId) => {
    setBusy(true)
    setActionError('')
    try {
      const result = await axios.post(
        `${serverUrl}/api/post/${post._id}/comments/${commentId}/pin`,
        {},
        { withCredentials: true }
      )
      updatePost(result.data)
    } catch (requestError) {
      failAction(requestError, 'Could not update the pinned comment.')
    } finally {
      setBusy(false)
    }
  }

  const voteInPoll = async (optionIndex) => {
    if (!userData || pollEnded) return
    setBusy(true)
    setActionError('')
    try {
      const result = await axios.post(
        `${serverUrl}/api/post/${post._id}/poll/vote`,
        { optionIndex },
        { withCredentials: true }
      )
      updatePost({ ...post, poll: result.data })
    } catch (requestError) {
      failAction(requestError, 'Your poll vote could not be saved.')
    } finally {
      setBusy(false)
    }
  }

  const toggleSaved = async () => {
    if (!userData) {
      navigate('/signin')
      return
    }
    const previousUser = userData
    const saved = Array.isArray(userData.saved) ? userData.saved : []
    const nextSaved = isSaved
      ? saved.filter((item) => String(recordId(item)) !== String(post._id))
      : [...saved, post._id]
    dispatch(setUserData({ ...userData, saved: nextSaved }))
    setActionError('')
    try {
      const result = await axios({
        method: isSaved ? 'delete' : 'post',
        url: `${serverUrl}/api/post/saved/${post._id}`,
        withCredentials: true
      })
      dispatch(setUserData(result.data))
      setActionMessage(isSaved ? 'Removed from Saved.' : 'Saved to your profile.')
    } catch (requestError) {
      dispatch(setUserData(previousUser))
      failAction(requestError, 'Could not update your saved posts.')
    }
  }

  const sharePost = async () => {
    const url = `${window.location.origin}/post/${post._id}`
    try {
      if (navigator.share) {
        await navigator.share({ title: 'QalbConverfy', text: post.caption || 'Shared moment', url })
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url)
        setActionMessage('Post link copied.')
      } else {
        setActionMessage(url)
      }
    } catch (requestError) {
      if (requestError?.name !== 'AbortError') failAction(requestError, 'Could not share this post.')
    }
  }

  const saveEdits = async (event) => {
    event.preventDefault()
    setBusy(true)
    setActionError('')
    try {
      const result = await axios.patch(
        `${serverUrl}/api/post/${post._id}`,
        { caption: captionDraft, location: locationDraft },
        { withCredentials: true }
      )
      updatePost(result.data)
      setEditing(false)
      setActionMessage('Post updated.')
    } catch (requestError) {
      failAction(requestError, 'Could not update this post.')
    } finally {
      setBusy(false)
    }
  }

  const deletePost = async () => {
    if (!window.confirm('Delete this post? This cannot be undone.')) return
    setBusy(true)
    setActionError('')
    try {
      await axios.delete(`${serverUrl}/api/post/${post._id}`, { withCredentials: true })
      dispatch(setPostData((Array.isArray(postData) ? postData : []).filter((item) => item._id !== post._id)))
      onPostDelete?.(post._id)
    } catch (requestError) {
      failAction(requestError, 'Could not delete this post.')
      setBusy(false)
    }
  }

  const renderCaption = (caption) => {
    const chunks = caption.split(/(#[a-zA-Z0-9_]+|@[a-zA-Z0-9._-]+)/g)
    return chunks.map((chunk, index) => {
      if (/^#[a-zA-Z0-9_]+$/.test(chunk)) {
        return <button key={`${chunk}-${index}`} type="button" className="font-medium text-violet-700 hover:underline" onClick={() => navigate(`/explore?hashtag=${encodeURIComponent(chunk.slice(1))}`)}>{chunk}</button>
      }
      if (/^@[a-zA-Z0-9._-]+$/.test(chunk)) {
        return <button key={`${chunk}-${index}`} type="button" className="font-medium text-blue-700 hover:underline" onClick={() => navigate(`/${encodeURIComponent(chunk.slice(1))}`)}>{chunk}</button>
      }
      return chunk
    })
  }

  const goToMedia = (direction) => {
    setActiveMediaIndex((current) => (current + direction + mediaItems.length) % mediaItems.length)
  }

  const handlePointerStart = (event) => {
    pointerStart.current = { x: event.clientX, y: event.clientY }
  }

  const handlePointerEnd = (event) => {
    const start = pointerStart.current
    pointerStart.current = null
    if (!start || (event.target instanceof Element && event.target.closest('button, a'))) return

    const deltaX = event.clientX - start.x
    const deltaY = event.clientY - start.y
    if (mediaItems.length > 1 && Math.abs(deltaX) > 48 && Math.abs(deltaX) > Math.abs(deltaY)) {
      goToMedia(deltaX < 0 ? 1 : -1)
      lastTap.current = null
      return
    }
    if (Math.hypot(deltaX, deltaY) > 20) return

    const now = Date.now()
    const previousTap = lastTap.current
    if (previousTap && now - previousTap.time < 300 && Math.hypot(event.clientX - previousTap.x, event.clientY - previousTap.y) < 32) {
      lastTap.current = null
      showLikeAnimation()
    } else {
      lastTap.current = { time: now, x: event.clientX, y: event.clientY }
    }
  }

  return (
    <article className="social-card w-full max-w-[640px] overflow-hidden rounded-3xl text-slate-100">
      <header className="flex min-w-0 items-center gap-3 px-4 py-3 sm:px-5">
        <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => navigate(`/${encodeURIComponent(post.author?.userName || '')}`)}>
          <img src={post.author?.profileImage || dp} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-white">@{post.author?.userName || 'member'}</span>
            <span className="block whitespace-nowrap text-xs text-slate-400" title={post.createdAt ? new Date(post.createdAt).toLocaleString() : ''}>{timeAgo(post.createdAt)}</span>
          </span>
        </button>
        {!isOwner && userData && (
          <FollowButton
            targetUserId={authorId}
            isPrivate={post.author?.isPrivate}
            tailwind="rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
          />
        )}
        {userData && (
          <details className="relative">
            <summary aria-label="More post actions" className="grid h-9 w-9 cursor-pointer list-none place-items-center rounded-full text-slate-300 hover:bg-white/10">
              <FiMoreHorizontal aria-hidden="true" className="h-5 w-5" />
            </summary>
            <div className="qalb-menu absolute right-0 top-10 z-30 min-w-44">
              {isOwner ? (
                <>
                  <button type="button" className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-white/10" onClick={() => { setCaptionDraft(post.caption || ''); setLocationDraft(post.location?.name || ''); setEditing(true) }}>Edit post</button>
                  <button type="button" className="block w-full rounded-lg px-3 py-2 text-left text-sm text-rose-300 hover:bg-white/10" onClick={deletePost} disabled={busy}>Delete post</button>
                </>
              ) : (
                <ReportButton targetType="post" targetId={post._id} />
              )}
              <button type="button" className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-white/10" onClick={sharePost}>Copy/share link</button>
            </div>
          </details>
        )}
      </header>

      {editing && (
        <form className="space-y-3 border-t border-white/10 p-4" onSubmit={saveEdits}>
          <label className="block text-sm font-medium text-slate-200" htmlFor={`edit-caption-${post._id}`}>Caption
            <textarea id={`edit-caption-${post._id}`} className="social-input mt-2 w-full rounded-xl px-3 py-2" maxLength={2200} rows={3} value={captionDraft} onChange={(event) => setCaptionDraft(event.target.value)} />
          </label>
          <label className="block text-sm font-medium text-slate-200" htmlFor={`edit-location-${post._id}`}>Location
            <input id={`edit-location-${post._id}`} className="social-input mt-2 w-full rounded-xl px-3 py-2" maxLength={200} value={locationDraft} onChange={(event) => setLocationDraft(event.target.value)} />
          </label>
          <div className="flex gap-2">
            <button type="submit" className="social-primary rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-60" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
            <button type="button" className="rounded-xl border border-white/15 px-4 py-2 text-sm" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
      )}

      {activeMedia && (
        <div
          className="post-media relative mx-auto flex aspect-[4/5] max-h-[70dvh] w-full items-center justify-center overflow-hidden bg-slate-950"
          onPointerDown={handlePointerStart}
          onPointerUp={handlePointerEnd}
        >
          {activeMedia.mediaType === 'video' ? (
            <div className="relative z-10 h-full w-full">
              <VideoPlayer media={activeMedia.media || post.media} />
            </div>
          ) : (
            <>
              <img src={activeMedia.media || post.media} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-45 blur-2xl" />
              <img src={activeMedia.media || post.media} alt={activeMedia.altText || post.altText || ''} className="relative z-10 h-full w-full object-contain" loading="lazy" />
            </>
          )}
          {showHeart && <GoHeartFill aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-24 w-24 -translate-x-1/2 -translate-y-1/2 text-white drop-shadow-2xl heart-animation" />}
          {mediaItems.length > 1 && (
            <>
              <button type="button" aria-label="Previous photo" className="absolute left-3 top-1/2 z-20 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white" onClick={() => goToMedia(-1)}>‹</button>
              <button type="button" aria-label="Next photo" className="absolute right-3 top-1/2 z-20 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white" onClick={() => goToMedia(1)}>›</button>
              <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 gap-1.5" aria-label={`Photo ${activeMediaIndex + 1} of ${mediaItems.length}`}>
                {mediaItems.map((item, index) => (
                  <button key={`${item.media}-${index}`} type="button" aria-label={`Show photo ${index + 1}`} aria-current={index === activeMediaIndex ? 'true' : undefined} className={`h-2 w-2 rounded-full ${index === activeMediaIndex ? 'bg-white' : 'bg-white/45'}`} onClick={() => setActiveMediaIndex(index)} />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      <div className="flex items-center gap-4 px-4 py-3 sm:px-5">
        <button type="button" aria-label={isLiked ? 'Unlike post' : 'Like post'} className="inline-flex items-center gap-1.5 text-white" onClick={handleLike}>
          {isLiked ? <GoHeartFill aria-hidden="true" className="h-6 w-6 text-rose-500" /> : <GoHeart aria-hidden="true" className="h-6 w-6" />}
          <span className="text-sm">{likesCount}</span>
        </button>
        <button type="button" aria-label={`View ${comments.length} comments`} className="inline-flex items-center gap-1.5 text-white" onClick={() => setShowComment((current) => !current)}>
          <MdOutlineComment aria-hidden="true" className="h-6 w-6" />
          <span className="text-sm">{comments.length}</span>
        </button>
        <button type="button" aria-label="Share post" className="grid h-9 w-9 place-items-center text-white" onClick={sharePost}>
          <FiShare2 aria-hidden="true" className="h-5 w-5" />
        </button>
        <button type="button" aria-label={isSaved ? 'Remove from saved posts' : 'Save post'} className="ml-auto grid h-9 w-9 place-items-center text-white" onClick={toggleSaved}>
          {isSaved ? <GoHeartFill aria-hidden="true" className="h-5 w-5 text-violet-300" /> : <MdOutlineBookmarkBorder aria-hidden="true" className="h-5 w-5" />}
        </button>
      </div>

      {post.poll?.options?.length > 0 && (
        <section className="mx-4 mb-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:mx-5" aria-label="Post poll">
          <h2 className="font-semibold text-white">{post.poll.question}</h2>
          <div className="mt-3 space-y-2">
            {post.poll.options.map((option, index) => {
              const voters = option.voters?.length || 0
              const totalVotes = post.poll.options.reduce((total, item) => total + (item.voters?.length || 0), 0)
              const percentage = totalVotes ? Math.round((voters / totalVotes) * 100) : 0
              const showResults = votedOption >= 0
              return (
                <button
                  key={`${option.text}-${index}`}
                  type="button"
                  aria-pressed={votedOption === index}
                  disabled={busy || pollEnded}
                  className="relative w-full overflow-hidden rounded-xl border border-white/10 px-3 py-3 text-left text-sm text-white disabled:cursor-default"
                  onClick={() => voteInPoll(index)}
                >
                  {showResults && <span className="absolute inset-y-0 left-0 bg-violet-500/20" style={{ width: `${percentage}%` }} />}
                  <span className="relative flex justify-between gap-3"><span>{option.text}</span>{showResults && <span>{percentage}%</span>}</span>
                </button>
              )
            })}
          </div>
          <p className="mt-2 text-xs text-slate-400">{pollEnded ? 'Poll ended' : votedOption >= 0 ? 'You can change your vote.' : 'Choose one option to vote.'}</p>
        </section>
      )}

      {post.caption && (
        <div className="px-4 pb-3 text-sm text-slate-200 sm:px-5">
          <span className={`break-words ${captionExpanded ? '' : 'line-clamp-2'}`}>{renderCaption(post.caption)}</span>
          {post.caption.length > 140 && (
            <button type="button" className="ml-1 text-slate-400 hover:text-white" onClick={() => setCaptionExpanded((value) => !value)}>
              {captionExpanded ? 'less' : 'more'}
            </button>
          )}
        </div>
      )}

      {actionError && <p className="mx-4 mb-3 rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-200 sm:mx-5" role="alert">{actionError}</p>}
      {actionMessage && <p className="mx-4 mb-3 text-xs text-emerald-200 sm:mx-5" role="status">{actionMessage}</p>}

      <button type="button" className="px-4 pb-3 text-left text-sm text-slate-400 hover:text-white sm:px-5" onClick={() => setShowComment((current) => !current)}>
        View all {comments.length} comments
      </button>

      {showComment && (
        <section className="border-t border-white/10 px-4 py-4 sm:px-5" aria-label="Post comments">
          <div className="max-h-[50dvh] space-y-4 overflow-y-auto">
            {orderedComments.map((comment) => {
              const commentAuthorId = recordId(comment.author)
              const canDelete = currentUserId && (
                String(currentUserId) === String(commentAuthorId) || isOwner
              )
              return (
                <article key={comment._id} className="rounded-xl bg-white/[0.03] p-3">
                  <div className="flex items-start gap-2">
                    <img src={comment.author?.profileImage || dp} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-300">@{comment.author?.userName || 'member'}{comment.pinned ? ' · pinned' : ''}</p>
                      <p className="mt-1 break-words text-sm text-white">{comment.message}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                        {userData && <button type="button" className="hover:text-white" onClick={() => { setReplyingTo(comment._id); setReplyText('') }}>Reply</button>}
                        {isOwner && <button type="button" className="hover:text-white" onClick={() => togglePinnedComment(comment._id)} disabled={busy}>{comment.pinned ? 'Unpin' : 'Pin'}</button>}
                        {canDelete && <button type="button" className="hover:text-rose-300" onClick={() => deleteComment(comment._id)} disabled={busy}>Delete</button>}
                        {userData && <ReportButton targetType="comment" targetId={comment._id} />}
                      </div>
                      {replyingTo === comment._id && (
                        <form className="mt-3 flex gap-2" onSubmit={(event) => handleReply(event, comment._id)}>
                          <label className="sr-only" htmlFor={`reply-${comment._id}`}>Reply to comment</label>
                          <input id={`reply-${comment._id}`} className="social-input h-10 min-w-0 flex-1 rounded-xl px-3 text-sm" maxLength={2000} value={replyText} onChange={(event) => setReplyText(event.target.value)} placeholder="Write a reply…" />
                          <button type="submit" aria-label="Send reply" className="grid h-10 w-10 place-items-center rounded-xl bg-violet-600 text-white disabled:opacity-50" disabled={busy || !replyText.trim()}><IoSendSharp aria-hidden="true" /></button>
                        </form>
                      )}
                      {comment.replies?.length > 0 && (
                        <details className="mt-3">
                          <summary className="cursor-pointer text-xs font-semibold text-violet-200">View {comment.replies.length} {comment.replies.length === 1 ? 'reply' : 'replies'}</summary>
                          <div className="mt-3 space-y-3 border-l border-white/10 pl-3">
                            {comment.replies.map((reply, index) => (
                              <div key={reply._id || `${comment._id}-reply-${index}`} className="flex gap-2">
                                <img src={reply.author?.profileImage || dp} alt="" className="h-6 w-6 shrink-0 rounded-full object-cover" />
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-slate-300">@{reply.author?.userName || 'member'}</p>
                                  <p className="mt-1 break-words text-sm text-white">{reply.message}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </details>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
            {comments.length === 0 && <p className="py-6 text-center text-sm text-slate-400">No comments yet. Start the conversation.</p>}
          </div>
          <form className="mt-4 flex gap-2" onSubmit={handleComment}>
            <label className="sr-only" htmlFor={`comment-${post._id}`}>Write a comment</label>
            <input
              id={`comment-${post._id}`}
              className="social-input h-11 min-w-0 flex-1 rounded-xl px-3 text-sm"
              maxLength={2000}
              placeholder={userData ? 'Write a comment…' : 'Sign in to comment'}
              value={commentText}
              onChange={(event) => setCommentText(event.target.value)}
            />
            <button type="submit" aria-label="Send comment" className="grid h-11 w-11 place-items-center rounded-xl bg-violet-600 text-white disabled:opacity-50" disabled={busy || !commentText.trim()}>
              <IoSendSharp aria-hidden="true" />
            </button>
          </form>
        </section>
      )}
    </article>
  )
}

export default Post
