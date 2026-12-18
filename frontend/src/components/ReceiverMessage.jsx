import React, { useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'

function ReceiverMessage({message}) {
    const {selectedUser}=useSelector(state=>state.message)
    const scroll =useRef()
      useEffect(()=>{
    scroll.current.scrollIntoView({behavior:"smooth"})
        },[message.message,message.image])
  return (
    <div ref={scroll} className='relative flex w-fit max-w-[85%] flex-col gap-[10px] rounded-t-2xl rounded-br-2xl rounded-bl-0 bg-[#1a1f1f] px-[10px] py-[10px]'>
    {message.image &&  <img src={message.image} alt="" className='max-h-[40dvh] max-w-full rounded-2xl object-contain'/>
       }

     {message.message && <div className='break-words text-base text-white'>{message.message}</div>}

     <div className='w-[30px] h-[30px]  rounded-full cursor-pointer overflow-hidden absolute left-[-25px] bottom-[-40px]'>
        <img src={selectedUser.profileImage} alt="" className='w-full object-cover'/>
     </div>
    </div>
  )
}

export default ReceiverMessage
