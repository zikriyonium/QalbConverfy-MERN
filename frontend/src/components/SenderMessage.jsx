import React, { useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'

function SenderMessage({message}) {
    const {userData}=useSelector(state=>state.user)
    const scroll = useRef()
    useEffect(()=>{
scroll.current.scrollIntoView({behavior:"smooth"})
    },[message.message,message.image])

  return (
    <div ref={scroll} className='relative ml-auto flex w-fit max-w-[85%] flex-col gap-[10px] rounded-t-2xl rounded-bl-2xl rounded-br-0 bg-gradient-to-br from-[#9500ff] to-[#ff0095] px-[10px] py-[10px]'>
    {message.image &&  <img src={message.image} alt="" className='max-h-[40dvh] max-w-full rounded-2xl object-contain'/>
       }

     {message.message && <div className='break-words text-base text-white'>{message.message}</div>}

     <div className='w-[30px] h-[30px]  rounded-full cursor-pointer overflow-hidden absolute right-[-25px] bottom-[-40px]'>
        <img src={userData.profileImage} alt="" className='w-full object-cover'/>
     </div>
    </div>
  )
}

export default SenderMessage
