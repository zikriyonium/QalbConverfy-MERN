import { useState } from 'react'
import axios from 'axios'
import { serverUrl } from '../config'

export default function AccountSafetySettings() {
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [isPrivate, setIsPrivate] = useState(false)

  const run = async (request) => {
    setError('')
    setMessage('')
    try {
      const result = await request()
      setMessage(result.data.message || 'Updated successfully')
      return result.data
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to complete this request')
    }
  }

  const savePrivacy = async () => {
    await run(() => axios.patch(`${serverUrl}/api/user/privacy`, { isPrivate }, { withCredentials: true }))
  }

  const exportData = async () => {
    try {
      const result = await axios.get(`${serverUrl}/api/user/export`, { withCredentials: true })
      const blob = new Blob([JSON.stringify(result.data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'qalbconverfy-data.json'
      anchor.click()
      URL.revokeObjectURL(url)
      setMessage('Account export downloaded')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to export account data')
    }
  }

  const deactivate = async () => {
    if (!window.confirm('Deactivate this account?')) return
    await run(() => axios.post(`${serverUrl}/api/user/deactivate`, {}, { withCredentials: true }))
  }

  const deleteAccount = async () => {
    if (!window.confirm('Permanently delete this account and associated content?')) return
    await run(() => axios.delete(`${serverUrl}/api/user/account`, { withCredentials: true }))
  }

  return (
    <section className="mx-auto w-full max-w-xl rounded-2xl bg-white p-6 text-slate-900 shadow-xl">
      <h1 className="mb-5 text-2xl font-bold">Privacy and account safety</h1>
      {message && <p className="mb-3 rounded-lg bg-emerald-50 p-3 text-emerald-700">{message}</p>}
      {error && <p className="mb-3 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
      <label className="mb-5 flex items-center justify-between gap-4">
        <span>Private account</span>
        <input type="checkbox" checked={isPrivate} onChange={(event) => setIsPrivate(event.target.checked)} />
      </label>
      <button className="mb-6 w-full rounded-xl bg-slate-900 px-4 py-3 text-white" onClick={savePrivacy}>Save privacy setting</button>
      <button className="mb-3 w-full rounded-xl border border-slate-300 px-4 py-3" onClick={exportData}>Export my data</button>
      <button className="mb-3 w-full rounded-xl border border-amber-500 px-4 py-3 text-amber-700" onClick={deactivate}>Deactivate account</button>
      <button className="w-full rounded-xl bg-red-700 px-4 py-3 text-white" onClick={deleteAccount}>Permanently delete account</button>
    </section>
  )
}
