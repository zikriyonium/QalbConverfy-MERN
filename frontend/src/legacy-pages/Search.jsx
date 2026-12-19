import React, { useCallback, useEffect, useRef, useState } from 'react'
import { FiArrowLeft, FiArrowUpRight, FiClock, FiHash, FiImage, FiMessageCircle, FiSearch, FiUsers, FiVideo, FiX } from 'react-icons/fi'
import axios from 'axios'
import { useLocation, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { serverUrl } from '../config'
import dp from '../assets/dp.webp'
import FollowButton from '../components/FollowButton'
import Post from '../components/Post'
import LoopCard from '../components/LoopCard'
import CreatorActions from '../components/CreatorActions'
import { setSelectedUser } from '../redux/messageSlice'

const RECENT_SEARCHES_KEY = 'qalbconverfy:recent-searches'
const TABS = [
    { id: 'accounts', label: 'Accounts', Icon: FiUsers },
    { id: 'posts', label: 'Posts', Icon: FiImage },
    { id: 'loops', label: 'Loops', Icon: FiVideo },
    { id: 'hashtags', label: 'Hashtags', Icon: FiHash },
    { id: 'followers', label: 'Followers', Icon: FiUsers },
    { id: 'following', label: 'Following', Icon: FiUsers }
]

function Search() {
    const navigate = useNavigate()
    const location = useLocation()
    const dispatch = useDispatch()
    const { userData } = useSelector((state) => state.user)
    const [input, setInput] = useState(() => new URLSearchParams(location.search).get('q') || '')
    const [activeTab, setActiveTab] = useState(() => {
        const requested = new URLSearchParams(location.search).get('type')
        return TABS.some((tab) => tab.id === requested) ? requested : 'accounts'
    })
    const [items, setItems] = useState([])
    const [recentSearches, setRecentSearches] = useState([])
    const [searchState, setSearchState] = useState('idle')
    const [loadingMore, setLoadingMore] = useState(false)
    const [errorMessage, setErrorMessage] = useState('')
    const [activeQuery, setActiveQuery] = useState('')
    const [nextCursor, setNextCursor] = useState(null)
    const [selectedLoop, setSelectedLoop] = useState(null)
    const requestId = useRef(0)
    const isRelationshipSearch = activeTab === 'followers' || activeTab === 'following'
    const tabLabel = TABS.find((tab) => tab.id === activeTab)?.label || 'Accounts'

    useEffect(() => {
        const requested = new URLSearchParams(location.search).get('type')
        if (TABS.some((tab) => tab.id === requested)) setActiveTab(requested)
    }, [location.search])

    useEffect(() => {
        try {
            const stored = JSON.parse(window.localStorage.getItem(RECENT_SEARCHES_KEY) || '[]')
            if (Array.isArray(stored)) {
                setRecentSearches(stored.filter((item) => typeof item === 'string').slice(0, 6))
            }
        } catch {
            setErrorMessage('Recent searches could not be read from this browser.')
        }
    }, [])

    const rememberSearch = (query) => {
        const nextSearches = [query, ...recentSearches.filter((item) => item.toLowerCase() !== query.toLowerCase())].slice(0, 6)
        setRecentSearches(nextSearches)
        try {
            window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(nextSearches))
        } catch {
            setErrorMessage('Search works, but this browser could not save recent searches.')
        }
    }

    const runSearch = useCallback(async (query, { cursor = null, append = false, signal } = {}) => {
        const trimmedQuery = query.trim()
        if (!isRelationshipSearch && !trimmedQuery) {
            setItems([])
            setActiveQuery('')
            setNextCursor(null)
            setSearchState('idle')
            setErrorMessage('')
            return
        }

        const currentRequestId = ++requestId.current
        setErrorMessage('')
        if (append) setLoadingMore(true)
        else setSearchState('loading')

        const endpoint = isRelationshipSearch ? '/api/search/relationships' : '/api/search'
        const params = isRelationshipSearch
            ? { direction: activeTab, query: trimmedQuery || undefined, cursor: cursor || undefined, limit: 20 }
            : { type: activeTab, query: trimmedQuery, cursor: cursor || undefined, limit: 20 }

        try {
            const result = await axios.get(`${serverUrl}${endpoint}`, {
                params,
                withCredentials: true,
                signal
            })
            if (signal?.aborted || currentRequestId !== requestId.current) return
            const pageItems = Array.isArray(result.data.items) ? result.data.items : []
            setItems((current) => append ? [...current, ...pageItems] : pageItems)
            setNextCursor(result.data.nextCursor || null)
            setActiveQuery(trimmedQuery)
            setSearchState('success')
        } catch (requestError) {
            if (!signal?.aborted && currentRequestId === requestId.current && !axios.isCancel(requestError)) {
                setErrorMessage(requestError.response?.data?.message || 'We could not search right now. Please try again.')
                setSearchState('error')
            }
        } finally {
            if (currentRequestId === requestId.current) setLoadingMore(false)
        }
    }, [activeTab, isRelationshipSearch])

    useEffect(() => {
        const query = input.trim()
        if (!isRelationshipSearch && !query) {
            setItems([])
            setActiveQuery('')
            setNextCursor(null)
            setSearchState('idle')
            setErrorMessage('')
            return undefined
        }

        const controller = new AbortController()
        const timeout = window.setTimeout(() => runSearch(query, { signal: controller.signal }), 300)
        return () => {
            window.clearTimeout(timeout)
            controller.abort()
            requestId.current += 1
        }
    }, [activeTab, input, isRelationshipSearch, runSearch])

    const clearRecentSearches = () => {
        setRecentSearches([])
        try {
            window.localStorage.removeItem(RECENT_SEARCHES_KEY)
        } catch {
            setErrorMessage('This browser could not clear recent searches.')
        }
    }

    const updateItem = (updatedItem) => {
        setItems((current) => current.map((item) => item._id === updatedItem._id ? updatedItem : item))
    }

    const removeItem = (itemId) => {
        setItems((current) => current.filter((item) => item._id !== itemId))
    }

    const startMessage = (user) => {
        dispatch(setSelectedUser(user))
        navigate('/messageArea')
    }

    const selectTab = (tab) => {
        setActiveTab(tab)
        setSelectedLoop(null)
        if (tab === 'followers' || tab === 'following') {
            navigate(`/search?type=${tab}`, { replace: true })
        } else if (location.search) {
            navigate('/search', { replace: true })
        }
    }

    const handleSubmit = (event) => {
        event.preventDefault()
        const query = input.trim()
        if (query) rememberSearch(query)
        runSearch(query)
    }

    const renderEmptyState = () => {
        if (searchState === 'loading') {
            return (
                <div className="space-y-3" aria-label="Loading search results">
                    {[0, 1, 2].map((item) => (
                        <div key={item} className="social-card flex animate-pulse items-center gap-4 rounded-2xl p-4">
                            <div className="h-12 w-12 rounded-2xl bg-white/10" />
                            <div className="flex-1 space-y-2">
                                <div className="h-3 w-1/3 rounded bg-white/10" />
                                <div className="h-3 w-1/2 rounded bg-white/10" />
                            </div>
                        </div>
                    ))}
                </div>
            )
        }
        if (searchState === 'error') {
            return (
                <div className="social-card rounded-2xl p-5 text-sm text-rose-200" role="alert">
                    <p>{errorMessage}</p>
                    {!userData && activeTab !== 'accounts' && (
                        <button type="button" className="mt-3 font-semibold text-violet-200 underline" onClick={() => navigate('/signin')}>
                            Sign in to search {tabLabel.toLowerCase()}
                        </button>
                    )}
                    <button type="button" className="ml-3 font-semibold underline" onClick={() => runSearch(input)}>
                        Try again
                    </button>
                </div>
            )
        }
        if (searchState === 'success' && items.length === 0) {
            return (
                <div className="social-card rounded-3xl px-6 py-12 text-center">
                    <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-violet-500/15 text-violet-300">
                        <FiSearch aria-hidden="true" className="h-6 w-6" />
                    </div>
                    <h3 className="mt-4 font-semibold text-white">No {tabLabel.toLowerCase()} found</h3>
                    <p className="mt-1 text-sm text-slate-400">Try another search or check back later.</p>
                </div>
            )
        }
        if (searchState === 'idle' && !input.trim() && !isRelationshipSearch) {
            return (
                <div className="social-card rounded-3xl px-6 py-12 text-center">
                    <p className="text-lg font-semibold text-white">Search accounts, posts, loops and hashtags</p>
                    <p className="mt-2 text-sm text-slate-400">Discover creators and moments across QalbConverfy.</p>
                </div>
            )
        }
        return null
    }

    return (
        <main className="social-page min-h-screen px-4 pb-28 pt-5 sm:px-8 sm:pt-8">
            <div className="mx-auto w-full max-w-5xl">
                <header className="mb-6 flex items-center gap-4">
                    <button
                        type="button"
                        aria-label="Go back"
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/5 text-slate-200 transition hover:bg-white/10"
                        onClick={() => navigate('/')}
                    >
                        <FiArrowLeft aria-hidden="true" className="h-5 w-5" />
                    </button>
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-violet-300">Discover</p>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">Find your people</h1>
                    </div>
                </header>

                <form className="social-card rounded-2xl p-3 sm:p-4" role="search" onSubmit={handleSubmit}>
                    <label className="sr-only" htmlFor="global-search">Search {tabLabel.toLowerCase()}</label>
                    <div className="flex items-center gap-3 px-3 sm:px-4">
                        <FiSearch aria-hidden="true" className="h-5 w-5 shrink-0 text-violet-300" />
                        <input
                            id="global-search"
                            type="search"
                            maxLength={80}
                            autoComplete="off"
                            placeholder={isRelationshipSearch ? `Search ${activeTab}` : `Search ${tabLabel.toLowerCase()}`}
                            className="social-input h-12 min-w-0 flex-1 border-0 bg-transparent text-base shadow-none focus:border-0 focus:shadow-none sm:h-14 sm:text-lg"
                            value={input}
                            onChange={(event) => setInput(event.target.value)}
                        />
                        {input && (
                            <button type="button" aria-label="Clear search" className="grid h-9 w-9 place-items-center rounded-2xl text-slate-400 hover:bg-white/10 hover:text-white" onClick={() => setInput('')}>
                                <FiX aria-hidden="true" />
                            </button>
                        )}
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t border-white/10 px-3 pt-3 text-xs text-slate-400 sm:px-4">
                        <span>{tabLabel}{activeQuery ? ` · “${activeQuery}”` : ''}</span>
                        <span>Results update as you type</span>
                    </div>
                </form>

                <div className="mt-5 flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Search categories">
                    {TABS.map(({ id, label, Icon }) => (
                        <button
                            key={id}
                            type="button"
                            role="tab"
                            aria-selected={activeTab === id}
                            className={`inline-flex shrink-0 items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-semibold transition ${
                                activeTab === id
                                    ? 'border-violet-400/50 bg-violet-500/20 text-white'
                                    : 'border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/10 hover:text-white'
                            }`}
                            onClick={() => selectTab(id)}
                        >
                            {React.createElement(Icon, { 'aria-hidden': true, className: 'h-4 w-4' })}
                            {label}
                        </button>
                    ))}
                </div>

                {activeTab === 'accounts' && !input.trim() && recentSearches.length > 0 && (
                    <section className="mt-6" aria-labelledby="recent-searches-heading">
                        <div className="mb-3 flex items-center justify-between">
                            <h2 id="recent-searches-heading" className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-300">Recent searches</h2>
                            <button type="button" className="text-sm font-medium text-violet-300 hover:text-violet-200" onClick={clearRecentSearches}>Clear all</button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {recentSearches.map((query) => (
                                <button
                                    key={query}
                                    type="button"
                                    className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 hover:border-violet-400/50 hover:bg-violet-500/10"
                                    onClick={() => setInput(query)}
                                >
                                    <FiClock aria-hidden="true" className="text-violet-300" />
                                    {query}
                                </button>
                            ))}
                        </div>
                    </section>
                )}

                <section className="mt-6" aria-label={`${tabLabel} search results`} aria-live="polite" aria-busy={searchState === 'loading'}>
                    {items.length > 0 && activeTab === 'accounts' && (
                        <div className="space-y-3">
                            {items.map((user) => (
                                <article key={user._id} className="social-card flex flex-col items-stretch gap-3 rounded-2xl p-3 transition hover:border-violet-400/40 sm:flex-row sm:items-center sm:gap-4 sm:p-4">
                                    <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left sm:gap-4" onClick={() => navigate(`/${encodeURIComponent(user.userName)}`)}>
                                        <img src={user.profileImage || dp} alt="" className="h-12 w-12 shrink-0 rounded-2xl border border-white/15 object-cover sm:h-14 sm:w-14" />
                                        <span className="min-w-0">
                                            <span className="flex flex-wrap items-center gap-2 font-semibold text-white">
                                                <span className="truncate">@{user.userName}</span>
                                                {user.isVerified && <span className="rounded-2xl bg-blue-500/15 px-2 py-0.5 text-[10px] font-semibold text-blue-200">Verified</span>}
                                                {user.isPrivate && <span className="rounded-2xl bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-300">Private</span>}
                                            </span>
                                            <span className="mt-1 block truncate text-sm text-slate-400">{user.name || 'QalbConverfy member'}</span>
                                        </span>
                                        <FiArrowUpRight aria-hidden="true" className="ml-auto h-5 w-5 shrink-0 text-slate-500" />
                                    </button>
                                    {userData && user._id !== userData._id && (
                                        <div className="flex flex-col items-stretch gap-2 sm:items-end">
                                            <button
                                                type="button"
                                                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-blue-400/30 bg-blue-500/10 px-3 py-2 text-sm font-semibold text-blue-100 hover:bg-blue-500/20"
                                                onClick={() => startMessage(user)}
                                            >
                                                <FiMessageCircle aria-hidden="true" />
                                                Message
                                            </button>
                                            <FollowButton
                                                targetUserId={user._id}
                                                isPrivate={user.isPrivate}
                                                isRequested={user.isRequested}
                                                tailwind="rounded-2xl border border-violet-300/30 bg-violet-500/10 px-3 py-2 text-sm font-semibold text-violet-100 hover:bg-violet-500/20"
                                            />
                                            <CreatorActions creatorId={user._id} creatorName={user.userName} />
                                        </div>
                                    )}
                                </article>
                            ))}
                        </div>
                    )}

                    {items.length > 0 && activeTab === 'posts' && (
                        <div className="flex flex-col items-center gap-5">
                            {items.map((post) => <Post key={post._id} post={post} onPostUpdate={updateItem} onPostDelete={removeItem} />)}
                        </div>
                    )}

                    {items.length > 0 && activeTab === 'loops' && (
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                            {items.map((loop) => (
                                <button
                                    key={loop._id}
                                    type="button"
                                    className="group relative aspect-[9/12] overflow-hidden rounded-2xl border border-white/10 bg-slate-900 text-left"
                                    onClick={() => setSelectedLoop(loop)}
                                    aria-label={`Play loop by ${loop.author?.userName || 'creator'}: ${loop.caption || 'video'}`}
                                >
                                    <video src={loop.media} poster={loop.thumbnail || undefined} preload="metadata" muted playsInline className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-3 pt-10 text-left text-xs text-white">
                                        <span className="block truncate font-semibold">@{loop.author?.userName}</span>
                                        <span className="mt-1 block truncate text-white/75">{loop.caption}</span>
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}

                    {items.length > 0 && activeTab === 'hashtags' && (
                        <div className="grid gap-3 sm:grid-cols-2">
                            {items.map((item) => (
                                <button
                                    key={item.tag}
                                    type="button"
                                    className="social-card flex items-center gap-4 rounded-2xl p-4 text-left transition hover:border-violet-400/40"
                                    onClick={() => {
                                        setInput(item.tag)
                                        setActiveTab('posts')
                                    }}
                                >
                                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-fuchsia-500/15 text-fuchsia-200"><FiHash aria-hidden="true" /></span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate font-semibold text-white">{item.tag}</span>
                                        <span className="mt-1 block text-sm text-slate-400">{item.postCount} posts</span>
                                    </span>
                                    <FiArrowUpRight aria-hidden="true" className="h-5 w-5 text-slate-500" />
                                </button>
                            ))}
                        </div>
                    )}

                    {items.length > 0 && isRelationshipSearch && (
                        <div className="space-y-3">
                            {items.map((user) => (
                                <article key={user._id} className="social-card flex items-center gap-3 rounded-2xl p-3 sm:gap-4 sm:p-4">
                                    <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left sm:gap-4" onClick={() => navigate(`/${encodeURIComponent(user.userName)}`)}>
                                        <img src={user.profileImage || dp} alt="" className="h-12 w-12 shrink-0 rounded-2xl object-cover" />
                                        <span className="min-w-0">
                                            <span className="block truncate font-semibold text-white">@{user.userName}</span>
                                            <span className="mt-1 block truncate text-sm text-slate-400">{user.name || 'QalbConverfy member'}</span>
                                        </span>
                                        <FiArrowUpRight aria-hidden="true" className="ml-auto h-5 w-5 shrink-0 text-slate-500" />
                                    </button>
                                    {userData && user._id !== userData._id && (
                                        <FollowButton
                                            targetUserId={user._id}
                                            isPrivate={user.isPrivate}
                                            isRequested={user.isRequested}
                                            tailwind="rounded-2xl border border-violet-300/30 bg-violet-500/10 px-3 py-2 text-sm font-semibold text-violet-100"
                                        />
                                    )}
                                </article>
                            ))}
                        </div>
                    )}

                    {!items.length && renderEmptyState()}
                    {nextCursor && items.length > 0 && (
                        <div className="mt-6 text-center">
                            <button
                                type="button"
                                className="social-primary rounded-2xl px-6 py-3 font-semibold text-white disabled:opacity-60"
                                disabled={loadingMore}
                                onClick={() => runSearch(input, { cursor: nextCursor, append: true })}
                            >
                                {loadingMore ? 'Loading…' : 'Load more'}
                            </button>
                        </div>
                    )}
                </section>
            </div>

            {selectedLoop && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90" role="dialog" aria-modal="true" aria-label="Loop player">
                    <button type="button" className="absolute right-4 top-4 z-[210] grid h-11 w-11 place-items-center rounded-2xl bg-white/10 text-white hover:bg-white/20" aria-label="Close loop" onClick={() => setSelectedLoop(null)}>
                        <FiX aria-hidden="true" className="h-5 w-5" />
                    </button>
                    <LoopCard loop={selectedLoop} onLoopUpdate={updateItem} />
                </div>
            )}
        </main>
    )
}

export default Search
