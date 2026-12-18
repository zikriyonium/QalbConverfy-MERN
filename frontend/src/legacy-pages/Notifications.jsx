import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { MdOutlineKeyboardBackspace } from "react-icons/md";
import { useDispatch, useSelector } from 'react-redux';
import NotificationCard from '../components/NotificationCard';
import axios from 'axios';
import { serverUrl } from '../config';
import { setNotificationData } from '../redux/userSlice';
function Notifications() {
    const navigate=useNavigate()
    const {notificationData}=useSelector(state=>state.user)
    const ids=notificationData.map((n)=>n._id)
    const dispatch=useDispatch()
    const markAsRead=async ()=>{
        try {
            await axios.post(`${serverUrl}/api/user/markAsRead`,{notificationId:ids},{withCredentials:true})
          await fetchNotifications()
        } catch (error) {
            console.log(error)
        }
    }
const fetchNotifications=async ()=>{
    try {
        const result=await axios.get(`${serverUrl}/api/user/getAllNotifications`,{withCredentials:true})
         dispatch(setNotificationData(result.data))
    } catch (error) {
        console.log(error)
    }
}
    

    useEffect(()=>{
    markAsRead()
   
    },[])
  return (
    <div className='h-screen min-h-[100dvh] w-full overflow-auto bg-black pb-[env(safe-area-inset-bottom)]'>
       <div className='flex h-[calc(80px+env(safe-area-inset-top))] items-center gap-5 px-4 pt-[env(safe-area-inset-top)] lg:hidden sm:px-5'>
                      <MdOutlineKeyboardBackspace className='text-white cursor-pointer w-[25px]  h-[25px] ' onClick={() => navigate(`/`)} />
                      <h1 className='text-white text-[20px] font-semibold'>Notifications</h1>
                  </div>

                  <div className='flex w-full flex-col gap-4 px-3 sm:gap-5 sm:px-5'>
{notificationData?.map((noti,index)=>(
    <NotificationCard noti={noti} key={index}/>
))}
                  </div>
    </div>
  )
}

export default Notifications
