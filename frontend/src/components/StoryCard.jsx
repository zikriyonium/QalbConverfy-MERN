import React, { useEffect, useState } from 'react'
import dp from "../assets/dp.webp"
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { MdOutlineKeyboardBackspace } from "react-icons/md";
import VideoPlayer from './VideoPlayer';
import { FaEye } from "react-icons/fa6";
function StoryCard({storyData}) {
  const {userData}=useSelector(state=>state.user)
  const [showViewers,setShowViewers]=useState(false)
    const navigate=useNavigate({storyData})
    const [progress,setProgress]=useState(0)

    useEffect(()=>{
     const interval=setInterval(()=>{
       setProgress(prev=>{
        if(prev>=100){
           clearInterval(interval)
           navigate("/")
          return 100
        }  
      return prev+1})
     },150)

     return ()=>clearInterval(interval)
    },[navigate])
  return (
    <div className='relative flex h-full w-full max-w-[500px] flex-col justify-center border-x border-gray-800 pt-[calc(10px+env(safe-area-inset-top))]'>
      
      <div className='absolute top-[calc(20px+env(safe-area-inset-top))] flex items-center gap-[10px] px-[10px]'>
         <MdOutlineKeyboardBackspace className='text-white cursor-pointer w-[25px]  h-[25px] ' onClick={() => navigate(`/`)} />
        <div className='w-[30px] h-[30px] md:w-[40px] md:h-[40px] border-2 border-black rounded-full cursor-pointer overflow-hidden' >
                    <img src={storyData?.author?.profileImage || dp} alt="" className='w-full object-cover' />
                  </div>
                  <div className='w-[120px] font-semibold truncate text-white '>{storyData?.author?.userName}</div>
      </div>

<div className='absolute top-[10px]  w-full h-[5px] bg-gray-900'>
<div className='h-full w-[200px] bg-white transition-all duration-200 ease-linear' style={{width:`${progress}%`}}>
</div>
            </div>
      {!showViewers && <><div className='flex h-[80dvh] w-full items-center justify-center'>
        {storyData?.mediaType == "image" && <div className='flex w-full items-center justify-center px-3'>
          <img src={storyData?.media} alt="" className='max-h-[72dvh] w-full rounded-2xl object-contain' />
        </div>}

        {storyData?.mediaType == "video" && <div className='flex w-full items-center justify-center px-3'>
          <VideoPlayer media={storyData?.media} />
        </div>}
      </div>


{storyData?.author?.userName==userData?.userName &&  <div className='absolute bottom-0 left-0 flex h-[70px] w-full cursor-pointer items-center gap-[10px] pb-[env(safe-area-inset-bottom)] p-2 text-white' onClick={()=>setShowViewers(true)}>
<div className='text-white flex items-center gap-[5px]'><FaEye />{storyData.viewers.length}</div>
 <div className='flex relative'>

                             {storyData?.viewers?.slice(0, 3).map((viewer, index) => (
                               

                                                             <div key={viewer?._id || viewer?.userName || index} className={`w-[30px] h-[30px]  border-2 border-black rounded-full cursor-pointer overflow-hidden ${index>0?`absolute left-[${index*10}px]`:""}`}>
                                    <img src={viewer?.profileImage || dp} alt="" className='w-full object-cover' />
                                </div>
                            ))}

                        </div>

</div>  }</>}

{showViewers && 
<>
<div className='mt-[calc(80px+env(safe-area-inset-top))] flex h-[30%] w-full cursor-pointer items-center justify-center overflow-hidden py-5' onClick={()=>setShowViewers(false)}>
        {storyData?.mediaType == "image" && <div className='h-full   flex  items-center justify-center   '>
          <img src={storyData?.media} alt="" className='h-full rounded-2xl  object-cover' />
        </div>}

        {storyData?.mediaType == "video" && <div className='h-full  flex flex-col items-center justify-center   '>
          <VideoPlayer media={storyData?.media} />
        </div>}
      </div>

      <div className='h-[70%] w-full min-h-0 border-t-2 border-t-gray-800 p-4'>
    <div className='text-white flex items-center gap-[10px]'><FaEye /><span>{storyData?.viewers?.length}</span><span>Viewers</span></div>
     <div className='flex max-h-full w-full flex-col gap-[10px] overflow-auto pt-4'>
{storyData?.viewers?.map((viewer,index)=>(
<div key={viewer?._id || viewer?.userName || index} className='w-full flex items-center   gap-[20px]'>
   <div className='w-[30px] h-[30px] md:w-[40px] md:h-[40px] border-2 border-black rounded-full cursor-pointer overflow-hidden' >
                    <img src={viewer?.profileImage || dp} alt="" className='w-full object-cover' />
                  </div>
                  <div className='w-[120px] font-semibold truncate text-white '>{viewer?.userName}</div>
</div>
))}
  </div>
      </div>
      
  </>}

 
         

    </div>
  )
}

export default StoryCard
