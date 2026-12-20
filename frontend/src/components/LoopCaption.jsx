import React, { useState } from 'react'

const TOKEN = /(#[\p{L}\p{M}\p{N}_]+|@[\p{L}\p{M}\p{N}_.]+)/u

export default function LoopCaption({ caption = '' }) {
  const [open, setOpen] = useState(false)
  const text = String(caption || '').trim()
  if (!text) return null
  const expandable = text.length > 70 || text.includes('\n')

  return (
    <div data-loop-control="true" className={`loop-caption pointer-events-auto ${open ? 'loop-caption--open' : ''}`}>
      <button
        type="button"
        className="loop-caption__body"
        aria-expanded={open}
        aria-label={open ? 'Collapse description' : 'Expand description'}
        onClick={() => expandable && setOpen((value) => !value)}
      >
        <span className={open ? 'loop-caption__full' : 'loop-caption__clamp'}>
          {text.split(TOKEN).map((part, index) =>
            index % 2 === 1 ? <span key={index} className="loop-caption__tag">{part}</span> : part
          )}
        </span>
        {expandable && <span className="loop-caption__more">{open ? 'less' : 'more'}</span>}
      </button>
    </div>
  )
}
