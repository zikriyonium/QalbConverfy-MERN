import { useEffect, useRef, useState } from 'react'
import { MdOutlineKeyboardBackspace } from "react-icons/md";
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import OnlineUser from '../components/OnlineUser';
import { setSelectedUser } from '../redux/messageSlice';
import dp from "../assets/dp.webp"
import axios from 'axios'
import { serverUrl } from '../config'
import { FiEdit3, FiMessageCircle, FiSearch, FiUsers, FiX } from 'react-icons/fi'
function Messages() {
    const navigate=useNavigate()
    const {userData}=useSelector(state=>state.user)
     const {onlineUsers}=useSelector(state=>state.socket)
      const {prevChatUsers}=useSelector(state=>state.message)
const dispatch=useDispatch()
      const [newMessageOpen,setNewMessageOpen]=useState(false)
      const [accountQuery,setAccountQuery]=useState('')
      const [accountResults,setAccountResults]=useState([])
      const [accountSearchState,setAccountSearchState]=useState('idle')
      const [accountSearchError,setAccountSearchError]=useState('')
      const [accountSearchAttempt,setAccountSearchAttempt]=useState(0)
      const [conversationQuery,setConversationQuery]=useState('')
      const [groupOpen,setGroupOpen]=useState(false)
      const [groupName,setGroupName]=useState('')
      const [participantIds,setParticipantIds]=useState([])
      const [createdGroups,setCreatedGroups]=useState([])
      const [groupLoading,setGroupLoading]=useState(false)
      const [groupError,setGroupError]=useState('')
      const [notice,setNotice]=useState('')
      const searchInputRef=useRef(null)

      useEffect(()=>{
        const query=accountQuery.trim().replace(/^@/,'')
        if(!newMessageOpen || !query){
          setAccountResults([])
          setAccountSearchState('idle')
          setAccountSearchError('')
          return undefined
        }

        const controller=new AbortController()
        setAccountResults([])
        setAccountSearchState('loading')
        setAccountSearchError('')
        const timeout=window.setTimeout(async()=>{
          try{
            const result=await axios.get(`${serverUrl}/api/search`,{
              params:{type:'accounts',query,limit:10},
              withCredentials:true,
              signal:controller.signal
            })
            if(!controller.signal.aborted){
              setAccountResults(Array.isArray(result.data?.items)?result.data.items:[])
              setAccountSearchState('success')
            }
          }catch(error){
            if(!controller.signal.aborted && !axios.isCancel(error)){
              setAccountSearchError(error.response?.data?.message || 'Account search failed. Please try again.')
              setAccountSearchState('error')
            }
          }
        },250)

        return ()=>{
          window.clearTimeout(timeout)
          controller.abort()
        }
      },[accountQuery,newMessageOpen,accountSearchAttempt])

      useEffect(()=>{
        if(!newMessageOpen) return undefined
        const focusTimer=window.setTimeout(()=>searchInputRef.current?.focus(),0)
        const closeOnEscape=(event)=>{
          if(event.key==='Escape') setNewMessageOpen(false)
        }
        window.addEventListener('keydown',closeOnEscape)
        return ()=>{
          window.clearTimeout(focusTimer)
          window.removeEventListener('keydown',closeOnEscape)
        }
      },[newMessageOpen])

      const startDirectMessage=(user)=>{
        dispatch(setSelectedUser(user))
        setNewMessageOpen(false)
        setAccountQuery('')
        navigate('/messageArea')
      }

      const filteredChats=(Array.isArray(prevChatUsers)?prevChatUsers:[]).filter((user)=>{
        const query=conversationQuery.trim().toLowerCase()
        return !query || `${user.userName || ''} ${user.name || ''}`.toLowerCase().includes(query)
      })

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
    <div className='w-full min-h-screen min-h-[100dvh] flex flex-col bg-black gap-4 p-3 pb-[calc(90px+env(safe-area-inset-bottom))] sm:gap-5 sm:p-5 lg:pl-[76px]'>
       <div className='flex min-h-[72px] items-center gap-3 px-2 sm:px-5'>
          <button type="button" aria-label="Go back" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-blue-400/25 bg-blue-500/10 text-blue-100 hover:bg-blue-500/20 lg:hidden" onClick={() => navigate(`/`)}>
            <MdOutlineKeyboardBackspace className='h-6 w-6' aria-hidden="true" />
          </button>
          <h1 className='min-w-0 flex-1 text-xl font-semibold text-white'>Messages</h1>
          <button type="button" aria-label="Search all content" title="Search all content" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-blue-400/25 bg-blue-500/10 text-blue-100 hover:bg-blue-500/20" onClick={()=>navigate('/search')}>
            <FiSearch aria-hidden="true" />
          </button>
          <button type="button" aria-label="New message" title="New message" className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-violet-600 to-fuchsia-600 px-3 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 hover:brightness-110" onClick={()=>setNewMessageOpen(true)}>
            <FiEdit3 aria-hidden="true" />
            <span className="hidden sm:inline">New message</span>
          </button>
          <button type="button" aria-label="New group" title="New group" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-fuchsia-400/25 bg-fuchsia-500/10 text-fuchsia-100 hover:bg-fuchsia-500/20" onClick={()=>setGroupOpen(true)}>
            <FiUsers aria-hidden="true" />
          </button>
       </div>

                  {notice && <p className="rounded-xl border border-emerald-300/20 bg-emerald-500/10 p-3 text-sm text-emerald-200" role="status">{notice}</p>}
                  <div className='flex h-20 items-center gap-5 overflow-x-auto border-b border-gray-800 px-3'>
{userData?.following?.map((user)=>(
 
  (onlineUsers?.includes(user._id)) && <OnlineUser key={user._id} user={user}/>
))}
                  </div>

        <label className="relative mx-1 flex h-12 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-slate-400 sm:mx-5">
          <FiSearch aria-hidden="true" className="shrink-0 text-blue-300" />
          <span className="sr-only">Filter conversations</span>
          <input type="search" value={conversationQuery} onChange={(event)=>setConversationQuery(event.target.value)} placeholder="Search conversations" className="h-full min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"/>
          {conversationQuery && <button type="button" aria-label="Clear conversation search" className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/10 hover:text-white" onClick={()=>setConversationQuery('')}><FiX aria-hidden="true"/></button>}
        </label>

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
{filteredChats.map((user)=>(
  <button key={user._id} type="button" className='flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-left text-white transition hover:border-blue-400/30 hover:bg-blue-500/[0.06]' onClick={()=>startDirectMessage(user)}>
      <span className='relative h-[50px] w-[50px] shrink-0 overflow-hidden rounded-full border border-blue-400/30'>
          <img src={user.profileImage || dp} alt="" className='h-full w-full object-cover'/>
          {onlineUsers?.includes(user._id) && <span aria-label="Online" className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#0b1020] bg-blue-400"/>}
      </span>
      <span className='min-w-0 flex-1'>
        <span className='block truncate text-base font-semibold'>@{user.userName}</span>
        <span className='mt-1 block truncate text-sm text-slate-400'>{onlineUsers?.includes(user?._id) ? 'Active now' : (user.name || 'Open conversation')}</span>
      </span>
      <FiMessageCircle aria-hidden="true" className="shrink-0 text-blue-300"/>
  </button>
))}
{filteredChats.length===0 && (
  <div className="mx-1 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-8 text-center sm:mx-5">
    <FiMessageCircle aria-hidden="true" className="mx-auto h-7 w-7 text-blue-300"/>
    <p className="mt-3 font-semibold text-white">{conversationQuery ? 'No conversations match that search' : 'Your inbox starts here'}</p>
    <p className="mt-1 text-sm text-slate-400">{conversationQuery ? 'Try another name or username.' : 'Find someone by username and send your first message.'}</p>
    {!conversationQuery && <button type="button" className="mt-4 rounded-xl bg-gradient-to-r from-blue-600 via-violet-600 to-fuchsia-600 px-4 py-2.5 text-sm font-semibold text-white" onClick={()=>setNewMessageOpen(true)}>Start a conversation</button>}
  </div>
)}

          </div>          

    </div>
    {newMessageOpen && (
      <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-5" role="presentation" onMouseDown={(event)=>{if(event.target===event.currentTarget)setNewMessageOpen(false)}}>
        <section className="flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-blue-400/20 bg-[#0b1020] shadow-2xl shadow-black/50" role="dialog" aria-modal="true" aria-labelledby="new-message-title">
          <header className="flex items-center gap-3 border-b border-white/10 px-4 py-4 sm:px-6">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-blue-600 via-violet-600 to-fuchsia-600 text-white"><FiEdit3 aria-hidden="true"/></div>
            <div className="min-w-0 flex-1">
              <h2 id="new-message-title" className="font-semibold text-white">New message</h2>
              <p className="text-xs text-slate-400">Find a person by name or username</p>
            </div>
            <button type="button" aria-label="Close new message" className="grid h-10 w-10 place-items-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-white" onClick={()=>setNewMessageOpen(false)}><FiX aria-hidden="true"/></button>
          </header>
          <label className="mx-4 mt-4 flex h-12 items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 sm:mx-6">
            <FiSearch aria-hidden="true" className="shrink-0 text-blue-300"/>
            <span className="sr-only">Search accounts</span>
            <input ref={searchInputRef} type="search" maxLength={80} autoComplete="off" value={accountQuery} onChange={(event)=>setAccountQuery(event.target.value)} placeholder="Search username or name" className="h-full min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"/>
            {accountQuery && <button type="button" aria-label="Clear account search" className="text-slate-400 hover:text-white" onClick={()=>setAccountQuery('')}><FiX aria-hidden="true"/></button>}
          </label>
          <button type="button" className="mx-4 mt-3 self-start text-sm font-semibold text-blue-300 hover:text-fuchsia-200 sm:mx-6" onClick={()=>navigate(accountQuery.trim() ? `/search?type=accounts&q=${encodeURIComponent(accountQuery.trim())}` : '/search')}>
            Search all posts, Loops, accounts and hashtags
          </button>
          <div className="min-h-32 flex-1 space-y-2 overflow-y-auto p-4 sm:p-6" aria-live="polite" aria-busy={accountSearchState==='loading'}>
            {accountSearchState==='idle' && <p className="py-8 text-center text-sm text-slate-400">Type a name or username to find people.</p>}
            {accountSearchState==='loading' && <p className="py-8 text-center text-sm text-blue-200" role="status">Searching accounts…</p>}
            {accountSearchState==='error' && <div className="py-8 text-center" role="alert"><p className="text-sm text-rose-300">{accountSearchError}</p><button type="button" className="mt-3 text-sm font-semibold text-blue-300 hover:text-fuchsia-200" onClick={()=>setAccountSearchAttempt((attempt)=>attempt+1)}>Try again</button></div>}
            {accountSearchState==='success' && accountResults.length===0 && <p className="py-8 text-center text-sm text-slate-400">No accounts found. Try another username.</p>}
            {accountResults.map((user)=>(
              <article key={user._id} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={()=>navigate(`/${encodeURIComponent(user.userName)}`)}>
                  <img src={user.profileImage || dp} alt="" className="h-11 w-11 shrink-0 rounded-full border border-blue-400/30 object-cover"/>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-white">@{user.userName}</span>
                    <span className="block truncate text-xs text-slate-400">{user.name || 'QalbConverfy member'}</span>
                  </span>
                </button>
                <button type="button" className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-violet-600 to-fuchsia-600 px-3 py-2 text-xs font-semibold text-white" onClick={()=>startDirectMessage(user)}>
                  <FiMessageCircle aria-hidden="true"/><span>Message</span>
                </button>
              </article>
            ))}
          </div>
        </section>
      </div>
    )}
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
