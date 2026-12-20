import axios from 'axios'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { FiBookmark, FiGrid, FiLink, FiLogOut, FiPlay, FiSettings, FiShare2, FiYoutube } from 'react-icons/fi'
import { MdOutlineKeyboardBackspace } from 'react-icons/md'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, useParams } from 'react-router-dom'
import { serverUrl } from '../config'
import dp from '../assets/dp.webp'
import FollowButton from '../components/FollowButton'
import LoopCard from '../components/LoopCard'
import Post from '../components/Post'
import { setSelectedUser } from '../redux/messageSlice'
import { setLoopData } from '../redux/loopSlice'
import { setPostData } from '../redux/postSlice'
import { setCurrentUserStory, setStoryData, setStoryList } from '../redux/storySlice'
import {
    setFollowing,
    setNotificationData,
    setProfileData,
    setSearchData,
    setSuggestedUsers,
    setUserData
} from '../redux/userSlice'

const isValidVideoId = (videoId) => /^[A-Za-z0-9_-]{11}$/.test(videoId || '')
const recordId = (record) => (typeof record === 'string' ? record : record?._id)

function Profile() {
    const { userName } = useParams()
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const { profileData, userData } = useSelector((state) => state.user)
    const postData = useSelector((state) => Array.isArray(state.post.postData) ? state.post.postData : [])
    const [activeTab, setActiveTab] = useState('posts')
    const [profileLoading, setProfileLoading] = useState(true)
    const [profileError, setProfileError] = useState(false)
    const [loggingOut, setLoggingOut] = useState(false)
    const [notice, setNotice] = useState('')
    const [selectedContent, setSelectedContent] = useState(null)
    const [publicProfile, setPublicProfile] = useState(null)
    const [youtubeStatus, setYoutubeStatus] = useState(null)
    const [youtubeVideos, setYoutubeVideos] = useState([])
    const [youtubeTab, setYoutubeTab] = useState('videos')
    const [youtubeLoading, setYoutubeLoading] = useState(true)
    const [youtubeError, setYoutubeError] = useState('')

    const isOwnProfile = Boolean(userData && profileData?._id === userData._id)
    const profileId = profileData?._id || profileData?.userName
    const followers = Array.isArray(profileData?.followers) ? profileData.followers : []
    const following = Array.isArray(profileData?.following) ? profileData.following : []
    const isFollowing = Boolean(profileData?.relationship?.following || followers.some((user) => recordId(user) === userData?._id))
    const isPrivatePreview = Boolean(profileData?.isPrivate && !isOwnProfile && !isFollowing)

    const posts = useMemo(() => (
        Array.isArray(profileData?.posts)
            ? profileData.posts
                .filter((post) => post && post.draft !== true)
                .map((post) => ({
                    ...post,
                    author: post.author?.userName ? post.author : {
                        _id: profileData._id,
                        name: profileData.name,
                        userName: profileData.userName,
                        profileImage: profileData.profileImage
                    }
                }))
            : []
    ), [profileData])
    const loops = Array.isArray(profileData?.loops)
        ? profileData.loops.map((loop) => ({
            ...loop,
            author: loop.author?.userName ? loop.author : {
                _id: profileData._id,
                name: profileData.name,
                userName: profileData.userName,
                profileImage: profileData.profileImage
            }
        }))
        : []
    const savedIds = useMemo(() => new Set([
        ...(Array.isArray(userData?.saved) ? userData.saved : []),
        ...(Array.isArray(profileData?.saved) ? profileData.saved : [])
    ].map(recordId).filter(Boolean)), [profileData?.saved, userData?.saved])
    const savedPosts = useMemo(() => {
        const allPosts = [
            ...(Array.isArray(profileData?.saved) ? profileData.saved : []),
            ...posts,
            ...postData
        ].filter((post, index, list) =>
            post?._id && list.findIndex((candidate) => candidate?._id === post._id) === index
        )
        return allPosts.filter((post) => savedIds.has(post._id))
    }, [posts, postData, profileData?.saved, savedIds])

    const handleProfile = useCallback(async (signal) => {
        setProfileLoading(true)
        setProfileError(false)
        try {
            const endpoint = userData ? '/api/user/getProfile/' : '/api/public/users/'
            const result = await axios.get(`${serverUrl}${endpoint}${encodeURIComponent(userName)}`, {
                withCredentials: true,
                signal
            })
            if (!signal?.aborted) dispatch(setProfileData(result.data))
        } catch (error) {
            if (!axios.isCancel(error) && !signal?.aborted) {
                dispatch(setProfileData(null))
                setProfileError(true)
            }
        } finally {
            if (!signal?.aborted) setProfileLoading(false)
        }
    }, [dispatch, userName, userData])

    useEffect(() => {
        const controller = new AbortController()
        setActiveTab('posts')
        setPublicProfile(null)
        dispatch(setProfileData(null))
        handleProfile(controller.signal)
        return () => controller.abort()
    }, [dispatch, handleProfile])

    useEffect(() => {
        if (!profileId) return undefined

        const controller = new AbortController()
        const loadYouTube = async () => {
            setYoutubeLoading(true)
            setYoutubeError('')
            try {
                if (isOwnProfile) {
                    const [statusResult, videosResult] = await Promise.all([
                        axios.get(`${serverUrl}/api/youtube/status`, { withCredentials: true, signal: controller.signal }),
                        axios.get(`${serverUrl}/api/youtube/videos/imported`, { withCredentials: true, signal: controller.signal })
                    ])
                    if (!controller.signal.aborted) {
                        setYoutubeStatus(statusResult.data)
                        setYoutubeVideos(Array.isArray(videosResult.data?.videos) ? videosResult.data.videos : [])
                    }
                } else {
                    const result = await axios.get(
                        `${serverUrl}/api/public/users/${encodeURIComponent(userName)}`,
                        { withCredentials: true, signal: controller.signal }
                    )
                    if (!controller.signal.aborted) setPublicProfile(result.data)
                }
            } catch (error) {
                if (!axios.isCancel(error) && !controller.signal.aborted) {
                    setYoutubeError(error.response?.data?.message || 'YouTube content could not be loaded.')
                }
            } finally {
                if (!controller.signal.aborted) setYoutubeLoading(false)
            }
        }

        loadYouTube()
        return () => controller.abort()
    }, [isOwnProfile, profileId, userName])

    useEffect(() => {
        if (!selectedContent) return undefined
        const closeOnEscape = (event) => {
            if (event.key === 'Escape') setSelectedContent(null)
        }
        window.addEventListener('keydown', closeOnEscape)
        return () => window.removeEventListener('keydown', closeOnEscape)
    }, [selectedContent])

    const handleLogOut = async () => {
        if (loggingOut) return
        setLoggingOut(true)
        setNotice('')
        try {
            await axios.post(`${serverUrl}/api/auth/signout`, {}, { withCredentials: true })
            dispatch(setUserData(null))
            dispatch(setProfileData(null))
            dispatch(setSuggestedUsers(null))
            dispatch(setSearchData(null))
            dispatch(setFollowing([]))
            dispatch(setNotificationData([]))
            dispatch(setPostData([]))
            dispatch(setLoopData([]))
            dispatch(setStoryData([]))
            dispatch(setStoryList([]))
            dispatch(setCurrentUserStory(null))
            navigate('/signin', { replace: true })
        } catch (error) {
            setNotice(error.response?.data?.message || 'Unable to sign out right now. Please try again.')
        } finally {
            setLoggingOut(false)
        }
    }

    const shareProfile = async () => {
        const shareUrl = `${window.location.origin}/${encodeURIComponent(profileData.userName)}`
        try {
            if (navigator.share) {
                await navigator.share({ title: `${profileData.name} on QalbConverfy`, url: shareUrl })
            } else if (navigator.clipboard) {
                await navigator.clipboard.writeText(shareUrl)
                setNotice('Profile link copied.')
            } else {
                setNotice(shareUrl)
            }
        } catch (error) {
            if (error?.name !== 'AbortError') setNotice('Could not share this profile.')
        }
    }

    const updateProfilePost = (updatedPost) => {
        dispatch(setProfileData({
            ...profileData,
            posts: (profileData.posts || []).map((post) => post._id === updatedPost._id ? updatedPost : post)
        }))
        if (Array.isArray(postData) && postData.some((post) => post._id === updatedPost._id)) {
            dispatch(setPostData(postData.map((post) => post._id === updatedPost._id ? updatedPost : post)))
        }
    }

    const removeProfilePost = (postId) => {
        dispatch(setProfileData({
            ...profileData,
            posts: (profileData.posts || []).filter((post) => post._id !== postId)
        }))
        dispatch(setPostData((Array.isArray(postData) ? postData : []).filter((post) => post._id !== postId)))
        setSelectedContent(null)
    }

    const updateProfileLoop = (updatedLoop) => {
        dispatch(setProfileData({
            ...profileData,
            loops: (profileData.loops || []).map((loop) => loop._id === updatedLoop._id ? updatedLoop : loop)
        }))
    }

    const updateYouTubeTab = (nextTab) => {
        setYoutubeTab(nextTab)
        setActiveTab('youtube')
    }

    if (profileLoading) {
        return (
            <main className="social-page flex min-h-screen items-center justify-center px-4" role="status">
                <div className="social-card w-full max-w-md animate-pulse rounded-3xl p-8 text-center text-slate-300">
                    Loading profile…
                </div>
            </main>
        )
    }

    if (profileError || !profileData) {
        return (
            <main className="social-page flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center" role="alert">
                <h1 className="text-xl font-semibold text-white">We couldn’t load this profile</h1>
                <p className="text-sm text-slate-400">The profile may be unavailable, or your connection may have changed.</p>
                <button className="social-primary rounded-xl px-5 py-3 font-semibold text-white" onClick={() => handleProfile()}>
                    Try again
                </button>
                {userData && (
                    <button
                        type="button"
                        className="brand-control inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 via-violet-700 to-fuchsia-700 px-5 py-3 font-semibold text-white shadow-md shadow-violet-900/20 disabled:opacity-60"
                        onClick={handleLogOut}
                        disabled={loggingOut}
                    >
                        <FiLogOut aria-hidden="true" />
                        {loggingOut ? 'Signing out…' : 'Log out'}
                    </button>
                )}
                {notice && <p className="text-sm text-rose-300" role="alert">{notice}</p>}
            </main>
        )
    }

    const channelTitle = isOwnProfile ? youtubeStatus?.channelTitle : publicProfile?.youtubeChannelTitle
    const availableVideos = isOwnProfile ? youtubeVideos : (publicProfile?.youtubeVideos || [])
    const visibleVideos = availableVideos.filter((video) =>
        isValidVideoId(video.videoId) && Boolean(video.isShort) === (youtubeTab === 'shorts')
    )
    const postCount = profileData.counts?.posts ?? posts.length
    const followerCount = profileData.counts?.followers ?? followers.length
    const followingCount = profileData.counts?.following ?? following.length
    const contentTabs = [
        { id: 'posts', label: 'Posts', Icon: FiGrid },
        { id: 'loops', label: 'Loops', Icon: FiPlay },
        ...(isOwnProfile ? [{ id: 'saved', label: 'Saved', Icon: FiBookmark }] : []),
        { id: 'youtube', label: 'YouTube', Icon: FiYoutube }
    ]

    return (
        <main className="social-page px-3 pb-28 sm:px-6 sm:pt-5">
            <div className="mx-auto w-full max-w-5xl">
                <header className="flex h-16 items-center justify-between gap-3">
                    <button
                        type="button"
                        aria-label="Go back"
                        className="brand-control grid h-10 w-10 place-items-center rounded-xl border border-blue-700 bg-blue-800 text-white shadow-sm shadow-blue-900/20 transition hover:bg-blue-700"
                        onClick={() => navigate('/')}
                    >
                        <MdOutlineKeyboardBackspace className="h-6 w-6" />
                    </button>
                    <div className="min-w-0 flex-1 text-center">
                        <p className="truncate font-semibold text-white">{profileData.userName}</p>
                        <p className="text-xs text-slate-500">Profile</p>
                    </div>
                    {isOwnProfile ? (
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                aria-label="Account safety and YouTube settings"
                                className="brand-control grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-blue-600 via-violet-600 to-fuchsia-600 text-white shadow-md shadow-violet-900/20 hover:brightness-110"
                                onClick={() => navigate('/account/safety')}
                            >
                                <FiSettings aria-hidden="true" className="h-5 w-5" />
                            </button>
                            <button
                                type="button"
                                className="brand-control inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 via-violet-700 to-fuchsia-700 px-3 text-sm font-semibold text-white shadow-md shadow-violet-900/20 hover:brightness-110 disabled:opacity-60"
                                onClick={handleLogOut}
                                disabled={loggingOut}
                            >
                                <FiLogOut aria-hidden="true" className="h-4 w-4" />
                                {loggingOut ? 'Signing out…' : 'Log out'}
                            </button>
                        </div>
                    ) : !userData ? (
                        <button type="button" className="social-primary rounded-xl px-4 py-2 text-sm font-semibold text-white" onClick={() => navigate(`/signin?returnTo=/${encodeURIComponent(profileData?.userName || userName)}`)}>
                            Sign in
                        </button>
                    ) : null}
                </header>

                <section className="social-card mt-2 rounded-3xl p-5 sm:p-8">
                    <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-9">
                        <div className="mx-auto h-24 w-24 shrink-0 rounded-full bg-gradient-to-br from-blue-400 via-violet-500 to-fuchsia-500 p-[3px] sm:mx-0 sm:h-32 sm:w-32">
                            <img
                                src={profileData.profileImage || dp}
                                alt={`${profileData.name || profileData.userName}'s profile`}
                                className="h-full w-full rounded-full border-4 border-[#0b1020] object-cover"
                            />
                        </div>

                        <div className="min-w-0 flex-1 text-center sm:text-left">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                                <div>
                                    <h1 className="text-2xl font-bold text-white">{profileData.name || profileData.userName}</h1>
                                    <p className="mt-1 text-sm text-slate-400">@{profileData.userName}</p>
                                </div>
                                {profileData.isPrivate && (
                                    <span className="mx-auto rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300 sm:mx-0">
                                        Private account
                                    </span>
                                )}
                            </div>
                            {profileData.profession && <p className="mt-3 text-sm font-medium text-violet-200">{profileData.profession}</p>}
                            {profileData.bio && <p className="mx-auto mt-3 max-w-2xl whitespace-pre-wrap text-sm leading-6 text-slate-300 sm:mx-0">{profileData.bio}</p>}

                            <dl className="mt-6 grid grid-cols-3 gap-3 border-y border-white/10 py-4 sm:max-w-lg sm:gap-8">
                                <div className="text-center sm:text-left">
                                    <dt className="text-xl font-bold text-white">{postCount}</dt>
                                    <dd className="text-xs text-slate-400">Posts</dd>
                                </div>
                                <div className="text-center sm:text-left">
                                    <dt className="text-xl font-bold text-white">
                                        {isOwnProfile ? <button type="button" className="hover:text-violet-200" onClick={() => navigate('/search?type=followers')}>{followerCount}</button> : followerCount}
                                    </dt>
                                    <dd className="text-xs text-slate-400">
                                        {isOwnProfile ? <button type="button" className="hover:text-violet-200" onClick={() => navigate('/search?type=followers')}>Followers</button> : 'Followers'}
                                    </dd>
                                </div>
                                <div className="text-center sm:text-left">
                                    <dt className="text-xl font-bold text-white">
                                        {isOwnProfile ? <button type="button" className="hover:text-violet-200" onClick={() => navigate('/search?type=following')}>{followingCount}</button> : followingCount}
                                    </dt>
                                    <dd className="text-xs text-slate-400">
                                        {isOwnProfile ? <button type="button" className="hover:text-violet-200" onClick={() => navigate('/search?type=following')}>Following</button> : 'Following'}
                                    </dd>
                                </div>
                            </dl>

                            <div className="mt-5 flex flex-wrap justify-center gap-2 sm:justify-start">
                                {isOwnProfile ? (
                                    <>
                                        <button type="button" className="social-primary rounded-xl px-5 py-2.5 text-sm font-semibold text-white" onClick={() => navigate('/editprofile')}>
                                            Edit profile
                                        </button>
                                        <button type="button" className="brand-control rounded-xl border border-blue-700 bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-600" onClick={() => navigate('/upload')}>
                                            Create post
                                        </button>
                                        <button type="button" className="brand-control rounded-xl border border-violet-800 bg-violet-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-violet-700" onClick={() => navigate('/account/safety')}>
                                            <span className="inline-flex items-center gap-2"><FiSettings aria-hidden="true" /> Settings</span>
                                        </button>
                                        <button type="button" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50" onClick={() => navigate('/account/safety')}>
                                            <span className="inline-flex items-center gap-2"><FiYoutube aria-hidden="true" /> YouTube</span>
                                        </button>
                                    </>
                                ) : userData ? (
                                    <>
                                        <FollowButton
                                            targetUserId={profileData._id}
                                            isPrivate={profileData.isPrivate}
                                            isRequested={profileData.relationship?.requested}
                                            tailwind="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-950"
                                            onFollowChange={handleProfile}
                                        />
                                        <button
                                            type="button"
                                            className="rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
                                            onClick={() => {
                                                dispatch(setSelectedUser(profileData))
                                                navigate('/messageArea')
                                            }}
                                        >
                                            Message
                                        </button>
                                    </>
                                ) : (
                                    <button
                                        type="button"
                                        className="social-primary rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
                                        onClick={() => navigate(`/signin?returnTo=/${encodeURIComponent(profileData.userName)}`)}
                                    >
                                        Sign in to follow
                                    </button>
                                )}
                                <button
                                    type="button"
                                    aria-label="Share profile"
                                    className="grid h-10 w-10 place-items-center rounded-xl border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
                                    onClick={shareProfile}
                                >
                                    <FiShare2 aria-hidden="true" />
                                </button>
                                {!isOwnProfile && (
                                    <button
                                        type="button"
                                        aria-label="View YouTube tab"
                                        className="grid h-10 w-10 place-items-center rounded-xl border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
                                        onClick={() => updateYouTubeTab('videos')}
                                    >
                                        <FiLink aria-hidden="true" />
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                    {notice && <p className="mt-4 text-sm text-violet-200" role="status">{notice}</p>}
                </section>

                <section className="mt-6 overflow-hidden rounded-3xl border border-white/10 bg-(--q-sheet) text-(--q-text)">
                    {isPrivatePreview ? (
                        <div className="px-6 py-16 text-center sm:py-20">
                            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-slate-200 bg-white text-slate-500">
                                <FiBookmark aria-hidden="true" className="h-6 w-6" />
                            </div>
                            <h2 className="mt-5 text-lg font-bold">This account is private</h2>
                            <p className="mt-2 text-sm text-slate-500">Follow this account to see their posts and loops.</p>
                        </div>
                    ) : (
                        <>
                            <div className="flex overflow-x-auto border-b border-slate-200 px-2 sm:justify-center sm:px-4" role="tablist" aria-label="Profile content">
                                {contentTabs.map(({ id, label, Icon }) => (
                                    <button
                                        key={id}
                                        type="button"
                                        role="tab"
                                        id={`profile-tab-${id}`}
                                        aria-controls={`profile-panel-${id}`}
                                        aria-selected={activeTab === id}
                                        className={`flex shrink-0 items-center gap-2 border-b-2 px-4 py-4 text-sm font-semibold transition ${
                                            activeTab === id
                                                ? 'border-violet-600 text-violet-700'
                                                : 'border-transparent text-slate-500 hover:text-slate-900'
                                        }`}
                                        onClick={() => setActiveTab(id)}
                                    >
                                        {React.createElement(Icon, { 'aria-hidden': true })}
                                        {label}
                                    </button>
                                ))}
                            </div>

                            <section role="tabpanel" id="profile-panel-posts" aria-labelledby="profile-tab-posts" hidden={activeTab !== 'posts'} className="p-3 sm:p-6">
                                {posts.length ? (
                                    <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
                                        {posts.map((post, index) => (
                                            <button
                                                key={post._id || `${profileData.userName}-post-${index}`}
                                                type="button"
                                                className="group relative aspect-square overflow-hidden rounded-lg bg-slate-200 focus-visible:outline-violet-600"
                                                aria-label={`Open post${post.caption ? `: ${post.caption.slice(0, 60)}` : ''}`}
                                                onClick={() => setSelectedContent({ type: 'post', item: post })}
                                            >
                                                {post.mediaType === 'video'
                                                    ? <video src={post.media} muted playsInline preload="metadata" className="h-full w-full object-cover" aria-label={post.mediaItems?.[0]?.altText || post.caption || 'Video post'} />
                                                    : <img src={post.media} alt={post.mediaItems?.[0]?.altText || post.altText || post.caption || 'Profile post'} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />}
                                                <span className="absolute inset-0 grid place-items-center bg-black/0 text-white opacity-0 transition group-hover:bg-black/35 group-hover:opacity-100">
                                                    {post.mediaType === 'video' && <FiPlay aria-hidden="true" className="h-7 w-7" />}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                ) : <p className="rounded-2xl bg-(--q-card) p-10 text-center text-sm text-slate-500">No posts yet.</p>}
                            </section>

                            <section role="tabpanel" id="profile-panel-loops" aria-labelledby="profile-tab-loops" hidden={activeTab !== 'loops'} className="p-3 sm:p-6">
                                {loops.length ? (
                                    <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
                                        {loops.map((loop, index) => (
                                            <button
                                                key={loop._id || `${profileData.userName}-loop-${index}`}
                                                type="button"
                                                aria-label={`Play loop${loop.caption ? `: ${loop.caption.slice(0, 60)}` : ''}`}
                                                className="group relative aspect-square overflow-hidden rounded-lg bg-slate-900"
                                                onClick={() => setSelectedContent({ type: 'loop', item: loop })}
                                            >
                                                <video src={loop.media} poster={loop.thumbnails?.[0] || loop.thumbnail} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                                                <span className="absolute inset-0 grid place-items-center bg-black/20 text-white transition group-hover:bg-black/45">
                                                    <FiPlay aria-hidden="true" className="h-7 w-7" />
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                ) : <p className="rounded-2xl bg-(--q-card) p-10 text-center text-sm text-slate-500">No loops yet.</p>}
                            </section>

                            {isOwnProfile && (
                                <section role="tabpanel" id="profile-panel-saved" aria-labelledby="profile-tab-saved" hidden={activeTab !== 'saved'} className="p-3 sm:p-6">
                                    {savedPosts.length ? (
                                        <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
                                            {savedPosts.map((post) => (
                                                <button
                                                    key={post._id}
                                                    type="button"
                                                    aria-label={`Open saved post${post.caption ? `: ${post.caption.slice(0, 60)}` : ''}`}
                                                    className="group relative aspect-square overflow-hidden rounded-lg bg-slate-200"
                                                    onClick={() => setSelectedContent({ type: 'post', item: post })}
                                                >
                                                    {post.mediaType === 'video'
                                                        ? <video src={post.media} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                                                        : <img src={post.media} alt={post.mediaItems?.[0]?.altText || post.caption || 'Saved post'} loading="lazy" className="h-full w-full object-cover" />}
                                                    <span className="absolute inset-0 grid place-items-center bg-black/0 text-white opacity-0 transition group-hover:bg-black/35 group-hover:opacity-100">
                                                        <FiBookmark aria-hidden="true" className="h-6 w-6" />
                                                    </span>
                                                </button>
                                            ))}
                                        </div>
                                    ) : <p className="rounded-2xl bg-(--q-card) p-10 text-center text-sm text-slate-500">Posts you save will appear here.</p>}
                                </section>
                            )}

                            <section role="tabpanel" id="profile-panel-youtube" aria-labelledby="profile-tab-youtube" hidden={activeTab !== 'youtube'} className="p-4 sm:p-6">
                                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-600">YouTube channel</p>
                                        <h2 className="mt-1 text-xl font-bold">{channelTitle || 'Videos & Shorts'}</h2>
                                    </div>
                                    <div className="flex gap-2" role="group" aria-label="YouTube video type">
                                        {['videos', 'shorts'].map((tab) => (
                                            <button
                                                key={tab}
                                                type="button"
                                                aria-pressed={youtubeTab === tab}
                                                className={`rounded-full px-4 py-2 text-sm font-semibold ${
                                                    youtubeTab === tab ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'
                                                }`}
                                                onClick={() => setYoutubeTab(tab)}
                                            >
                                                {tab === 'shorts' ? 'Shorts' : 'Videos'}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {isOwnProfile && (
                                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-(--q-card) p-4 ring-1 ring-slate-200">
                                        <div>
                                            <p className="font-semibold">{youtubeStatus?.connected ? 'Your channel is connected' : 'Show your YouTube channel'}</p>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {youtubeStatus?.connected
                                                    ? `${youtubeStatus.importedCount || 0} public videos imported`
                                                    : 'Connect your own channel and choose public videos to display.'}
                                            </p>
                                        </div>
                                        <button type="button" className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white" onClick={() => navigate('/account/safety')}>
                                            {youtubeStatus?.connected ? 'Manage channel' : 'Connect YouTube'}
                                        </button>
                                    </div>
                                )}

                                {youtubeLoading ? (
                                    <p className="rounded-2xl bg-(--q-card) p-6 text-sm text-(--q-muted)" role="status">Loading channel videos…</p>
                                ) : youtubeError ? (
                                    <p className="rounded-2xl bg-rose-50 p-5 text-sm text-rose-700" role="alert">{youtubeError}</p>
                                ) : visibleVideos.length ? (
                                    <div className="grid gap-5 md:grid-cols-2">
                                        {visibleVideos.map((video) => (
                                            <article key={video.videoId} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
                                                <iframe
                                                    className="aspect-video w-full"
                                                    src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.videoId)}`}
                                                    title={video.title}
                                                    loading="lazy"
                                                    referrerPolicy="strict-origin-when-cross-origin"
                                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                                    allowFullScreen
                                                />
                                                <div className="p-4">
                                                    <h3 className="font-semibold">{video.title}</h3>
                                                    <a
                                                        className="mt-2 inline-flex text-sm font-semibold text-violet-700 underline"
                                                        href={`https://www.youtube.com/watch?v=${encodeURIComponent(video.videoId)}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                    >
                                                        Watch on YouTube
                                                    </a>
                                                </div>
                                            </article>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="rounded-2xl bg-(--q-card) p-8 text-center text-sm text-slate-500">
                                        {youtubeTab === 'shorts' ? 'No imported Shorts are available.' : 'No imported public videos are available.'}
                                    </p>
                                )}
                                {!isOwnProfile && (
                                    <p className="mt-4 text-xs text-slate-500">Playback is provided by YouTube. QalbConverfy does not download or re-upload these videos.</p>
                                )}
                            </section>
                        </>
                    )}
                </section>
            </div>

            {selectedContent && !userData && (
                <div
                    className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-sm"
                    role="dialog"
                    aria-modal="true"
                    aria-label={selectedContent.type === 'post' ? 'Public post preview' : 'Public loop preview'}
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) setSelectedContent(null)
                    }}
                >
                    <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-slate-900">
                        <button type="button" aria-label="Close media" className="absolute right-4 top-4 rounded-2xl border border-white/20 bg-black/70 px-4 py-2 text-sm font-semibold text-white" onClick={() => setSelectedContent(null)}>Close</button>
                        {selectedContent.type === 'post' && selectedContent.item.mediaType === 'video'
                            ? <video src={selectedContent.item.media} controls playsInline className="max-h-[70vh] w-full object-contain" />
                            : selectedContent.type === 'post'
                                ? <img src={selectedContent.item.media} alt={selectedContent.item.altText || selectedContent.item.caption || 'Public post'} className="max-h-[70vh] w-full object-contain" />
                                : <video src={selectedContent.item.media} poster={selectedContent.item.thumbnail} controls playsInline className="max-h-[70vh] w-full object-contain" />}
                        {selectedContent.item.caption && <p className="p-4 text-sm text-slate-200">{selectedContent.item.caption}</p>}
                        <div className="border-t border-white/10 p-4">
                            <button type="button" className="social-primary w-full rounded-xl px-4 py-3 font-semibold text-white" onClick={() => navigate(`/signin?returnTo=/${encodeURIComponent(profileData.userName)}`)}>
                                Sign in to like, comment, or follow
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {selectedContent && userData && (
                <div
                    className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-sm sm:p-6"
                    role="dialog"
                    aria-modal="true"
                    aria-label={selectedContent.type === 'post' ? 'Post details' : 'Loop player'}
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) setSelectedContent(null)
                    }}
                >
                    <button
                        type="button"
                        aria-label="Close media"
                        className="absolute right-4 top-4 z-[210] rounded-full border border-white/20 bg-black/70 px-4 py-2 text-sm font-semibold text-white hover:bg-black"
                        onClick={() => setSelectedContent(null)}
                    >
                        Close
                    </button>
                    {selectedContent.type === 'post' ? (
                        <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl">
                            <Post post={selectedContent.item} onPostUpdate={updateProfilePost} onPostDelete={removeProfilePost} />
                        </div>
                    ) : (
                        <div className="h-[85vh] w-full max-w-[480px] overflow-hidden rounded-2xl">
                            <LoopCard loop={selectedContent.item} onLoopUpdate={updateProfileLoop} />
                        </div>
                    )}
                </div>
            )}
        </main>
    )
}

export default Profile
