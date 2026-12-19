import React from 'react'
import { GoHomeFill } from 'react-icons/go'
import { FiCompass, FiMessageCircle } from 'react-icons/fi'
import { RxVideo } from 'react-icons/rx'
import dp from '../assets/dp.webp'
import { useLocation, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'

function Nav() {
  const navigate = useNavigate()
  const location = useLocation()
  const { userData } = useSelector((state) => state.user)
  const profilePath = `/profile/${encodeURIComponent(userData?.userName || '')}`
  const navigationItems = [
    { path: '/', label: 'Home', Icon: GoHomeFill },
    { path: '/explore', label: 'Explore', Icon: FiCompass },
    { path: '/loops', label: 'Loops', Icon: RxVideo },
    { path: '/messages', label: 'Messages', Icon: FiMessageCircle },
    { path: profilePath, label: 'Profile', image: userData?.profileImage || dp }
  ]
  const isLoopRoute = location.pathname === '/loops'

  const isActive = (path) => path === '/'
    ? location.pathname === '/'
    : location.pathname === path || location.pathname.startsWith(`${path}/`)

  return (
    <nav
      aria-label="Primary navigation"
      className={`brand-nav fixed bottom-[calc(12px+env(safe-area-inset-bottom))] left-1/2 z-[100] h-[60px] w-[calc(100%-24px)] max-w-[500px] -translate-x-1/2 items-center justify-around rounded-2xl border border-slate-200 bg-white/95 px-2 shadow-lg shadow-slate-900/10 backdrop-blur lg:bottom-auto lg:left-3 lg:top-1/2 lg:h-auto lg:w-14 lg:max-w-none lg:-translate-y-1/2 lg:translate-x-0 lg:flex-col lg:gap-3 lg:rounded-2xl lg:py-3 ${isLoopRoute ? 'hidden lg:flex' : 'flex'}`}
    >
      {navigationItems.map(({ path, label, Icon, image }) => (
        <button
          key={label}
          type="button"
          title={label}
          aria-label={label}
          aria-current={isActive(path) ? 'page' : undefined}
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl transition ${
            isActive(path) ? 'bg-violet-50 text-violet-700' : 'text-slate-600 hover:bg-slate-100 hover:text-fuchsia-700'
          }`}
          onClick={() => navigate(path)}
        >
          {image
            ? <img src={image} alt="" className={`h-8 w-8 rounded-full border object-cover ${isActive(path) ? 'border-violet-500' : 'border-slate-300'}`} />
            : React.createElement(Icon, { 'aria-hidden': true, className: 'h-5 w-5' })}
        </button>
      ))}
    </nav>
  )
}

export default Nav
