import React, { useEffect, useRef, useState } from 'react'
import { FiArrowUp, FiImage, FiPlus, FiUploadCloud, FiVideo, FiX } from 'react-icons/fi'
import { MdOutlineKeyboardBackspace } from 'react-icons/md'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { serverUrl } from '../config'
import { setPostData } from '../redux/postSlice'
import { setCurrentUserStory } from '../redux/storySlice'
import { setLoopData } from '../redux/loopSlice'

const MAX_FILE_SIZE = 25 * 1024 * 1024
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']

const readableUploadError = (error) => {
    if (error.response?.status === 413) {
        const serverMessage = error.response.data?.message
        if (serverMessage && serverMessage !== 'Uploaded file is too large') return serverMessage
        return 'This file is larger than the 25 MB upload limit.'
    }
    if (error.response?.status === 415) return 'This file format is not supported. Choose JPG, PNG, WebP, GIF, MP4, WebM, or MOV.'
    if (error.response?.status === 500) {
        return error.response.data?.message && error.response.data.message !== 'An unexpected error occurred'
            ? error.response.data.message
            : 'The server could not finish this upload. Refresh your profile to check whether it was saved before retrying.'
    }
    if (error.response?.status === 502 || error.response?.status === 503) {
        return error.response.data?.message || 'Media storage is temporarily unavailable. Please try again later.'
    }
    return error.response?.data?.message || 'Upload failed. Check your connection and try again.'
}

