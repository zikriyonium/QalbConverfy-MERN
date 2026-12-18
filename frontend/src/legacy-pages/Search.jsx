import React, { useCallback, useEffect, useState } from 'react'
import { FiArrowUpRight, FiClock, FiSearch, FiX } from 'react-icons/fi'
import { MdOutlineKeyboardBackspace } from 'react-icons/md'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import { serverUrl } from '../config'
import dp from '../assets/dp.webp'

const RECENT_SEARCHES_KEY = 'qalbconverfy:recent-account-searches'

function Search() {
    const navigate = useNavigate()
    const [input, setInput] = useState('')
    const [searchData, setSearchData] = useState([])
    const [recentSearches, setRecentSearches] = useState([])
    const [searchState, setSearchState] = useState('idle')
    const [errorMessage, setErrorMessage] = useState('')
    const [activeQuery, setActiveQuery] = useState('')

    useEffect(() => {
        try {
            const storedSearches = JSON.parse(window.localStorage.getItem(RECENT_SEARCHES_KEY) || '[]')
            if (Array.isArray(storedSearches)) {
                setRecentSearches(storedSearches.filter((item) => typeof item === 'string').slice(0, 5))
            }
        } catch {
            setRecentSearches([])
        }
    }, [])

    const searchAccounts = useCallback(async (query, signal) => {
        setSearchState('loading')
        setErrorMessage('')
        try {
            const result = await axios.get(`${serverUrl}/api/user/search`, {
                params: { keyWord: query },
                withCredentials: true,
                signal
            })
            if (!signal?.aborted) {
                setSearchData(Array.isArray(result.data) ? result.data : [])
                setActiveQuery(query)
                setSearchState('success')
            }
        } catch (requestError) {
            if (!axios.isCancel(requestError) && !signal?.aborted) {
                setErrorMessage(requestError.response?.data?.message || 'We could not search accounts right now.')
                setSearchState('error')
            }
        }
    }, [])

    useEffect(() => {
        const query = input.trim()
        if (!query) {
            setSearchData([])
            setActiveQuery('')
            setSearchState('idle')
            setErrorMessage('')
            return undefined
        }

        const controller = new AbortController()
        const timeout = window.setTimeout(() => searchAccounts(query, controller.signal), 300)
        return () => {
            window.clearTimeout(timeout)
            controller.abort()
        }
    }, [input, searchAccounts])

    const rememberSearch = (query) => {
        const nextSearches = [query, ...recentSearches.filter((item) => item.toLowerCase() !== query.toLowerCase())].slice(0, 5)
        setRecentSearches(nextSearches)
        try {
            window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(nextSearches))
        } catch {
            setErrorMessage('Search works, but this browser could not save recent searches.')
        }
    }

    const openProfile = (user) => {
        const query = input.trim() || user.userName
        rememberSearch(query)
        navigate(`/profile/${user.userName}`)
    }

    const clearRecentSearches = () => {
        setRecentSearches([])
        try {
            window.localStorage.removeItem(RECENT_SEARCHES_KEY)
        } catch {
            setErrorMessage('This browser could not clear recent searches.')
        }
    }

    return (
        <main className="social-page px-4 pb-28 pt-5 sm:px-8 sm:pt-8">
            <div className="mx-auto w-full max-w-4xl">
                <header className="mb-8 flex items-center gap-4">
                    <button
                        type="button"
                        aria-label="Go back"
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/10 bg-white/5 text-slate-200 transition hover:bg-white/10"
                        onClick={() => navigate('/')}
                    >
                        <MdOutlineKeyboardBackspace className="h-5 w-5" />
                    </button>
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-violet-300">Discover</p>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">Find your people</h1>
                    </div>
                </header>

                <form
                    className="social-card rounded-3xl p-3 sm:p-4"
                    role="search"
                    onSubmit={(event) => {
                        event.preventDefault()
                        const query = input.trim()
                        if (query) {
                            rememberSearch(query)
                            searchAccounts(query)
                        }
                    }}
                >
                    <label className="sr-only" htmlFor="account-search">Search accounts</label>
                    <div className="flex items-center gap-3 rounded-2xl px-3 sm:px-4">
                        <FiSearch aria-hidden="true" className="h-5 w-5 shrink-0 text-violet-300" />
                        <input
                            id="account-search"
                            type="search"
                            maxLength={80}
                            autoComplete="off"
                            placeholder="Search by name or username"
                            className="social-input h-12 min-w-0 flex-1 border-0 bg-transparent text-base shadow-none focus:border-0 focus:shadow-none sm:h-14 sm:text-lg"
                            value={input}
                            onChange={(event) => setInput(event.target.value)}
                        />
                        {input && (
                            <button
                                type="button"
                                aria-label="Clear search"
                                className="grid h-9 w-9 place-items-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
                                onClick={() => setInput('')}
                            >
                                <FiX aria-hidden="true" />
                            </button>
                        )}
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t border-white/10 px-3 pt-3 text-xs text-slate-400 sm:px-4">
                        <span>Accounts</span>
                        <span>Search updates as you type</span>
                    </div>
                </form>

                <section className="mt-7" aria-labelledby="account-results-heading">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 id="account-results-heading" className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-300">
                            {input.trim() ? `Results${activeQuery ? ` for “${activeQuery}”` : ''}` : 'Recent searches'}
                        </h2>
                        {!input.trim() && recentSearches.length > 0 && (
                            <button type="button" className="text-sm font-medium text-violet-300 hover:text-violet-200" onClick={clearRecentSearches}>
                                Clear all
                            </button>
                        )}
                    </div>

                    {!input.trim() && recentSearches.length > 0 && (
                        <div className="mb-7 flex flex-wrap gap-2">
                            {recentSearches.map((query) => (
                                <button
                                    key={query}
                                    type="button"
                                    className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 hover:border-violet-400/50 hover:bg-violet-500/10"
                                    onClick={() => setInput(query)}
                                >
                                    <FiClock aria-hidden="true" className="text-violet-300" />
                                    {query}
                                </button>
                            ))}
                        </div>
                    )}

                    <div className="space-y-3" aria-live="polite" aria-busy={searchState === 'loading'}>
                        {searchState === 'loading' && [0, 1, 2].map((item) => (
                            <div key={item} className="social-card flex animate-pulse items-center gap-4 rounded-2xl p-4">
                                <div className="h-12 w-12 rounded-full bg-white/10" />
                                <div className="flex-1 space-y-2">
                                    <div className="h-3 w-1/3 rounded bg-white/10" />
                                    <div className="h-3 w-1/2 rounded bg-white/10" />
                                </div>
                            </div>
                        ))}

                        {searchState === 'error' && (
                            <div className="social-card rounded-2xl p-5 text-sm text-rose-200" role="alert">
                                {errorMessage}
                                <button type="button" className="ml-2 font-semibold underline" onClick={() => searchAccounts(input.trim())}>
                                    Try again
                                </button>
                            </div>
                        )}

                        {searchState === 'success' && searchData.length === 0 && (
                            <div className="social-card rounded-3xl px-6 py-12 text-center">
                                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-violet-500/15 text-violet-300">
                                    <FiSearch aria-hidden="true" className="h-6 w-6" />
                                </div>
                                <h3 className="mt-4 font-semibold text-white">No accounts found</h3>
                                <p className="mt-1 text-sm text-slate-400">Try a different name or username.</p>
                            </div>
                        )}

                        {searchState === 'idle' && !recentSearches.length && (
                            <div className="social-card rounded-3xl px-6 py-12 text-center">
                                <p className="text-lg font-semibold text-white">Start with a name or username</p>
                                <p className="mt-2 text-sm text-slate-400">Discover public and private accounts on QalbConverfy.</p>
                            </div>
                        )}

                        {searchData.map((user) => (
                            <button
                                key={user._id || user.userName}
                                type="button"
                                className="social-card flex w-full items-center gap-4 rounded-2xl p-3 text-left transition hover:-translate-y-0.5 hover:border-violet-400/40 hover:bg-slate-800/90 sm:p-4"
                                onClick={() => openProfile(user)}
                            >
                                <img
                                    src={user.profileImage || dp}
                                    alt=""
                                    className="h-12 w-12 shrink-0 rounded-full border border-white/15 object-cover sm:h-14 sm:w-14"
                                />
                                <span className="min-w-0 flex-1">
                                    <span className="flex flex-wrap items-center gap-2 font-semibold text-white">
                                        <span className="truncate">{user.userName}</span>
                                        {user.isVerified && <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-[10px] font-semibold text-blue-200">Verified</span>}
                                        {user.isPrivate && <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-300">Private</span>}
                                    </span>
                                    <span className="mt-1 block truncate text-sm text-slate-400">{user.name || 'QalbConverfy member'}</span>
                                </span>
                                <FiArrowUpRight aria-hidden="true" className="h-5 w-5 shrink-0 text-slate-500" />
                            </button>
                        ))}
                    </div>
                </section>

                {errorMessage && searchState !== 'error' && (
                    <p className="mt-4 text-sm text-amber-200" role="status">{errorMessage}</p>
                )}
            </div>
        </main>
    )
}

export default Search
