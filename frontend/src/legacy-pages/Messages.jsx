import { useState } from 'react'
import { MdOutlineKeyboardBackspace } from "react-icons/md";
import { useNavigate } from 'react-router-dom';
import { GoSearch } from "react-icons/go";
import { useDispatch, useSelector } from 'react-redux';
import OnlineUser from '../components/OnlineUser';
import { setSelectedUser } from '../redux/messageSlice';
import dp from "../assets/dp.webp"
import axios from 'axios'
import { serverUrl } from '../config'
function Messages() {
    const navigate=useNavigate()
    const {userData}=useSelector(state=>state.user)
     const {onlineUsers}=useSelector(state=>state.socket)
      const {prevChatUsers}=useSelector(state=>state.message)
const dispatch=useDispatch()
      const [groupOpen,setGroupOpen]=useState(false)
      const [groupName,setGroupName]=useState('')
      const [participantIds,setParticipantIds]=useState([])
      const [createdGroups,setCreatedGroups]=useState([])
      const [groupLoading,setGroupLoading]=useState(false)
      const [groupError,setGroupError]=useState('')
      const [notice,setNotice]=useState('')

      const createGroup=async(event)=>{
        event.preventDefault()
        if(!groupName.trim() || participantIds.length===0) return
        setGroupLoading(true)
        setGroupError('')
        setNotice('')
        try{
          const result=await axios.post(`${serverUrl}/api/message/groups`,{
            name:groupName.trim(),
            participantIds
          },{withCredentials:true})
          setCreatedGroups((current)=>[result.data,...current])
          setGroupName('')
          setParticipantIds([])
          setGroupOpen(false)
          setNotice('Group conversation created. Group message history and sending are not available in the current API yet.')
        }catch(error){
          setGroupError(error.response?.data?.message || 'Unable to create the group.')
        }finally{
          setGroupLoading(false)
        }
      }

  return (
    <>
    <div className='w-full min-h-screen min-h-[100dvh] flex flex-col bg-black gap-4 p-3 pb-[calc(24px+env(safe-area-inset-bottom))] sm:gap-5 sm:p-5'>
       <div className='flex min-h-[72px] items-center justify-between gap-3 px-2 sm:px-5'>

                      <MdOutlineKeyboardBackspace className='text-white cursor-pointer lg:hidden w-[25px]  h-[25px] ' onClick={() => navigate(`/`)} />
                      <h1 className='text-white text-xl font-semibold'>Messages</h1>
                      <button type="button" className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-semibold text-slate-100 hover:bg-white/10" onClick={()=>setGroupOpen(true)}>New group</button>
                  </div>

                  {notice && <p className="rounded-xl border border-emerald-300/20 bg-emerald-500/10 p-3 text-sm text-emerald-200" role="status">{notice}</p>}
                  <div className='flex h-20 items-center gap-5 overflow-x-auto border-b border-gray-800 px-3'>
{userData.following?.map((user)=>(
 
  (onlineUsers?.includes(user._id)) && <OnlineUser key={user._id} user={user}/>
))}
                  </div>


        <div className='w-full h-full overflow-auto flex flex-col gap-[20px]'>
{createdGroups.map((group)=>(
  <article key={group._id} className="flex items-center gap-3 rounded-xl border border-violet-300/20 bg-violet-500/5 p-3 text-slate-200">
    <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-violet-500/20 font-bold text-violet-100">{group.name?.slice(0,1)?.toUpperCase() || 'G'}</div>
    <div className="min-w-0 flex-1">
      <p className="truncate font-semibold">{group.name}</p>
      <p className="text-xs text-slate-400">Group created · messaging unavailable</p>
    </div>
  </article>
))}
{prevChatUsers?.map((user)=>(
  <div key={user._id} className='text-white cursor-pointer w-full flex items-center gap-[10px]' onClick={()=>{
dispatch(setSelectedUser(user))
navigate("/messageArea")
  }}>

{onlineUsers?.includes(user._id)? <OnlineUser user={user}/>: <div className='w-[50px] h-[50px] border-2 border-black rounded-full cursor-pointer overflow-hidden'>
          <img src={user.profileImage || dp} alt="" className='w-full object-cover'/>
      </div>
      }
      <div className='flex flex-col'>
<div className='text-white text-[18px] font-semibold'>{user.userName}</div>
{onlineUsers?.includes(user?._id) && <div className='text-blue-500 text-[15px] '>Active Now</div>}
</div>
  </div>
))}

          </div>          

    </div>
    {groupOpen && (
      <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true" aria-labelledby="create-group-title" onMouseDown={(event)=>{if(event.target===event.currentTarget)setGroupOpen(false)}}>
        <form className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/10 bg-slate-950 p-5 text-white sm:p-7" onSubmit={createGroup}>
          <div className="flex items-center justify-between gap-3">
            <h2 id="create-group-title" className="text-xl font-bold">Create group conversation</h2>
            <button type="button" aria-label="Close dialog" className="rounded-lg px-3 py-2 text-slate-400 hover:bg-white/10 hover:text-white" onClick={()=>setGroupOpen(false)}>Close</button>
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-400">Choose people you follow. The current API can create a group, but does not yet support group message history or sending.</p>
          <label className="mt-4 block text-sm font-medium" htmlFor="group-name">Group name
            <input id="group-name" className="social-input mt-2 h-11 w-full rounded-xl px-4" maxLength={100} value={groupName} onChange={(event)=>setGroupName(event.target.value)} required/>
          </label>
          <fieldset className="mt-5">
            <legend className="text-sm font-semibold">Participants</legend>
            <div className="mt-2 max-h-60 space-y-2 overflow-y-auto">
              {(userData.following || []).map((user)=>(
                <label key={user._id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 p-3 hover:bg-white/5">
                  <input type="checkbox" className="h-4 w-4 accent-violet-500" checked={participantIds.includes(user._id)} onChange={(event)=>setParticipantIds((current)=>event.target.checked ? [...current,user._id] : current.filter((id)=>id!==user._id))}/>
                  <img src={user.profileImage || dp} alt="" className="h-9 w-9 rounded-full object-cover"/>
                  <span className="min-w-0 truncate text-sm">@{user.userName}</span>
                </label>
              ))}
              {(!userData.following || userData.following.length===0) && <p className="py-4 text-sm text-slate-400">Follow people before creating a group.</p>}
            </div>
          </fieldset>
          {groupError && <p className="mt-4 text-sm text-rose-300" role="alert">{groupError}</p>}
          <button type="submit" className="social-primary mt-5 w-full rounded-xl px-4 py-3 font-semibold text-white disabled:opacity-50" disabled={groupLoading || !groupName.trim() || participantIds.length===0}>{groupLoading?'Creating…':'Create group'}</button>
        </form>
      </div>
    )}
    </>
  )
}

export default Messages
