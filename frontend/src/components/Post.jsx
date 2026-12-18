import React, { useEffect, useState } from 'react'
import dp from "../assets/dp.webp"
import VideoPlayer from './VideoPlayer'
import { GoHeart } from "react-icons/go";
import { useDispatch, useSelector } from 'react-redux';
import { GoHeartFill } from "react-icons/go";
import { MdOutlineComment } from "react-icons/md";
import { MdOutlineBookmarkBorder } from "react-icons/md";
import { GoBookmarkFill } from "react-icons/go";
import { IoSendSharp } from "react-icons/io5";
import axios from 'axios';
import { serverUrl } from '../config';
import { setPostData } from '../redux/postSlice';
import { setUserData } from '../redux/userSlice';
import FollowButton from './FollowButton';
import { useNavigate } from 'react-router-dom';
import ReportButton from './ReportButton'
import { FiShare2 } from 'react-icons/fi'
function Post({ post, onPostUpdate }) {
  const { userData } = useSelector(state => state.user)
  const { postData } = useSelector(state => state.post)
  const { socket } = useSelector(state => state.socket)
  const [showComment, setShowComment] = useState(false)
  const [message,setMessage]=useState("")
  const navigate=useNavigate()
  const liked = Array.isArray(post.likes) ? post.likes.includes(userData._id) : Boolean(post.isLiked)
  const likesCount = Number.isFinite(post.likesCount) ? post.likesCount : (post.likes?.length || 0)
  const sharePost = async () => {
    const url = `${window.location.origin}/post/${post._id}`
    if (navigator.share) {
      await navigator.share({ title: 'QalbConverfy', text: post.caption || 'Shared moment', url })
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(url)
    }
  }
const dispatch=useDispatch()
  const handleLike=async ()=>{
    try {
    const alreadyLiked = liked
    const result=await axios({
      method: alreadyLiked ? 'delete' : 'post',
      url: `${serverUrl}/api/post/like/${post._id}`,
      withCredentials: true
    })
      const updatedPost=result.data

      if (Array.isArray(postData) && postData.some((item) => item._id === post._id)) {
        dispatch(setPostData(postData.map((item) => item._id === post._id ? updatedPost : item)))
      }
      onPostUpdate?.(updatedPost)
    } catch (error) {
      console.log(error)
    }
  }

 const handleComment=async ()=>{
    try {
      const result=await axios.post(`${serverUrl}/api/post/comment/${post._id}`,{message},{withCredentials:true})
      const updatedPost=result.data

      if (Array.isArray(postData) && postData.some((item) => item._id === post._id)) {
        dispatch(setPostData(postData.map((item) => item._id === post._id ? updatedPost : item)))
      }
      onPostUpdate?.(updatedPost)
    } catch (error) {
      console.log(error.response)
    }
  }

  const handleSaved=async ()=>{
    try {
      const alreadySaved = userData.saved.includes(post._id)
      const result=await axios({
        method: alreadySaved ? 'delete' : 'post',
        url: `${serverUrl}/api/post/saved/${post._id}`,
        withCredentials: true
      })
      dispatch(setUserData(result.data))
    } catch (error) {
      console.log(error.response)
    }
  }
  
  useEffect(()=>{
    socket?.on("likedPost",(updatedData)=>{
     const updatedPosts=postData.map(p=>p._id==updatedData.postId?{...p,likes:updatedData.likes}:p)
     dispatch(setPostData(updatedPosts))
    })
socket?.on("commentedPost",(updatedData)=>{
     const updatedPosts=postData.map(p=>p._id==updatedData.postId?{...p,comments:updatedData.comments}:p)
     dispatch(setPostData(updatedPosts))
    })

    return ()=>{socket?.off("likedPost")
               socket?.off("CommentedPost")}
  },[socket,postData,dispatch])
  return (
    <div className='w-full max-w-[640px] flex min-w-0 flex-col gap-[10px] bg-white items-center shadow-2xl shadow-[#00000058] rounded-2xl pb-[20px]'>
      <div className='w-full h-[80px] flex justify-between items-center px-[10px]'>
        <div className='flex justify-center items-center md:gap-[20px] gap-[10px]' onClick={()=>navigate(`/profile/${post.author?.userName}`)}>
          <div className='w-[40px] h-[40px] md:w-[60px] md:h-[60px] border-2 border-black rounded-full cursor-pointer overflow-hidden'>
            <img src={post.author?.profileImage || dp} alt="" className='w-full object-cover' />
          </div>
          <div className='w-[150px] font-semibold truncate'>{post.author.userName}</div>
        </div>
       {userData._id!=post.author._id &&  <FollowButton tailwind={'px-[10px] minw-[60px] md:min-w-[100px] py-[5px] h-[30px] md:h-[40px] bg-[black] text-white rounded-2xl text-[14px] md:text-[16px]'} targetUserId={post.author._id}/>}
        {userData._id!=post.author._id && <ReportButton targetType="post" targetId={post._id} />}
       
      </div>
      <div className='w-full px-2 sm:px-4 flex items-center justify-center'>
        {post.mediaType == "image" && <div className='w-full flex items-center justify-center'>
          <img src={post.media} alt={post.altText || ""} className='w-full max-h-[75dvh] rounded-2xl object-contain' />
        </div>}

        {post.mediaType == "video" && <div className='w-full max-w-[560px] flex flex-col items-center justify-center'>
          <VideoPlayer media={post.media} />
        </div>}




      </div>

      <div className='w-full h-[60px] flex justify-between items-center px-[20px] mt-[10px]'>
        <div className='flex justify-center items-center gap-[10px] '>
          <div className='flex justify-center items-center gap-[5px]'>
            {!liked && <GoHeart className='w-[25px] cursor-pointer h-[25px]' onClick={handleLike}/>}
            {liked && <GoHeartFill className='w-[25px] cursor-pointer h-[25px] text-red-600' onClick={handleLike}/>}
            <span >{likesCount}</span>
          </div>
          <div className='flex justify-center items-center gap-[5px]' onClick={()=>setShowComment(prev=>!prev)}>
            <MdOutlineComment className='w-[25px] cursor-pointer h-[25px]' />
            <span>{post.comments.length}</span>
          </div>
        </div>
        <div onClick={handleSaved}>
          {!userData.saved.includes(post?._id) && <MdOutlineBookmarkBorder className='w-[25px] cursor-pointer h-[25px]' />}
          {userData.saved.includes(post?._id) && <GoBookmarkFill className='w-[25px] cursor-pointer h-[25px]' />}
        </div>
        <button type="button" aria-label="Share post" className="ml-3 flex items-center gap-1 text-sm" onClick={sharePost}>
          <FiShare2 className="h-5 w-5" />
          <span>Share</span>
        </button>
      </div>
      {post.caption && <div className='w-full min-w-0 px-4 sm:px-5 gap-2 flex justify-start items-start'>
        <h1 className="shrink-0">{post.author.userName}</h1>
        <div className="min-w-0 break-words">{post.caption}</div>
      </div>}

      {showComment &&
        <div className='w-full  flex flex-col gap-[30px] pb-[20px]'>
          <div className='w-full h-[80px] flex items-center justify-between px-[20px] relative'>
          <div className='w-[40px] h-[40px] md:w-[60px] md:h-[60px] border-2 border-black rounded-full cursor-pointer overflow-hidden'>
            <img src={post.author?.profileImage || dp} alt="" className='w-full object-cover' />
          </div>
          <input type="text" className='px-[10px] border-b-2 border-b-gray-500 w-[90%] outline-none h-[40px]' placeholder='Write comment...' onChange={(e)=>setMessage(e.target.value)} value={message}/>
          <button className='absolute right-[20px] cursor-pointer' onClick={handleComment}><IoSendSharp className='w-[25px] h-[25px]'/></button>
          </div>

          <div className='w-full max-h-[300px] overflow-auto'>
            {post.comments?.map((com,index)=>(
<div key={index} className='w-full px-[20px] py-[20px]  flex items-center gap-[20px] border-b-2 border-b-gray-200'>
   <div className='w-[40px] h-[40px] md:w-[60px] md:h-[60px] border-2 border-black rounded-full cursor-pointer overflow-hidden'>
            <img src={com.author.profileImage || dp} alt="" className='w-full object-cover' />
          </div>
          <div>{com.message}</div>
</div>
            ))}

          </div>

        </div>
      }



    </div>
  )
}

export default Post
