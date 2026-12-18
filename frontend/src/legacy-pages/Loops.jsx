import React from 'react'
import { MdOutlineKeyboardBackspace } from "react-icons/md";
import { useNavigate } from 'react-router-dom';
import LoopCard from '../components/LoopCard';
import { useSelector } from 'react-redux';
function Loops() {
    const navigate=useNavigate()
    const {loopData}=useSelector(state=>state.loop)
  return (
      <div className='relative w-full h-screen h-[100dvh] bg-black overflow-hidden'>
         <div className='w-full h-[72px] flex items-center gap-4 px-4 sm:px-6 fixed top-[env(safe-area-inset-top)] left-0 z-[100]'>
                      <MdOutlineKeyboardBackspace className='text-white cursor-pointer w-[25px]  h-[25px] ' onClick={() => navigate(`/`)} />
                      <h1 className='text-white text-[20px] font-semibold'>Loops</h1>
                  </div>
              <div className='h-full overflow-y-auto overscroll-contain snap-y snap-mandatory scrollbar-hide'>
{loopData.map((loop)=>(
      <div className='flex h-screen h-[100dvh] snap-start justify-center' key={loop._id}>
      <LoopCard loop={loop}/>
    </div>
))}
            </div>
                  
    </div>
  )
}

export default Loops
