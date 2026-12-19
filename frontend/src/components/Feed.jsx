import React from 'react'
import { FaRegHeart } from "react-icons/fa6";
import StoryDp from './StoryDp';
import { useSelector } from 'react-redux';
import { BiMessageAltDetail } from "react-icons/bi";
import Post from './Post';
import ThemeToggle from './ThemeToggle';
import { useNavigate } from 'react-router-dom';
function Feed() {
  const {postData}=useSelector(state=>state.post)
    const {userData,notificationData}=useSelector(state=>state.user)
     const {storyList,currentUserStory}=useSelector(state=>state.story)
     const navigate=useNavigate()
  return (
    <div className='lg:w-[65%] w-full bg-(--q-card) min-h-screen min-h-[100dvh] lg:h-[100dvh] relative lg:overflow-y-auto '>
        <div className='w-full h-[100px] flex items-center justify-between p-[20px] lg:hidden'>
              <div className='flex items-center gap-2'>
                <img src="/favicon.png" alt="QalbConverfy heart logo" className='w-10 rounded-lg'/>
                <span className='text-sm font-bold text-(--q-text)'>QalbConverfy</span>
              </div>
              <div className='flex items-center gap-[10px]'>
              <ThemeToggle />
            <div className='relative' onClick={()=>navigate("/notifications")}>
                 <FaRegHeart className='text-(--q-text) w-[25px] h-[25px]'/>
                 {notificationData?.length>0 && notificationData.some((noti)=>noti.isRead===false) && (<div className='w-[10px] h-[10px] bg-blue-600 rounded-full absolute top-0 right-[-5px]'></div>)}
                
                   </div>
            <BiMessageAltDetail className='text-(--q-text) w-[25px] h-[25px]' onClick={()=>navigate("/messages")}/>
              </div>
            </div>

            {userData?.emailVerified === false && (
              <div role="status" className="mx-auto my-2 flex w-[92%] max-w-2xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 via-indigo-50 to-fuchsia-50 px-5 py-4 text-sm text-slate-800 shadow-lg shadow-blue-950/5">
                <span>Confirm your email to help keep your account secure.</span>
                <button
                  className="rounded-full bg-white px-4 py-2 font-semibold text-indigo-900"
                  onClick={() => navigate("/verify-email")}
                >
                  Verify email
                </button>
              </div>
            )}

            <div className='flex w-full justify-start overflow-x-auto gap-[10px] items-center p-[20px]'>

<StoryDp userName={"Your Story"} ProfileImage={userData.profileImage} story={currentUserStory}/>

{storyList?.map((story,index)=>(
  
<StoryDp userName={story.author.userName} ProfileImage={story.author.profileImage} story={story} key={index}/>
))}





            </div>

<div className='feed-content w-full min-h-[100vh] flex flex-col items-center gap-[20px] p-[10px] pt-[40px] rounded-t-[40px] relative pb-[120px]'>

{postData && postData.map((post,index)=>(
  <Post post={post} key={index}/>
))}

</div>

    </div>
  )
}

export default Feed
