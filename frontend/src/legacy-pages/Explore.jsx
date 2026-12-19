import { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import { FiArrowLeft, FiCompass, FiTrendingUp } from 'react-icons/fi'
import { useLocation, useNavigate } from 'react-router-dom'
import { serverUrl } from '../config'
import Post from '../components/Post'

const PAGE_SIZE = 20

export default function Explore() {
  const location = useLocation()
  const navigate = useNavigate()
  const [mode, setMode] = useState('trending')
  const [hashtagInput, setHashtagInput] = useState('')
  const [activeHashtag, setActiveHashtag] = useState('')
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [requestKey, setRequestKey] = useState(0)
  const [posts, setPosts] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')

  useEffect(() => {
    const hashtag = new URLSearchParams(location.search).get('hashtag') || ''
    if (hashtag) {
      const normalized = hashtag.startsWith('#') ? hashtag : `#${hashtag}`
      setHashtagInput(normalized)
      setActiveHashtag(normalized)
      setMode('explore')
    }
  }, [location.search])

  useEffect(() => {
    if (mode === 'explore' && !activeHashtag) {
      setPosts([])
      setStatus('success')
      setError('')
      return undefined
    }

    const controller = new AbortController()
    const endpoint = mode === 'trending' ? '/api/post/trending' : '/api/post/explore'
    const params = { limit }
    if (mode === 'explore' && activeHashtag) params.hashtag = activeHashtag

    setStatus('loading')
    setError('')
    axios.get(`${serverUrl}${endpoint}`, {
      params,
      withCredentials: true,
      signal: controller.signal
    }).then((result) => {
      if (!controller.signal.aborted) {
        setPosts(Array.isArray(result.data) ? result.data : [])
        setStatus('success')
      }
    }).catch((requestError) => {
      if (!controller.signal.aborted && !axios.isCancel(requestError)) {
        setError(requestError.response?.data?.message || 'Could not load discovery posts. Please try again.')
        setStatus('error')
      }
    })

    return () => controller.abort()
  }, [activeHashtag, limit, mode, requestKey])

  const updatePost = useCallback((updatedPost) => {
    setPosts((current) => current.map((post) => post._id === updatedPost._id ? updatedPost : post))
  }, [])

  const removePost = useCallback((postId) => {
    setPosts((current) => current.filter((post) => post._id !== postId))
  }, [])

  const submitHashtag = (event) => {
    event.preventDefault()
    const input = hashtagInput.trim()
    const normalized = input.startsWith('#') ? input : `#${input}`
    if (!/^#[a-zA-Z0-9_]+$/.test(normalized)) {
      setError('Enter one valid hashtag, such as #DilSeJudo.')
      setStatus('error')
      return
    }
    setLimit(PAGE_SIZE)
    setMode('explore')
    setActiveHashtag(normalized)
    navigate(`/explore?hashtag=${encodeURIComponent(normalized.slice(1))}`, { replace: true })
  }

  const selectMode = (nextMode) => {
    setMode(nextMode)
    setLimit(PAGE_SIZE)
    if (nextMode === 'trending') {
      setActiveHashtag('')
      navigate('/explore', { replace: true })
    }
  }

  return (
    <main className="social-page min-h-screen px-3 pb-28 pt-5 sm:px-6 sm:pt-8">
      <div className="mx-auto w-full max-w-5xl">
        <header className="mb-6 flex items-center gap-3">
          <button
            type="button"
            aria-label="Go back"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
            onClick={() => navigate('/')}
          >
            <FiArrowLeft aria-hidden="true" className="h-5 w-5" />
          </button>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-violet-300">Discover</p>
            <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">Find what moves you</h1>
          </div>
        </header>

        <div className="mb-5 grid grid-cols-2 gap-2 sm:max-w-md" role="tablist" aria-label="Discovery feed">
          {[
            { id: 'trending', label: 'Trending', icon: <FiTrendingUp aria-hidden="true" className="h-4 w-4" /> },
            { id: 'explore', label: 'Explore a hashtag', icon: <FiCompass aria-hidden="true" className="h-4 w-4" /> }
          ].map(({ id, label, icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold ${
                mode === id ? 'border-violet-400/40 bg-violet-500/15 text-white' : 'border-white/10 bg-white/[0.03] text-slate-400'
              }`}
              onClick={() => selectMode(id)}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>

        {mode === 'explore' && (
          <form className="social-card mb-6 flex flex-col gap-3 rounded-2xl p-3 sm:flex-row sm:p-4" onSubmit={submitHashtag}>
            <label htmlFor="explore-hashtag" className="sr-only">Hashtag to explore</label>
            <input
              id="explore-hashtag"
              value={hashtagInput}
              onChange={(event) => setHashtagInput(event.target.value)}
              maxLength={65}
              placeholder="#DilSeJudo"
              className="social-input h-12 min-w-0 flex-1 rounded-xl px-4"
            />
            <button type="submit" className="social-primary min-h-12 rounded-xl px-5 font-semibold text-white">
              Explore
            </button>
          </form>
        )}

        {mode === 'trending' && <p className="mb-4 text-sm text-slate-400">Popular public posts from the community.</p>}
        {mode === 'explore' && activeHashtag && <p className="mb-4 text-sm text-slate-400">Posts tagged {activeHashtag}</p>}

        {status === 'loading' && (
          <div className="space-y-4" role="status" aria-label="Loading discovery posts">
            {[0, 1, 2].map((item) => (
              <div key={item} className="social-card h-72 animate-pulse rounded-3xl bg-white/[0.03]" />
            ))}
          </div>
        )}
        {status === 'error' && (
          <div className="social-card rounded-2xl p-5 text-sm text-rose-200" role="alert">
            <p>{error}</p>
            <button type="button" className="mt-3 font-semibold underline" onClick={() => setRequestKey((current) => current + 1)}>
              Try again
            </button>
          </div>
        )}
        {status === 'success' && posts.length === 0 && (
          <div className="social-card rounded-3xl px-6 py-12 text-center">
            <h2 className="font-semibold text-white">Nothing to show yet</h2>
            <p className="mt-2 text-sm text-slate-400">Try another hashtag or come back when the community has shared more.</p>
          </div>
        )}
        {status === 'success' && posts.length > 0 && (
          <>
            <div className="flex flex-col items-center gap-5">
              {posts.map((post) => (
                <Post key={post._id} post={post} onPostUpdate={updatePost} onPostDelete={removePost} />
              ))}
            </div>
            {posts.length >= limit && limit < 100 && (
              <div className="mt-6 text-center">
                <button
                  type="button"
                  className="rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10"
                  onClick={() => setLimit((current) => Math.min(current + PAGE_SIZE, 100))}
                >
                  Load more
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  )
}
