import React from 'react'
import { useState } from 'react'
import { useEffect } from 'react'
import { useRef } from 'react'
import { FiVolume2 } from "react-icons/fi";
import { FiVolumeX } from "react-icons/fi";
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
function LoopCard({ loop, onLoopUpdate }) {
    const videoRef = useRef()
const [isPlaying,setIsPlaying]=useState(true)
const [isMute,setIsMute]=useState(false)
const [progress,setProgress]=useState(0)
const {userData}=useSelector(state=>state.user)
const {socket}=useSelector(state=>state.socket)
const {loopData}=useSelector(state=>state.loop)
const [showHeart,setShowHeart]=useState(false)
const [showComment,setShowComment]=useState(false)
const [message,setMessage]=useState("")
const isLiked = Array.isArray(loop.likes) ? loop.likes.includes(userData._id) : Boolean(loop.isLiked)
const likesCount = Number.isFinite(loop.likesCount) ? loop.likesCount : (loop.likes?.length || 0)
const dispatch=useDispatch()
const commentRef=useRef()
const handleTimeUpdate=()=>{
    const video = videoRef.current
    if(video){
        const percent=(video.currentTime / video.duration)*100
        setProgress(percent)
    }
}
const handleLikeOnDoubleClick=()=>{
    setShowHeart(true)
    setTimeout(()=>setShowHeart(false),6000)
    {!isLiked?handleLike():null }
}

const handleClick=()=>{
    if(isPlaying){
        videoRef.current.pause()
        setIsPlaying(false)
    }else{
        videoRef.current.play()
        setIsPlaying(true)
    }
}

const handleLike=async ()=>{
    try {
    const alreadyLiked = isLiked
    const result=await axios({
      method: alreadyLiked ? 'delete' : 'post',
      url: `${serverUrl}/api/loop/like/${loop._id}`,
      withCredentials: true
    })
      const updatedLoop=result.data

      const updatedLoops=loopData.map(p=>p._id==loop._id?updatedLoop:p)
      dispatch(setLoopData(updatedLoops))
      onLoopUpdate?.(updatedLoop)
    } catch (error) {
      console.log(error)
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
    } catch (error) {
      console.log(error)
    }
  }
 

useEffect(()=>{
const handleClickOutside=(event)=>{
if(commentRef.current && !commentRef.current.contains(event.target) ){
    setShowComment(false)
}
}

if(showComment){
    document.addEventListener("mousedown",handleClickOutside)
}else{
    document.removeEventListener("mousedown",handleClickOutside)
}

},[showComment])




    useEffect(() => {
        const videoElement = videoRef.current
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                videoElement?.play()
                setIsPlaying(true)
            } else {
                videoElement?.pause()
                setIsPlaying(false)
            }
        }, { threshold: 0.6 })
        if (videoElement) observer.observe(videoElement)

        return ()=>{
            if (videoElement) observer.unobserve(videoElement)
        }

    }, [])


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
        <div className='relative flex h-full min-h-0 w-full max-w-[480px] items-center justify-center overflow-hidden border-l border-r border-gray-800'>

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



            <video ref={videoRef} autoPlay muted={isMute} loop playsInline src={loop?.media} className='h-full w-full object-contain' onClick={handleClick} onTimeUpdate={handleTimeUpdate} onDoubleClick={handleLikeOnDoubleClick}/>
            <div className='absolute top-[20px] z-[100] right-[20px] ' onClick={()=>setIsMute(prev=>!prev)}>
   {!isMute?<FiVolume2 className='w-[20px] h-[20px] text-white font-semibold'/>:<FiVolumeX className='w-[20px] h-[20px] text-white font-semibold'/>}
            </div>
            <div className='absolute bottom-0  w-full h-[5px] bg-gray-900'>
<div className='h-full w-[200px] bg-white transition-all duration-200 ease-linear' style={{width:`${progress}%`}}>
</div>
            </div>

            <div className='w-full absolute h-[100px] bottom-[calc(10px+env(safe-area-inset-bottom))] p-[10px] flex flex-col gap-[10px]'>
<div className='flex items-center gap-[5px]'>
          <div className='w-[30px] h-[30px] md:w-[40px] md:h-[40px] border-2 border-black rounded-full cursor-pointer overflow-hidden' >
            <img src={loop.author?.profileImage || dp} alt="" className='w-full object-cover' />
          </div>
          <div className='w-[120px] font-semibold truncate text-white '>{loop.author.userName}</div>
       
        <FollowButton targetUserId={loop.author?._id} tailwind={"px-[10px] py-[5px] text-white border-2 text-[14px] rounded-2xl border-white"}/>
         </div>
         <div className='text-white px-[10px]'>
            {loop.caption}
         </div>

         <div className='absolute right-0 flex flex-col gap-[20px] text-white bottom-[calc(150px+env(safe-area-inset-bottom))] justify-center px-[10px] '>
<div className='flex flex-col items-center cursor-pointer'>
    <div onClick={handleLike}>
        {!isLiked && <GoHeart className='w-[25px] cursor-pointer h-[25px]'/>}
                   {isLiked && <GoHeartFill className='w-[25px] cursor-pointer h-[25px] text-red-600' />}
    </div>
    <div >{likesCount}</div>
</div>
<div className='flex flex-col items-center cursor-pointer' onClick={()=>setShowComment(true)}>
    <div><MdOutlineComment className='w-[25px] cursor-pointer h-[25px]'/></div>
    <div>{loop.comments?.length || 0}</div>
</div>

         </div>
            </div>
        </div>
    )
}

export default LoopCard