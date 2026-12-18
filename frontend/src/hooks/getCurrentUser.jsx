import axios from 'axios'
import React, { useEffect } from 'react'
import { serverUrl } from '../config'
import { useDispatch } from 'react-redux'
import { setUserData } from '../redux/userSlice'
import { setCurrentUserStory } from '../redux/storySlice'
import { rememberAccount } from '../utils/savedAccounts'

function useCurrentUser() {
    const dispatch=useDispatch()
  useEffect(()=>{
const fetchUser=async ()=>{
    try {
        const result=await axios.get(`${serverUrl}/api/user/current`,{withCredentials:true})
         dispatch(setUserData(result.data))
         dispatch(setCurrentUserStory(result.data.story))
         if (result.data.userName) rememberAccount(result.data.userName)
    } catch (error) {
        console.log(error)
    }
}
fetchUser()
  },[dispatch])
}

export default useCurrentUser
