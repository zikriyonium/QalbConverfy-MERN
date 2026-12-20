import React from 'react'
import dp from "../assets/dp.webp"
import { useNavigate } from 'react-router-dom'
import FollowButton from './FollowButton'
function OtherUser({user}) {
    const navigate=useNavigate()
  return (
    <div className='w-full min-h-[72px] flex items-center justify-between gap-2 border-b border-slate-200 py-2' >
       <div className='flex items-center gap-[10px]'>
      <div className='w-[50px] h-[50px] shrink-0 border-2 border-slate-200 rounded-full cursor-pointer overflow-hidden' onClick={()=>navigate(`/profile/${user.userName}`)}>
          <img src={user.profileImage || dp} alt="" className='w-full object-cover'/>
      </div>
      <div >
          <div className='text-sm text-(--q-text) font-semibold '>{user.userName}</div>
          <div className='text-xs text-slate-500 font-medium '>{user.name}</div>
      </div>
      </div>
      
      <FollowButton tailwind={'px-[10px] w-[100px] py-[5px] h-[40px] bg-[white] rounded-2xl'} targetUserId={user._id}/>
     
    </div>
  )
}

export default OtherUser
