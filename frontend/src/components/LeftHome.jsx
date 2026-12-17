import React, { useState } from 'react'
import { FaRegHeart } from "react-icons/fa6";
import dp from "../assets/dp.webp"
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import { serverUrl } from '../config';
import { setUserData } from '../redux/userSlice';
import OtherUser from './OtherUser';
import Notifications from '../legacy-pages/Notifications';
function LeftHome() {

    const {userData ,suggestedUsers}=useSelector(state=>state.user)
    const [showNotification,setShowNotification]=useState(false)
const dispatch=useDispatch()
const {notificationData}=useSelector(state=>state.user)
    const handleLogOut=async ()=>{
        try {
            await axios.post(`${serverUrl}/api/auth/signout`,{}, {withCredentials:true})
            dispatch(setUserData(null))
        } catch (error) {
            console.log(error)
        }
    }


  return (
    <div className={`w-[25%] hidden lg:block h-[100vh] bg-[#0b1020] border-r border-[#202a44]  ${showNotification?"overflow-hidden":"overflow-auto"}`}>
      <div className='w-full h-[100px] flex items-center justify-between p-[20px]'>
        <div className='flex items-center gap-2'>
          <img src="/favicon.png" alt="QalbConverfy heart logo" className='w-10 rounded-lg'/>
          <span className='text-sm font-bold text-white'>QalbConverfy</span>
        </div>
        <div className='relative z-[100]' onClick={()=>setShowNotification(prev=>!prev)}>
      <FaRegHeart className='text-fuchsia-300 w-[25px] h-[25px]'/>
      {notificationData?.length>0 && notificationData.some((noti)=>noti.isRead===false) && (<div className='w-[10px] h-[10px] bg-blue-600 rounded-full absolute top-0 right-[-5px]'></div>)}
     
        </div>
      </div>

      {!showNotification && <>
<div className='flex items-center w-full justify-between gap-[10px] px-[10px] border-b-2 border-b-gray-900 py-[10px]'>
        <div className='flex items-center gap-[10px]'>
<div className='w-[70px] h-[70px] border-2 border-black rounded-full cursor-pointer overflow-hidden'>
    <img src={userData.profileImage || dp} alt="" className='w-full object-cover'/>
</div>
<div >
    <div className='text-[18px] text-white font-semibold '>{userData.userName}</div>
    <div className='text-[15px] text-gray-400 font-semibold '>{userData.name}</div>
</div>
</div>
<div className='text-blue-500 font-semibold cursor-pointer' onClick={handleLogOut}>Log Out</div>
      </div>

<div className='w-full flex flex-col gap-[20px] p-[20px]'>
    <h1 className='text-[white] text-[19px]'>Suggested Users</h1>
    {suggestedUsers && suggestedUsers.slice(0,3).map((user,index)=>(
        <OtherUser key={index} user={user}/>
    ))}
</div>
      </>}

      {showNotification && <Notifications/>}
      


    </div>
  )
}

export default LeftHome