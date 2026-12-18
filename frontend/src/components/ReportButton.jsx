import { useState } from 'react'
import axios from 'axios'
import { serverUrl } from '../config'

const reasons = ['spam', 'harassment', 'hate', 'nudity', 'violence', 'copyright', 'impersonation', 'illegal', 'other']

export default function ReportButton({ targetType, targetId }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('spam')
  const [details, setDetails] = useState('')
  const [message, setMessage] = useState('')

  const submit = async () => {
    try {
      await axios.post(
        `${serverUrl}/api/safety/report`,
        { targetType, targetId, reason, details },
        { withCredentials: true }
      )
      setMessage('Report submitted')
      setOpen(false)
    } catch (requestError) {
      setMessage(requestError.response?.data?.message || 'Unable to submit report')
    }
  }

  return (
    <div className="relative">
      <button type="button" className="text-xs font-semibold text-slate-500 hover:text-red-600" onClick={() => setOpen((value) => !value)}>
        Report
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-4 text-slate-900 shadow-xl">
          <label className="mb-2 block text-sm font-semibold">Reason</label>
          <select className="mb-3 w-full rounded-lg border p-2" value={reason} onChange={(event) => setReason(event.target.value)}>
            {reasons.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <textarea className="mb-3 w-full rounded-lg border p-2 text-sm" rows="3" maxLength="2000" placeholder="Optional details" value={details} onChange={(event) => setDetails(event.target.value)} />
          <button className="w-full rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white" onClick={submit}>Submit report</button>
        </div>
      )}
      {message && <span className="sr-only">{message}</span>}
    </div>
  )
}
