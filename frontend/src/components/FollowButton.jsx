import axios from 'axios'
import React from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { serverUrl } from '../config'
import { toggleFollow } from '../redux/userSlice'
import { useState } from 'react'

function FollowButton({targetUserId,tailwind,onFollowChange,isPrivate=false,isRequested=false}) {
    const {following}=useSelector(state=>state.user)
    const isFollowing=following.includes(targetUserId)
    const [requested,setRequested]=useState(Boolean(isRequested))
    const dispatch=useDispatch()
    const handleFollow=async ()=>{
        try {
            const isActive = isFollowing || requested
            const result=await axios({
                method: isActive ? 'delete' : 'post',
                url: `${serverUrl}/api/user/follow/${targetUserId}`,
                withCredentials: true
            })
            setRequested(Boolean(result.data.requested))
            if(onFollowChange){
                onFollowChange(result.data)
            }
            if (Boolean(result.data.following) !== isFollowing) {
                dispatch(toggleFollow(targetUserId))
            }
        } catch (error) {
            console.error('Follow action failed', error.response?.data?.message || error.message)
        }
    }
    const label=isFollowing?"Following":requested?"Requested":isPrivate?"Request":"Follow"
  return (
    <button className={tailwind} onClick={handleFollow}>
{label}
    </button>
  )
}

export default FollowButton