import React from 'react'
import ThemeToggle from './ThemeToggle'
import Messages from '../legacy-pages/Messages'
import OtherUser from './OtherUser'
import { useSelector } from 'react-redux'

function RightHome() {
  const { suggestedUsers } = useSelector((state) => state.user)
  const safeSuggestedUsers = Array.isArray(suggestedUsers) ? suggestedUsers : []

  return (
    <div className='w-[35%] min-h-[100vh] bg-(--q-card) border-l border-(--q-border) hidden lg:block overflow-y-auto'>
      <section className="px-5 py-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-(--q-text)">Suggested for you</h2>
          <ThemeToggle />
        </div>
        <div className="space-y-1">
          {safeSuggestedUsers.slice(0, 3).map((user) => (
            <OtherUser key={user._id} user={user} />
          ))}
        </div>
      </section>
      <div className="border-t border-slate-200">
        <Messages />
      </div>
    </div>
  )
}

export default RightHome
