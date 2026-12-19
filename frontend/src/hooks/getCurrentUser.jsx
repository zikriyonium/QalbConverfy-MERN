import axios from 'axios'
import { useEffect, useState } from 'react'
import { serverUrl } from '../config'
import { useDispatch } from 'react-redux'
import { setUserData } from '../redux/userSlice'
import { setCurrentUserStory } from '../redux/storySlice'
import { rememberAccount } from '../utils/savedAccounts'

function useCurrentUser() {
  const dispatch = useDispatch()
  const [status, setStatus] = useState('loading')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let active = true
    const fetchUser = async () => {
      try {
        const result = await axios.get(`${serverUrl}/api/user/current`, { withCredentials: true })
        if (!active) return
        dispatch(setUserData(result.data))
        dispatch(setCurrentUserStory(result.data.story))
        if (result.data.userName) rememberAccount(result.data.userName)
        setStatus('ready')
      } catch (error) {
        if (!active) return
        if (error.response?.status === 401) {
          dispatch(setUserData(null))
          setStatus('ready')
          return
        }
        setStatus('error')
      }
    }

    fetchUser()
    return () => {
      active = false
    }
  }, [dispatch, retryCount])

  return {
    status,
    retry: () => setRetryCount((count) => count + 1)
  }
}

export default useCurrentUser
