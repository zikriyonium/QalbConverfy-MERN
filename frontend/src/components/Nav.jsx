import React from 'react'
import { GoHomeFill } from "react-icons/go"
import { FiBarChart2, FiCompass, FiSearch, FiPlusSquare } from "react-icons/fi"
import { RxVideo } from "react-icons/rx"
import dp from "../assets/dp.webp"
import { useLocation, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'

function Nav() {
  const navigate = useNavigate()
  const location = useLocation()
  const { userData } = useSelector((state) => state.user)
  const navigationItems = [
    { path: '/', label: 'Home', Icon: GoHomeFill },
    { path: '/explore', label: 'Explore', Icon: FiCompass },
    { path: '/search', label: 'Search', Icon: FiSearch },
    { path: '/upload', label: 'Create', Icon: FiPlusSquare },
    { path: '/loops', label: 'Loops', Icon: RxVideo },
    { path: '/creator', label: 'Creator Studio', Icon: FiBarChart2 }
  ]

  return (
    <nav
      aria-label="Primary navigation"
      className="brand-nav fixed left-1/2 z-[100] flex h-[60px] w-[calc(100%-24px)] max-w-[500px] -translate-x-1/2 items-center justify-around px-2"
    >
      {navigationItems.map(({ path, label, Icon }) => (
        <button
          key={path}
          type="button"
          aria-label={label}
          aria-current={location.pathname === path ? 'page' : undefined}
          className={`grid h-11 w-11 place-items-center transition ${
            location.pathname === path ? 'bg-white/10 text-violet-200' : 'text-white/80 hover:bg-white/10 hover:text-fuchsia-200'
          }`}
          onClick={() => navigate(path)}
        >
          {React.createElement(Icon, { 'aria-hidden': true, className: 'h-5 w-5' })}
        </button>
      ))}
      <button
        type="button"
        aria-label="Open your profile"
        aria-current={location.pathname.startsWith('/profile/') ? 'page' : undefined}
        className={`grid h-11 w-11 place-items-center ${
          location.pathname.startsWith('/profile/') ? 'bg-white/10' : 'hover:bg-white/10'
        }`}
        onClick={() => navigate(`/profile/${encodeURIComponent(userData?.userName || '')}`)}
      >
        <img
          src={userData?.profileImage || dp}
          alt=""
          className="h-8 w-8 rounded-full border border-violet-300/70 object-cover"
        />
      </button>
    </nav>
  )
}

export default Nav
