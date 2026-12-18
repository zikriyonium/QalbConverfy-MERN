import React, { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { MdOutlineKeyboardBackspace } from "react-icons/md";
import { LuImage } from "react-icons/lu";
import { IoMdSend } from "react-icons/io";
import dp from "../assets/dp.webp"
import SenderMessage from '../components/SenderMessage';
import axios from 'axios';
import { serverUrl } from '../config';
import { setMessages } from '../redux/messageSlice';
import ReceiverMessage from '../components/ReceiverMessage';
function MessageArea() {
  const {selectedUser,messages}=useSelector(state=>state.message)
    const {userData}=useSelector(state=>state.user)
       const {socket}=useSelector(state=>state.socket)
  const navigate=useNavigate()
  const [input,setInput]=useState("")
  const dispatch=useDispatch()
  const imageInput=useRef()
  const [frontendImage,setFrontendImage]=useState(null)
   const [backendImage,setBackendImage]=useState(null)
   const [isTyping,setIsTyping]=useState(false)
const handleImage=(e)=>{
const file=e.target.files[0]
setBackendImage(file)
setFrontendImage(URL.createObjectURL(file))

}

const handleSendMessage=async (e)=>{
  e.preventDefault()
  try {
    const formData=new FormData()
    formData.append("message",input)
    if(backendImage){
       formData.append("image",backendImage)
    }
    const result=await axios.post(`${serverUrl}/api/message/send/${selectedUser._id}`,formData,{withCredentials:true})
    dispatch(setMessages([...messages,result.data]))
    setInput("")
    setBackendImage(null)
    setFrontendImage(null)
  } catch (error) {
    console.log(error)
  }
}

const getAllMessages=async ()=>{
  try {
    const result=await axios.get(`${serverUrl}/api/message/getAll/${selectedUser._id}`,{withCredentials:true})
    dispatch(setMessages(result.data))
  } catch (error) {
    console.log(error)
  }
}
useEffect(()=>{
getAllMessages()
},[])

useEffect(()=>{
socket?.on("newMessage",(mess)=>{
  dispatch(setMessages([...messages,mess]))
})
socket?.on("typing", ({ userId }) => {
  if (userId === selectedUser?._id) setIsTyping(true)
})
socket?.on("stopTyping", ({ userId }) => {
  if (userId === selectedUser?._id) setIsTyping(false)
})
return ()=>{
  socket?.off("newMessage")
  socket?.off("typing")
  socket?.off("stopTyping")
}
},[messages,setMessages,selectedUser,socket,dispatch])

  return (
    <div className='relative h-screen h-[100dvh] w-full overflow-hidden bg-black'>
      
      <div className='fixed inset-x-0 top-0 z-[100] flex h-[calc(80px+env(safe-area-inset-top))] items-center gap-3 bg-black px-3 pt-[env(safe-area-inset-top)] sm:px-5'>

<div className='flex h-full shrink-0 items-center'>
  <MdOutlineKeyboardBackspace className='text-white cursor-pointer w-[25px]  h-[25px] ' onClick={() => navigate(`/`)} />
   </div>

<div className='h-10 w-10 shrink-0 border-2 border-black rounded-full cursor-pointer overflow-hidden' onClick={()=>navigate(`/profile/${selectedUser.userName}`)}>
          <img src={selectedUser.profileImage || dp} alt="" className='w-full object-cover'/>
      </div>

      <div className='min-w-0 truncate text-white text-[18px] font-semibold'>
        <div>{selectedUser.userName}</div>
           <div className='text-[14px] text-gray-400'>{isTyping ? 'Typing...' : selectedUser.name}</div>
      </div>
   
      </div>

      <div className='absolute inset-x-0 top-[calc(80px+env(safe-area-inset-top))] bottom-[calc(72px+env(safe-area-inset-bottom))] flex flex-col gap-5 overflow-y-auto bg-black px-3 py-4 sm:px-8'>
{messages && messages?.map((mess,index)=>
  mess.sender==userData._id?<SenderMessage key={mess._id || index} message={mess}/>:<ReceiverMessage key={mess._id || index} message={mess}/>
)}
      </div>

<div className='fixed inset-x-0 bottom-0 z-[100] flex h-[calc(72px+env(safe-area-inset-bottom))] items-center justify-center bg-black px-3 pb-[env(safe-area-inset-bottom)]'>
<form className='relative flex h-14 w-full max-w-[800px] items-center gap-2 rounded-2xl bg-[#131616] px-3 sm:gap-3 sm:px-4' onSubmit={handleSendMessage}>
  {frontendImage && <div className='absolute bottom-[calc(100%+12px)] right-2 h-24 w-24 overflow-hidden rounded-2xl'>
    <img src={frontendImage} alt="" className='h-full object-cover'/>
  </div>}
  
  <input type="file" accept='image/*' hidden ref={imageInput} onChange={handleImage}/>
  <input type="text" placeholder='Message' className='h-full min-w-0 flex-1 bg-transparent px-2 text-base text-white outline-0' onChange={(e)=>{
    setInput(e.target.value)
    socket?.emit('typing', { receiverId: selectedUser._id })
  }} onBlur={()=>socket?.emit('stopTyping', { receiverId: selectedUser._id })} value={input}/>
  <button type="button" aria-label="Attach image" className='grid h-10 w-10 shrink-0 place-items-center text-white' onClick={()=>imageInput.current?.click()}><LuImage className='h-6 w-6'/></button>
  {(input || frontendImage) &&  <button type="submit" aria-label="Send message" className='grid h-10 w-10 shrink-0 place-items-center bg-gradient-to-br from-[#9500ff] to-[#ff0095] text-white'><IoMdSend className='h-5 w-5'/></button>}
 
</form>
</div>


    </div>
  )
}

export default MessageArea