function Upload() {
    const navigate = useNavigate()
    const dispatch = useDispatch()
    const mediaInput = useRef(null)
    const { postData = [] } = useSelector((state) => state.post)
    const { loopData = [] } = useSelector((state) => state.loop)

    const [uploadType, setUploadType] = useState('post')
    const [frontendMedia, setFrontendMedia] = useState(null)
    const [backendMedia, setBackendMedia] = useState(null)
    const [mediaType, setMediaType] = useState('')
    const [caption, setCaption] = useState('')
    const [altText, setAltText] = useState('')
    const [location, setLocation] = useState('')
    const [hashtags, setHashtags] = useState('')
    const [pollQuestion, setPollQuestion] = useState('')
    const [pollOptions, setPollOptions] = useState(['', ''])
    const [loading, setLoading] = useState(false)
    const [progress, setProgress] = useState(0)
    const [errorMessage, setErrorMessage] = useState('')
    const [dragActive, setDragActive] = useState(false)

    useEffect(() => {
        return () => {
            if (frontendMedia) URL.revokeObjectURL(frontendMedia)
        }
    }, [frontendMedia])

    const clearMedia = () => {
        setFrontendMedia(null)
        setBackendMedia(null)
        setMediaType('')
        setProgress(0)
        if (mediaInput.current) mediaInput.current.value = ''
    }

    const chooseUploadType = (nextType) => {
        setUploadType(nextType)
        setErrorMessage('')
        if (nextType === 'loop' && mediaType !== 'video') clearMedia()
    }

    const handleMedia = (file) => {
        setErrorMessage('')
        if (!file) return

        const isImage = IMAGE_TYPES.includes(file.type)
        const isVideo = VIDEO_TYPES.includes(file.type)
        if (!isImage && !isVideo) {
            setErrorMessage('Choose JPG, PNG, WebP, GIF, MP4, WebM, or MOV.')
            return
        }
        if (uploadType === 'loop' && !isVideo) {
            setErrorMessage('Loops need a video file.')
            return
        }
        if (file.size > MAX_FILE_SIZE) {
            setErrorMessage('This file is larger than the 25 MB upload limit.')
            return
        }

        setBackendMedia(file)
        setMediaType(isImage ? 'image' : 'video')
        setFrontendMedia(URL.createObjectURL(file))
        setProgress(0)
    }

    const uploadMedia = async () => {
        if (!backendMedia || loading) return
        const pollChoices = pollOptions.map((option) => option.trim()).filter(Boolean)
        if (uploadType === 'post' && pollQuestion.trim() && pollChoices.length < 2) {
            setErrorMessage('Add at least two poll options or clear the poll question.')
            return
        }

        setLoading(true)
        setProgress(0)
        setErrorMessage('')
        const formData = new FormData()
        formData.append('media', backendMedia)

        let endpoint
        if (uploadType === 'post') {
            endpoint = '/api/post/upload'
            formData.append('mediaType', mediaType)
            formData.append('caption', caption.trim())
            formData.append('altText', altText.trim())
            formData.append('location', location.trim())
            formData.append('hashtags', hashtags.trim())
            if (pollQuestion.trim()) {
                formData.append('pollQuestion', pollQuestion.trim())
                formData.append('pollOptions', pollChoices.join('|'))
            }
        } else if (uploadType === 'story') {
            endpoint = '/api/story/upload'
            formData.append('mediaType', mediaType)
        } else {
            endpoint = '/api/loop/upload'
            formData.append('caption', caption.trim())
        }

        try {
            const result = await axios.post(`${serverUrl}${endpoint}`, formData, {
                withCredentials: true,
                onUploadProgress: (event) => {
                    if (event.total) setProgress(Math.round((event.loaded / event.total) * 100))
                }
            })

            if (uploadType === 'post') {
                dispatch(setPostData([...postData, result.data]))
            } else if (uploadType === 'story') {
                dispatch(setCurrentUserStory(result.data))
            } else {
                dispatch(setLoopData([...loopData, result.data]))
            }
            navigate('/')
        } catch (requestError) {
            setErrorMessage(readableUploadError(requestError))
        } finally {
            setLoading(false)
        }
    }

    const accept = uploadType === 'loop'
        ? VIDEO_TYPES.join(',')
        : [...IMAGE_TYPES, ...VIDEO_TYPES].join(',')
    const typeLabel = uploadType === 'post' ? 'Post' : uploadType === 'story' ? 'Story' : 'Loop'

    return (
        <main className="social-page px-4 pb-10 pt-5 sm:px-8 sm:pt-8">
            <div className="mx-auto w-full max-w-6xl">
                <header className="mb-7 flex items-center gap-4">
                    <button
                        type="button"
                        aria-label="Go back"
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
                        onClick={() => navigate('/')}
                    >
                        <MdOutlineKeyboardBackspace className="h-5 w-5" />
                    </button>
                    <div className="flex-1">
                        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-violet-300">Create</p>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">Share a moment</h1>
                    </div>
                </header>

                <div className="mb-6 grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-slate-900/70 p-2 sm:mb-8 sm:max-w-xl">
                    {[
                        { id: 'post', label: 'Post', Icon: FiImage },
                        { id: 'story', label: 'Story', Icon: FiArrowUp },
                        { id: 'loop', label: 'Loop', Icon: FiVideo }
                    ].map(({ id, label, Icon }) => (
                        <button
                            key={id}
                            type="button"
                            aria-pressed={uploadType === id}
                            className={`flex items-center justify-center gap-2 rounded-xl px-2 py-3 text-sm font-semibold transition sm:px-4 ${
                                uploadType === id
                                    ? 'social-primary text-white'
                                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                            }`}
                            onClick={() => chooseUploadType(id)}
                        >
                            {React.createElement(Icon, { 'aria-hidden': true, className: 'h-4 w-4' })}
                            {label}
                        </button>
                    ))}
                </div>

                <div className="grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(340px,0.95fr)]">
                    <section className="social-card rounded-3xl p-4 sm:p-6" aria-label={`${typeLabel} media`}>
                        <input
                            ref={mediaInput}
                            className="sr-only"
                            type="file"
                            accept={accept}
                            aria-label={`Choose media for ${typeLabel.toLowerCase()}`}
                            onChange={(event) => handleMedia(event.target.files?.[0])}
                        />

                        {!frontendMedia ? (
                            <button
                                type="button"
                                className={`flex min-h-[340px] w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 text-center transition sm:min-h-[480px] ${
                                    dragActive
                                        ? 'border-violet-300 bg-violet-500/10'
                                        : 'border-slate-600/70 bg-slate-950/30 hover:border-violet-400/70 hover:bg-violet-500/5'
                                }`}
                                onClick={() => mediaInput.current?.click()}
                                onDragEnter={(event) => { event.preventDefault(); setDragActive(true) }}
                                onDragOver={(event) => event.preventDefault()}
                                onDragLeave={(event) => {
                                    if (!event.currentTarget.contains(event.relatedTarget)) setDragActive(false)
                                }}
                                onDrop={(event) => {
                                    event.preventDefault()
                                    setDragActive(false)
                                    handleMedia(event.dataTransfer.files?.[0])
                                }}
                            >
                                <span className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-blue-500/20 via-violet-500/20 to-fuchsia-500/20 text-violet-200">
                                    <FiUploadCloud aria-hidden="true" className="h-8 w-8" />
                                </span>
                                <span className="mt-5 text-lg font-semibold text-white">Drag your media here</span>
                                <span className="mt-2 text-sm text-slate-400">or browse files from your device</span>
                                <span className="mt-5 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-slate-300">
                                    {uploadType === 'loop' ? 'Video only' : 'Image or video'} · Up to 25 MB
                                </span>
                            </button>
                        ) : (
                            <div>
                                <div className="relative flex min-h-[340px] items-center justify-center overflow-hidden rounded-2xl bg-black sm:min-h-[480px]">
                                    {mediaType === 'image' ? (
                                        <img src={frontendMedia} alt={altText || 'Selected upload preview'} className="max-h-[70vh] w-full object-contain" />
                                    ) : (
                                        <video src={frontendMedia} controls playsInline className="max-h-[70vh] w-full object-contain" />
                                    )}
                                    <button
                                        type="button"
                                        aria-label="Remove selected media"
                                        className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-black/70 text-white hover:bg-black"
                                        onClick={clearMedia}
                                    >
                                        <FiX aria-hidden="true" />
                                    </button>
                                </div>
                                <div className="mt-4 flex min-w-0 items-center gap-3 text-sm text-slate-300">
                                    {mediaType === 'image' ? <FiImage aria-hidden="true" /> : <FiVideo aria-hidden="true" />}
                                    <span className="truncate">{backendMedia?.name}</span>
                                    <span className="ml-auto shrink-0 text-xs text-slate-500">
                                        {((backendMedia?.size || 0) / (1024 * 1024)).toFixed(1)} MB
                                    </span>
                                </div>
                            </div>
                        )}
                    </section>

                    <section className="social-card rounded-3xl p-5 sm:p-7" aria-labelledby="share-details-heading">
                        <div className="mb-6">
                            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-fuchsia-300">{typeLabel} details</p>
                            <h2 id="share-details-heading" className="mt-2 text-xl font-bold text-white">Make it yours</h2>
                            <p className="mt-1 text-sm text-slate-400">
                                {uploadType === 'story' ? 'Stories are shared with your followers.' : 'Add context before sharing with your community.'}
                            </p>
                        </div>

                        {uploadType !== 'story' && (
                            <>
                                <label className="mb-5 block text-sm font-medium text-slate-200" htmlFor="upload-caption">
                                    Caption
                                    <textarea
                                        id="upload-caption"
                                        value={caption}
                                        maxLength={2200}
                                        rows={5}
                                        placeholder="Write something from the heart..."
                                        className="social-input mt-2 w-full resize-y rounded-xl px-4 py-3 text-sm"
                                        onChange={(event) => setCaption(event.target.value)}
                                    />
                                    <span className="mt-1 block text-right text-xs text-slate-500">{caption.length}/2200</span>
                                </label>
                            </>
                        )}

                        {uploadType === 'post' && (
                            <div className="space-y-4">
                                <label className="block text-sm font-medium text-slate-200" htmlFor="upload-alt-text">
                                    Alt text <span className="font-normal text-slate-500">· Accessibility</span>
                                    <input
                                        id="upload-alt-text"
                                        type="text"
                                        value={altText}
                                        maxLength={1000}
                                        placeholder="Describe the image for someone using a screen reader"
                                        className="social-input mt-2 h-11 w-full rounded-xl px-4 text-sm"
                                        onChange={(event) => setAltText(event.target.value)}
                                    />
                                </label>
                                <label className="block text-sm font-medium text-slate-200" htmlFor="upload-location">
                                    Location
                                    <input
                                        id="upload-location"
                                        type="text"
                                        value={location}
                                        maxLength={200}
                                        placeholder="Add a place"
                                        className="social-input mt-2 h-11 w-full rounded-xl px-4 text-sm"
                                        onChange={(event) => setLocation(event.target.value)}
                                    />
                                </label>
                                <label className="block text-sm font-medium text-slate-200" htmlFor="upload-hashtags">
                                    Hashtags
                                    <input
                                        id="upload-hashtags"
                                        type="text"
                                        value={hashtags}
                                        maxLength={500}
                                        placeholder="#DilSeJudo #QalbConverfy"
                                        className="social-input mt-2 h-11 w-full rounded-xl px-4 text-sm"
                                        onChange={(event) => setHashtags(event.target.value)}
                                    />
                                </label>
                                <fieldset className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                                    <legend className="px-2 text-sm font-semibold text-slate-200">Optional poll</legend>
                                    <label className="block text-sm font-medium text-slate-200" htmlFor="poll-question">
                                        Question
                                        <input
                                            id="poll-question"
                                            type="text"
                                            value={pollQuestion}
                                            maxLength={500}
                                            placeholder="Ask your community..."
                                            className="social-input mt-2 h-11 w-full rounded-xl px-4 text-sm"
                                            onChange={(event) => setPollQuestion(event.target.value)}
                                        />
                                    </label>
                                    {pollQuestion.trim() && (
                                        <div className="mt-3 space-y-2">
                                            {pollOptions.map((option, index) => (
                                                <div key={index} className="flex items-center gap-2">
                                                    <label htmlFor={`poll-option-${index}`} className="sr-only">Poll option {index + 1}</label>
                                                    <input
                                                        id={`poll-option-${index}`}
                                                        type="text"
                                                        value={option}
                                                        maxLength={140}
                                                        placeholder={`Option ${index + 1}`}
                                                        className="social-input h-11 min-w-0 flex-1 rounded-xl px-4 text-sm"
                                                        onChange={(event) => setPollOptions((current) => current.map((item, itemIndex) => itemIndex === index ? event.target.value : item))}
                                                    />
                                                    {pollOptions.length > 2 && (
                                                        <button
                                                            type="button"
                                                            aria-label={`Remove option ${index + 1}`}
                                                            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-white"
                                                            onClick={() => setPollOptions((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                                                        >
                                                            <FiX aria-hidden="true" />
                                                        </button>
                                                    )}
                                                </div>
                                            ))}
                                            {pollOptions.length < 10 && (
                                                <button
                                                    type="button"
                                                    className="inline-flex items-center gap-2 py-2 text-sm font-semibold text-violet-200 hover:text-white"
                                                    onClick={() => setPollOptions((current) => [...current, ''])}
                                                >
                                                    <FiPlus aria-hidden="true" className="h-4 w-4" />
                                                    Add option
                                                </button>
                                            )}
                                            <p className="text-xs text-slate-500">Choose between 2 and 10 options. You can change your vote later.</p>
                                        </div>
                                    )}
                                </fieldset>
                            </div>
                        )}

                        {errorMessage && (
                            <p className="mt-5 rounded-xl border border-rose-400/20 bg-rose-500/10 p-3 text-sm text-rose-200" role="alert">
                                {errorMessage}
                            </p>
                        )}

                        {loading && (
                            <div className="mt-5" role="status" aria-live="polite">
                                <div className="mb-2 flex justify-between text-xs text-slate-300">
                                    <span>Uploading…</span><span>{progress}%</span>
                                </div>
                                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                                    <div className="h-full rounded-full bg-gradient-to-r from-blue-500 via-violet-500 to-fuchsia-500 transition-[width]" style={{ width: `${progress}%` }} />
                                </div>
                            </div>
                        )}

                        <div className="mt-7 border-t border-white/10 pt-5">
                            <p className="mb-4 text-xs leading-relaxed text-slate-500">
                                Supported formats: JPG, PNG, WebP, GIF, MP4, WebM, MOV. Maximum file size: 25 MB.
                            </p>
                            <button
                                type="button"
                                disabled={!backendMedia || loading}
                                className="social-primary w-full rounded-xl px-5 py-3.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
                                onClick={uploadMedia}
                            >
                                {loading ? `Uploading ${progress}%` : `Share ${typeLabel}`}
                            </button>
                            {!backendMedia && <p className="mt-3 text-center text-xs text-slate-500">Choose media to enable sharing.</p>}
                        </div>
                    </section>
                </div>
            </div>
        </main>
    )
}

export default Upload
