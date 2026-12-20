import axios from 'axios'
import { useEffect } from 'react'
import { serverUrl } from '../config'
import { useDispatch, useSelector } from 'react-redux'
import { setSuggestedUsers } from '../redux/userSlice'

function getSuggestedUsers() {
  const dispatch = useDispatch()
  const { userData } = useSelector((state) => state.user)

  useEffect(() => {
    if (!userData) return
    const fetchUser = async () => {
      try {
        const result = await axios.get(`${serverUrl}/api/user/suggested`, { withCredentials: true })
        dispatch(setSuggestedUsers(Array.isArray(result.data) ? result.data : []))
      } catch (error) {
        console.log(error)
        dispatch(setSuggestedUsers([]))
      }
    }
    fetchUser()
  }, [userData, dispatch])
}

export default getSuggestedUsers
