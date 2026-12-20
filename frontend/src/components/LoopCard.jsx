import React, { useEffect, useRef, useState } from 'react'
import dp from "../assets/dp.webp"
import FollowButton from './FollowButton';
import { GoHeart } from "react-icons/go";
import { GoHeartFill } from "react-icons/go";
import { useDispatch, useSelector } from 'react-redux';
import { MdOutlineComment } from "react-icons/md";
import { setLoopData } from '../redux/loopSlice';
import axios from 'axios';
import { serverUrl } from '../config';
import { IoSendSharp } from "react-icons/io5";
import { FiPause, FiPlay, FiShare2, FiVolume2, FiVolumeX } from "react-icons/fi";
import { QalbPlayer } from 'qalbplayer'
import LoopCaption from './LoopCaption'
function LoopCard({ loop, onLoopUpdate, muted = true, onMutedChange, playbackRate = 1, onPlaybackRateChange }) {
    const playerContainerRef = useRef(null)
    const commentRef=useRef()
    const lastTapRef=useRef(0)
    const heartTimeoutRef=useRef(null)
const [shouldLoad,setShouldLoad]=useState(false)
const [shouldPlay,setShouldPlay]=useState(false)
const {userData}=useSelector(state=>state.user)
const {socket}=useSelector(state=>state.socket)
const {loopData=[]}=useSelector(state=>state.loop)
const [showHeart,setShowHeart]=useState(false)
const [showComment,setShowComment]=useState(false)
const [message,setMessage]=useState("")
const [actionError,setActionError]=useState("")
const [isPaused,setIsPaused]=useState(false)
const isLiked = Array.isArray(loop.likes)
  ? loop.likes.some((like)=>String(typeof like==="string"?like:like?._id)===String(userData._id))
  : Boolean(loop.isLiked)
const likesCount = Number.isFinite(loop.likesCount) ? loop.likesCount : (loop.likes?.length || 0)
const dispatch=useDispatch()
const handleLikeOnDoubleClick=(event)=>{
    const target=event?.target
    if(target instanceof Element && target.closest("[data-loop-control], [data-qalb-control='true'], button, input, a")) return
    if(heartTimeoutRef.current) window.clearTimeout(heartTimeoutRef.current)
    setShowHeart(true)
    heartTimeoutRef.current=window.setTimeout(()=>setShowHeart(false),1500)
    if(!isLiked) handleLike()
}

const handlePointerUp=(event)=>{
    if(event.pointerType!=="touch") return
    const target=event.target
    if(target instanceof Element && target.closest("[data-loop-control], [data-qalb-control='true'], button, input, a")){
        lastTapRef.current=0
        return
    }
    const now=Date.now()
    if(now-lastTapRef.current<300){
        lastTapRef.current=0
        handleLikeOnDoubleClick()
    }else{
        lastTapRef.current=now
    }
}

const handleLike=async ()=>{
    const previousLoop=loop
    const previousLikes=Array.isArray(loop.likes)?loop.likes:[]
    const currentUserId=userData._id
    const nextLikes=isLiked
      ? previousLikes.filter((like)=>String(typeof like==="string"?like:like?._id)!==String(currentUserId))
      : [...previousLikes,currentUserId]
    const optimisticLoop={
      ...loop,
      likes:nextLikes,
      likesCount:Math.max(0,likesCount+(isLiked?-1:1)),
      isLiked:!isLiked
    }
    dispatch(setLoopData(loopData.map((item)=>item._id===loop._id?optimisticLoop:item)))
    onLoopUpdate?.(optimisticLoop)
    setActionError("")
    try {
    const result=await axios({
      method: isLiked ? 'delete' : 'post',
      url: `${serverUrl}/api/loop/like/${loop._id}`,
      withCredentials: true
    })
      const updatedLoop=result.data

      const updatedLoops=loopData.map(p=>p._id==loop._id?updatedLoop:p)
      dispatch(setLoopData(updatedLoops))
      onLoopUpdate?.(updatedLoop)
    } catch (error) {
      dispatch(setLoopData(loopData.map((item)=>item._id===loop._id?previousLoop:item)))
      onLoopUpdate?.(previousLoop)
      setActionError(error.response?.data?.message || "Could not update this loop's like. Please try again.")
    }
  }
  const handleComment=async ()=>{
    
    try {
      const result=await axios.post(`${serverUrl}/api/loop/comment/${loop._id}`,{message},{withCredentials:true})
      const updatedLoop=result.data

      const updatedLoops=loopData.map(p=>p._id==loop._id?updatedLoop:p)
      dispatch(setLoopData(updatedLoops))
      onLoopUpdate?.(updatedLoop)
      setMessage("")
      setActionError("")
    } catch (error) {
      setActionError(error.response?.data?.message || "Could not post your comment. Please try again.")
    }
  }

const handleShare=async()=>{
      const url=new URL("/loops",window.location.origin)
      url.searchParams.set("loop",loop._id)
      try{
          if(navigator.share){
              await navigator.share({title:`@${loop.author?.userName || "QalbConverfy"} on QalbConverfy`,text:loop.caption || "Watch this Loop",url:url.href})
          }else if(navigator.clipboard?.writeText){
              await navigator.clipboard.writeText(url.href)
              setActionError("Loop link copied.")
              window.setTimeout(()=>setActionError(""),1800)
          }else{
              setActionError("Sharing is not supported on this device.")
          }
      }catch(error){
          if(error?.name!=="AbortError") setActionError("Could not share this Loop. Please try again.")
      }
}

const handlePlaybackToggle=()=>{
    const video=playerContainerRef.current?.querySelector("video")
    if(!video){
        setActionError("This Loop is still loading. Try again in a moment.")
        return
    }
    if(video.paused){
        video.play().then(()=>setIsPaused(false)).catch(()=>setActionError("Playback could not start. Tap the video to try again."))
    }else{
        video.pause()
        setIsPaused(true)
    }
}

const handleMuteToggle=()=>{
    const video=playerContainerRef.current?.querySelector("video")
    const nextMuted=video ? !video.muted : !muted
    if(video) video.muted=nextMuted
    onMutedChange?.(nextMuted)
}

const handlePlaybackRateChange=(event)=>{
    const nextRate=Number(event.target.value)
    const video=playerContainerRef.current?.querySelector("video")
    if(video) video.playbackRate=nextRate
    onPlaybackRateChange?.(nextRate)
}
 

useEffect(()=>{
const handleClickOutside=(event)=>{
if(commentRef.current && !commentRef.current.contains(event.target) ){
    setShowComment(false)
}
}

if(showComment){
    document.addEventListener("mousedown",handleClickOutside)
}
return ()=>document.removeEventListener("mousedown",handleClickOutside)

},[showComment])

    useEffect(() => {
        const container=playerContainerRef.current
        if(!container) return undefined
        if(!("IntersectionObserver" in window)){
            setShouldLoad(true)
            return undefined
        }
        const observer=new IntersectionObserver(([entry])=>{
            setShouldLoad(entry.isIntersecting)
            setShouldPlay(entry.isIntersecting && entry.intersectionRatio>=0.6)
        },{threshold:[0,0.6],rootMargin:"100% 0px"})
        observer.observe(container)
        return ()=>observer.disconnect()

    }, [])

    useEffect(()=>{
        const video=playerContainerRef.current?.querySelector("video")
        if(!video) return undefined
        video.muted=muted
        video.playbackRate=playbackRate
        const syncMute=(event)=>onMutedChange?.(event.currentTarget.muted)
        const syncPlayback=()=>setIsPaused(video.paused)
        video.addEventListener("volumechange",syncMute)
        video.addEventListener("play",syncPlayback)
        video.addEventListener("pause",syncPlayback)
        syncPlayback()
        return ()=>{
            video.removeEventListener("volumechange",syncMute)
            video.removeEventListener("play",syncPlayback)
            video.removeEventListener("pause",syncPlayback)
        }
    },[shouldLoad,muted,playbackRate,onMutedChange])

    useEffect(()=>()=>{if(heartTimeoutRef.current) window.clearTimeout(heartTimeoutRef.current)},[])

    useEffect(()=>{
        socket?.on("likedLoop",(updatedData)=>{
         const updatedLoops=loopData.map(p=>p._id==updatedData.loopId?{...p,likes:updatedData.likes}:p)
         dispatch(setLoopData(updatedLoops))
        })
    socket?.on("commentedLoop",(updatedData)=>{
         const updatedLoops=loopData.map(p=>p._id==updatedData.loopId?{...p,comments:updatedData.comments}:p)
         dispatch(setLoopData(updatedLoops))
        })
    
        return ()=>{socket?.off("likedLoop")
                   socket?.off("commentedLoop")}
      },[socket,loopData,dispatch])
    return (
        <div ref={playerContainerRef} className='relative flex h-full min-h-0 w-full mx-auto max-w-[520px] items-center justify-center overflow-hidden bg-black' onPointerUp={handlePointerUp} onDoubleClick={handleLikeOnDoubleClick}>

{showHeart && <div className='absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 heart-animation  z-50'>
   <GoHeartFill className='w-[100px]  h-[100px] text-white drop-shadow-2xl' /> 
</div>}

<div ref={commentRef} className={`absolute z-[200] bottom-0 left-0 flex w-full h-[min(500px,80dvh)] flex-col p-[10px] pb-[calc(10px+env(safe-area-inset-bottom))] rounded-t-2xl bg-[#0e1718] transform transition-transform duration-500 ease-in-out shadow-2xl shadow-black ${showComment?"translate-y-0":"translate-y-[100%] "}`}>
<h1 className='text-white text-[20px] text-center font-semibold'>Comments</h1>

<div className='w-full min-h-0 flex-1 overflow-y-auto flex flex-col gap-[20px]'>

    {(loop.comments?.length || 0)==0 && <div className='text-center text-white text-[20px] font-semibold mt-[50px]'>No Comments Yet</div>}

{loop.comments?.map((com,index)=>(
<div key={com._id || index} className='w-full  flex flex-col gap-[5px] border-b-[1px] border-gray-800 justify-center pb-[10px] mt-[10px]'>
<div className='flex justify-start items-center md:gap-[20px] gap-[10px]'>
          <div className='w-[30px] h-[30px] md:w-[40px] md:h-[40px] border-2 border-black rounded-full cursor-pointer overflow-hidden'>
            <img src={com.author?.profileImage || dp} alt="" className='w-full object-cover' />
          </div>
          <div className='w-[150px] font-semibold text-white truncate'>{com.author?.userName}</div>
        </div>
        <div className='text-white pl-[60px]'>{com.message}</div>
</div>
))}
</div>
 <div className='w-full h-[64px] flex shrink-0 items-center justify-between gap-2 px-2 pt-2'>
          <div className='w-[30px] h-[30px] md:w-[40px] md:h-[40px] border-2 border-black rounded-full cursor-pointer overflow-hidden '>
            <img src={loop.author?.profileImage || dp} alt="" className='w-full object-cover ' />
          </div>
          <input type="text" className='min-w-0 flex-1 px-2 border-b-2 border-b-gray-500 text-white placeholder:text-white outline-none h-[40px]' placeholder='Write comment...' onChange={(e)=>setMessage(e.target.value)} value={message}/>
          {message &&  <button type="button" className='shrink-0 cursor-pointer' onClick={handleComment}><IoSendSharp className='w-[25px] h-[25px] text-white'/></button>}
         
          </div>
</div>



            {shouldLoad ? (
                <QalbPlayer
                    url={loop.media}
                    mode="shorts"
                    poster={loop.thumbnails?.[0] || loop.thumbnail || undefined}
                    autoplay={shouldPlay}
                    className="loop-player"
                />
            ) : (
                <div className="loop-player-placeholder absolute inset-0" aria-label="Video will load when it is near the screen">
                    {(loop.thumbnails?.[0] || loop.thumbnail) && (
                        <img src={loop.thumbnails?.[0] || loop.thumbnail} alt="" className="h-full w-full object-cover" />
                    )}
                    <div className="loop-player-shimmer absolute inset-0" />
                </div>
            )}

            <div className='loop-scrim pointer-events-none absolute inset-x-0 bottom-0 h-2/5' aria-hidden='true' />
            <div className='pointer-events-none w-full absolute min-h-[76px] bottom-[calc(8px+env(safe-area-inset-bottom))] px-3 py-2 flex flex-col gap-2'>
<div className='flex items-center gap-[5px]'>
          <div className='w-[30px] h-[30px] md:w-[40px] md:h-[40px] border-2 border-black rounded-full cursor-pointer overflow-hidden' >
            <img src={loop.author?.profileImage || dp} alt="" className='w-full object-cover' />
          </div>
          <div className='w-[120px] font-semibold truncate text-white '>{loop.author.userName}</div>
       
        <span className="pointer-events-auto"><FollowButton targetUserId={loop.author?._id} tailwind={"px-[10px] py-[5px] text-white border-2 text-[14px] rounded-2xl border-white"}/></span>
         </div>
         <div className='max-w-[calc(100%-70px)] text-white'><LoopCaption caption={loop.caption} /></div>

            </div>
            <div className='absolute right-2 bottom-[calc(112px+env(safe-area-inset-bottom))] z-[20] flex flex-col items-center gap-4 text-white'>
                <button type="button" aria-label={isLiked ? "Unlike loop" : "Like loop"} data-loop-control="true" className="pointer-events-auto grid h-10 w-10 place-items-center bg-black/30 text-white" onClick={handleLike}>
                    {isLiked ? <GoHeartFill className='h-6 w-6 text-red-500'/> : <GoHeart className='h-6 w-6'/>}
                </button>
                <span className="text-xs font-semibold">{likesCount}</span>
                <button type="button" aria-label="View comments" data-loop-control="true" className="pointer-events-auto grid h-10 w-10 place-items-center bg-black/30 text-white" onClick={()=>setShowComment(true)}>
                    <MdOutlineComment className='h-6 w-6'/>
                </button>
                <span className="text-xs font-semibold">{loop.comments?.length || 0}</span>
                <button type="button" aria-label="Share loop" data-loop-control="true" className="pointer-events-auto grid h-10 w-10 place-items-center bg-black/30 text-white" onClick={handleShare}>
                    <FiShare2 className='h-5 w-5'/>
                </button>
            </div>
            <div className="absolute right-2 top-20 z-[30] flex flex-col items-center gap-2 text-white">
                <button type="button" aria-label={isPaused ? "Play loop" : "Pause loop"} data-loop-control="true" className="grid h-10 w-10 place-items-center rounded-full bg-black/50 text-white" onClick={handlePlaybackToggle}>
                    {isPaused ? <FiPlay aria-hidden="true" /> : <FiPause aria-hidden="true" />}
                </button>
                <button type="button" aria-label={muted ? "Unmute loop" : "Mute loop"} data-loop-control="true" className="grid h-10 w-10 place-items-center rounded-full bg-black/50 text-white" onClick={handleMuteToggle}>
                    {muted ? <FiVolumeX aria-hidden="true" /> : <FiVolume2 aria-hidden="true" />}
                </button>
                <label className="rounded-full bg-black/55 px-2 py-1 text-[11px] font-semibold text-white" data-loop-control="true">
                    <span className="sr-only">Playback speed</span>
                    <select aria-label="Playback speed" value={playbackRate} onChange={handlePlaybackRateChange} className="bg-transparent text-white outline-none">
                        <option className="text-slate-900" value="1">1x</option>
                        <option className="text-slate-900" value="2">2x</option>
                        <option className="text-slate-900" value="3">3x</option>
                    </select>
                </label>
            </div>
            {actionError && <p role="alert" className="absolute left-3 right-14 top-16 z-[30] rounded-xl bg-black/75 px-3 py-2 text-xs text-rose-100">{actionError}</p>}
        </div>
    )
}

export default LoopCard
