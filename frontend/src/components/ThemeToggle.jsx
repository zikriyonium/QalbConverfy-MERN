'use client'
import React, { useEffect, useState } from 'react'
import { FiMoon, FiSun } from 'react-icons/fi'

const KEY = 'qalb-theme'

export default function ThemeToggle({ className = '' }) {
  const [theme, setTheme] = useState('light')

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')
  }, [])

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try { localStorage.setItem(KEY, next) } catch { /* private mode */ }
    setTheme(next)
  }

  const Icon = theme === 'dark' ? FiSun : FiMoon
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
      className={`grid h-9 w-9 place-items-center rounded-full text-(--q-text) hover:bg-black/5 ${className}`}
    >
      <Icon aria-hidden="true" className="h-5 w-5" />
    </button>
  )
}
