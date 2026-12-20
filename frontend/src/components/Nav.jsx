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
  const isChatRoute = location.pathname === '/messageArea'
  const isStoryRoute = location.pathname === '/story' || location.pathname.startsWith('/story/')

  const isActive = (path) => path === '/'
    ? location.pathname === '/'
    : location.pathname === path || location.pathname.startsWith(`${path}/`)

  if (isStoryRoute) return null

  return (
    <nav
      aria-label="Primary navigation"
      className={`${isChatRoute ? 'max-lg:hidden ' : ''}brand-nav fixed bottom-[calc(12px+env(safe-area-inset-bottom))] left-1/2 z-[100] h-[60px] w-[calc(100%-24px)] max-w-[500px] -translate-x-1/2 items-center justify-around px-2 backdrop-blur lg:bottom-auto lg:left-3 lg:top-1/2 lg:h-auto lg:w-14 lg:max-w-none lg:-translate-y-1/2 lg:translate-x-0 lg:flex-col lg:gap-3 lg:py-3 ${isLoopRoute ? 'hidden lg:flex' : 'flex'}`}
    >
      {navigationItems.map(({ path, label, Icon, image }) => (
        <button
          key={label}
          type="button"
          title={label}
          aria-label={label}
          aria-current={isActive(path) ? 'page' : undefined}
          className={`brand-nav__item grid h-11 w-11 shrink-0 place-items-center rounded-xl transition ${isActive(path) ? 'brand-nav__item--active' : ''}`}
          onClick={() => navigate(path)}
        >
          {image
            ? <img src={image} alt="" className="brand-nav__avatar h-8 w-8 rounded-full border-2 object-cover" />
            : React.createElement(Icon, { 'aria-hidden': true, className: 'h-5 w-5' })}
        </button>
      ))}
    </nav>
  )
}

export default Nav
