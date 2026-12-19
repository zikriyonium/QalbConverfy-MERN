import React, { useEffect, useState } from 'react'
import { MdOutlineKeyboardBackspace } from "react-icons/md";
import { useNavigate, useSearchParams } from 'react-router-dom';
import LoopCard from '../components/LoopCard';
import { useSelector } from 'react-redux';
function Loops() {
    const navigate=useNavigate()
    const [searchParams]=useSearchParams()
    const {loopData=[]}=useSelector(state=>state.loop)
    const [muted,setMuted]=useState(true)
    const [playbackRate,setPlaybackRate]=useState(1)
    const requestedLoop=searchParams.get('loop')
    const visibleLoops=requestedLoop ? loopData.filter((loop)=>String(loop._id)===requestedLoop) : loopData

    useEffect(()=>{
      try{
        const savedMute=window.localStorage.getItem('qalbconverfy:loops-muted')
        const savedRate=Number(window.localStorage.getItem('qalbconverfy:loops-speed'))
        if(savedMute!==null) setMuted(savedMute!=='false')
        if([1,2,3].includes(savedRate)) setPlaybackRate(savedRate)
      }catch{
        setMuted(true)
        setPlaybackRate(1)
      }
    },[])

    const updateMuted=(nextMuted)=>{
      setMuted(nextMuted)
      try{window.localStorage.setItem('qalbconverfy:loops-muted',String(nextMuted))}catch(error){console.warn("Could not save Loops mute preference",error)}
    }

    const updatePlaybackRate=(nextRate)=>{
      setPlaybackRate(nextRate)
      try{window.localStorage.setItem('qalbconverfy:loops-speed',String(nextRate))}catch(error){console.warn("Could not save Loops playback preference",error)}
    }
  return (
      <div className='relative w-full h-screen h-[100dvh] bg-black overflow-hidden lg:pl-14'>
         <div className='w-full h-[72px] flex items-center gap-4 px-4 sm:px-6 fixed top-[env(safe-area-inset-top)] left-0 z-[100]'>
                      <MdOutlineKeyboardBackspace className='text-white cursor-pointer w-[25px]  h-[25px] ' onClick={() => navigate(`/`)} />
                      <h1 className='text-white text-[20px] font-semibold'>Loops</h1>
                  </div>
              <div className='h-full overflow-y-auto overscroll-contain snap-y snap-mandatory scrollbar-hide'>
{visibleLoops.map((loop)=>(
      <div className='flex h-screen h-[100dvh] snap-start justify-center' key={loop._id}>
      <LoopCard loop={loop} muted={muted} onMutedChange={updateMuted} playbackRate={playbackRate} onPlaybackRateChange={updatePlaybackRate}/>
    </div>
))}
{visibleLoops.length===0 && <div className="flex h-full items-center justify-center px-6 text-center text-sm text-slate-300">{requestedLoop ? "This Loop isn't available." : "No Loops to show yet."}</div>}
            </div>
                  
    </div>
  )
}

export default Loops
