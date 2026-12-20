import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { MdOutlineKeyboardBackspace } from 'react-icons/md'
import { FiCheckCircle, FiMail, FiUser } from 'react-icons/fi'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import dp from '../assets/dp.webp'
import { serverUrl } from '../config'
import { setProfileData, setUserData } from '../redux/userSlice'
import { ClipLoader } from '../components/QalbLoader'

const fieldClass = 'h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-100'

function EditProfile() {
  const { userData } = useSelector((state) => state.user)
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const imageInput = useRef(null)
  const defaultDp = typeof dp === 'string' ? dp : dp?.src || '/favicon.png'
  const [frontendImage, setFrontendImage] = useState(userData?.profileImage || defaultDp)
  const [backendImage, setBackendImage] = useState(null)
  const [name, setName] = useState(userData?.name || '')
  const [userName, setUserName] = useState(userData?.userName || '')
  const [bio, setBio] = useState(userData?.bio || '')
  const [profession, setProfession] = useState(userData?.profession || '')
  const [gender, setGender] = useState(userData?.gender || '')
  const [loading, setLoading] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [profileNotice, setProfileNotice] = useState('')
  const [email, setEmail] = useState('')
  const [pendingEmail, setPendingEmail] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [emailLoading, setEmailLoading] = useState(false)
  const [emailError, setEmailError] = useState('')
  const [emailNotice, setEmailNotice] = useState('')
  const [verificationSent, setVerificationSent] = useState(false)

  useEffect(() => {
    let active = true
    axios.get(`${serverUrl}/api/user/email`, { withCredentials: true })
      .then(({ data }) => {
        if (!active) return
        setEmail(data.email || '')
        setPendingEmail(data.pendingEmail || '')
        setNewEmail(data.pendingEmail || '')
      })
      .catch((error) => {
        if (active) setEmailError(error.response?.data?.message || 'Could not load your account email.')
      })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (typeof frontendImage !== 'string' || !frontendImage.startsWith('blob:')) return undefined
    return () => URL.revokeObjectURL(frontendImage)
  }, [frontendImage])


  const handleImage = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setProfileError('Choose an image file for your profile photo.')
      return
    }
    setBackendImage(file)
    setFrontendImage(URL.createObjectURL(file))
    setProfileError('')
  }

  const handleEditProfile = async (event) => {
    event.preventDefault()
    setLoading(true)
    setProfileError('')
    setProfileNotice('')
    try {
      const formData = new FormData()
      formData.append('name', name)
      formData.append('userName', userName)
      formData.append('bio', bio)
      formData.append('profession', profession)
      formData.append('gender', gender)
      if (backendImage) formData.append('profileImage', backendImage)
      const result = await axios.post(`${serverUrl}/api/user/editProfile`, formData, { withCredentials: true })
      dispatch(setProfileData(result.data))
      dispatch(setUserData(result.data))
      navigate(`/profile/${encodeURIComponent(result.data.userName)}`)
    } catch (error) {
      setProfileError(error.response?.data?.message || 'Could not save your profile. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const requestEmailOtp = async (event) => {
    event.preventDefault()
    setEmailLoading(true)
    setEmailError('')
    setEmailNotice('')
    try {
      const { data } = await axios.post(`${serverUrl}/api/user/email/change`, { email: newEmail }, { withCredentials: true })
      setPendingEmail(newEmail.trim().toLowerCase())
      setVerificationSent(true)
      setEmailNotice(data.message || 'Check the new email address for a verification code.')
    } catch (error) {
      setEmailError(error.response?.data?.message || 'Could not send a verification code.')
    } finally {
      setEmailLoading(false)
    }
  }

  const verifyEmailOtp = async (event) => {
    event.preventDefault()
    setEmailLoading(true)
    setEmailError('')
    setEmailNotice('')
    try {
      const { data } = await axios.post(`${serverUrl}/api/user/email/verify-change`, { otp }, { withCredentials: true })
      setEmail(data.email)
      setPendingEmail('')
      setNewEmail(data.email)
      setOtp('')
      setVerificationSent(false)
      setEmailNotice(data.message)
      dispatch(setUserData({ ...userData, emailVerified: true }))
    } catch (error) {
      setEmailError(error.response?.data?.message || 'The verification code was not accepted.')
    } finally {
      setEmailLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 pb-32 pt-5 sm:px-6 sm:py-10 lg:pl-20">
      <div className="mx-auto max-w-3xl">
        <header className="mb-6 flex items-center gap-3">
          <button type="button" aria-label="Back to profile" className="grid h-11 w-11 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-50" onClick={() => navigate(`/profile/${encodeURIComponent(userData?.userName || '')}`)}>
            <MdOutlineKeyboardBackspace className="h-5 w-5" aria-hidden="true" />
          </button>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-600">Your account</p>
            <h1 className="text-2xl font-bold text-slate-900">Edit profile</h1>
          </div>
        </header>

        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-gradient-to-r from-blue-50 via-violet-50 to-fuchsia-50 p-5 sm:p-7">
            <div className="flex flex-col items-center gap-4 sm:flex-row">
              <button type="button" className="group relative h-24 w-24 shrink-0 overflow-hidden rounded-full bg-white ring-4 ring-white shadow-md" onClick={() => imageInput.current?.click()} aria-label="Change profile photo">
                <img src={frontendImage} alt="Profile preview" className="h-full w-full object-cover" />
                <span className="absolute inset-x-0 bottom-0 bg-slate-950/65 py-1 text-[10px] font-semibold text-white">EDIT</span>
              </button>
              <div className="text-center sm:text-left">
                <h2 className="text-lg font-bold text-slate-900">{userName ? `@${userName}` : 'Your profile photo'}</h2>
                <p className="mt-1 text-sm text-slate-600">Use a clear image so people recognize you.</p>
                <button type="button" className="mt-2 text-sm font-semibold text-violet-700 hover:text-fuchsia-700" onClick={() => imageInput.current?.click()}>Change photo</button>
                <input ref={imageInput} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={handleImage} />
              </div>
            </div>
          </div>

          <form className="space-y-5 p-5 sm:p-7" onSubmit={handleEditProfile}>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="space-y-2 text-sm font-semibold text-slate-700">
                Name
                <input className={fieldClass} value={name} onChange={(event) => setName(event.target.value)} maxLength={80} required autoComplete="name" />
              </label>
              <label className="space-y-2 text-sm font-semibold text-slate-700">
                Username
                <div className="relative">
                  <FiUser aria-hidden="true" className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input className={`${fieldClass} pl-10`} value={userName} onChange={(event) => setUserName(event.target.value)} maxLength={30} required autoComplete="username" />
                </div>
              </label>
            </div>
            <label className="block space-y-2 text-sm font-semibold text-slate-700">
              Bio
              <textarea className={`${fieldClass} min-h-28 resize-y py-3`} value={bio} onChange={(event) => setBio(event.target.value)} maxLength={500} placeholder="A little about you" />
              <span className="block text-right text-xs font-normal text-slate-400">{bio.length}/500</span>
            </label>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="space-y-2 text-sm font-semibold text-slate-700">
                Profession
                <input className={fieldClass} value={profession} onChange={(event) => setProfession(event.target.value)} maxLength={100} placeholder="What do you do?" />
              </label>
              <label className="space-y-2 text-sm font-semibold text-slate-700">
                Gender
                <input className={fieldClass} value={gender} onChange={(event) => setGender(event.target.value)} maxLength={40} autoComplete="sex" />
              </label>
            </div>
            {profileError && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">{profileError}</p>}
            {profileNotice && <p className="text-sm text-emerald-700" role="status">{profileNotice}</p>}
            <div className="flex justify-end border-t border-slate-100 pt-5">
              <button type="submit" className="brand-button inline-flex min-h-12 min-w-40 items-center justify-center rounded-xl px-5 font-semibold text-white disabled:opacity-60" disabled={loading}>
                {loading ? <ClipLoader size={20} color="white" /> : 'Save changes'}
              </button>
            </div>
          </form>
        </section>

        <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700"><FiMail aria-hidden="true" /></span>
            <div>
              <h2 className="font-bold text-slate-900">Email address</h2>
              <p className="mt-1 text-sm text-slate-500">Your email is private. A change takes effect only after you verify the new address.</p>
            </div>
          </div>
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-4 py-3">
            <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800">{email || 'Loading account email…'}</span>
            {userData?.emailVerified !== false && email && <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"><FiCheckCircle aria-hidden="true" /> Verified</span>}
          </div>
          <form className="space-y-3" onSubmit={verificationSent ? verifyEmailOtp : requestEmailOtp}>
            <label className="block space-y-2 text-sm font-semibold text-slate-700">
              {verificationSent ? `Verification code sent to ${pendingEmail}` : 'New email address'}
              <input
                className={fieldClass}
                type={verificationSent ? 'text' : 'email'}
                inputMode={verificationSent ? 'numeric' : undefined}
                autoComplete={verificationSent ? 'one-time-code' : 'email'}
                maxLength={verificationSent ? 6 : 254}
                value={verificationSent ? otp : newEmail}
                onChange={(event) => verificationSent ? setOtp(event.target.value.replace(/\D/g, '')) : setNewEmail(event.target.value)}
                required
                aria-label={verificationSent ? 'Email verification code' : 'New email address'}
              />
            </label>
            {emailError && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">{emailError}</p>}
            {emailNotice && <p className="text-sm text-emerald-700" role="status">{emailNotice}</p>}
            <div className="flex flex-wrap gap-3 pt-1">
              <button type="submit" className="brand-button inline-flex min-h-11 items-center justify-center rounded-xl px-5 font-semibold text-white disabled:opacity-60" disabled={emailLoading || (!verificationSent && !newEmail) || (verificationSent && otp.length !== 6)}>
                {emailLoading ? <ClipLoader size={18} color="white" /> : verificationSent ? 'Verify email' : 'Send verification code'}
              </button>
              {verificationSent && <button type="button" className="min-h-11 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50" onClick={() => { setVerificationSent(false); setOtp(''); setEmailError(''); setEmailNotice('') }}>Change address</button>}
            </div>
          </form>
        </section>
      </div>
    </main>
  )
}

export default EditProfile
