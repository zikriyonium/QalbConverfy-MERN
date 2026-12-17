import { useState } from 'react'
import axios from 'axios'
import { ClipLoader } from 'react-spinners'
import { serverUrl } from '../config'

function EmailVerificationForm({ email, emailDelivery = {}, onVerified, onContinue }) {
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [delivery, setDelivery] = useState(emailDelivery)

  const handleVerify = async () => {
    setLoading(true)
    setError('')
    try {
      await axios.post(`${serverUrl}/api/auth/verifyEmail`, { otp }, { withCredentials: true })
      onVerified()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to verify your email')
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    setLoading(true)
    setError('')
    setNotice('')
    try {
      const result = await axios.post(
        `${serverUrl}/api/auth/sendVerificationOtp`,
        {},
        { withCredentials: true }
      )
      setDelivery((current) => ({ ...current, verification: result.data.emailDelivery }))
      setNotice('A new verification code has been sent.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to resend the verification code')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-md rounded-3xl bg-white p-7 text-center shadow-xl sm:p-10">
      <img src="/favicon.png" alt="QalbConverfy heart logo" className="mx-auto mb-4 w-14 rounded-xl" />
      <h2 className="mb-3 bg-gradient-to-r from-blue-600 via-violet-600 to-fuchsia-600 bg-clip-text text-2xl font-bold text-transparent">
        Confirm your email
      </h2>
      <p className="mb-6 text-sm leading-6 text-slate-600">
        {email
          ? <>Enter the 6-digit code sent to <strong>{email}</strong>.</>
          : 'Enter the 6-digit code from your confirmation email.'}
        {' '}You can verify now or continue without verification.
      </p>
      {delivery.verification === 'failed' && (
        <p className="mb-4 text-sm text-red-600">
          We could not send the confirmation code. Try sending a new one below.
        </p>
      )}
      {delivery.welcome === 'failed' && (
        <p className="mb-4 text-sm text-amber-700">
          Your account is ready, but the welcome email could not be sent.
        </p>
      )}
      <input
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        aria-label="Email verification code"
        className="auth-input mb-4 h-[58px] w-full rounded-xl border-2 border-slate-200 px-5 text-center text-2xl tracking-[0.5em] outline-none"
        placeholder="000000"
        value={otp}
        onChange={(event) => setOtp(event.target.value.replace(/\D/g, ''))}
      />
      {notice && <p className="mb-4 text-sm text-emerald-700">{notice}</p>}
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <button
        className="brand-button mb-3 h-[52px] w-full cursor-pointer rounded-xl px-5 py-2.5 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
        onClick={handleVerify}
        disabled={loading || otp.length !== 6}
      >
        {loading ? <ClipLoader size={26} color="white" /> : 'Verify email'}
      </button>
      <button
        className="mb-3 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-60"
        onClick={handleResend}
        disabled={loading}
      >
        Send a new code
      </button>
      {onContinue && (
        <button
          className="w-full py-2 text-sm font-medium text-slate-500 underline underline-offset-4 hover:text-slate-800"
          onClick={onContinue}
        >
          Continue without verifying
        </button>
      )}
    </div>
  )
}

export default EmailVerificationForm
