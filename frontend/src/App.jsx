import React, { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import SignUp from './legacy-pages/SignUp'
import SignIn from './legacy-pages/SignIn'
import ForgotPassword from './legacy-pages/ForgotPassword'
import Home from './legacy-pages/Home'
import { useDispatch, useSelector } from 'react-redux'
import useCurrentUser from './hooks/getCurrentUser'
import getSuggestedUsers from './hooks/getSuggestedUsers'
import Profile from './legacy-pages/Profile'
import EditProfile from './legacy-pages/EditProfile'
import Upload from './legacy-pages/Upload'
import getAllPost from './hooks/getAllPost'
import Loops from './legacy-pages/Loops'
import getAllLoops from './hooks/getAllLoops'
import Story from './legacy-pages/Story'
import getAllStories from './hooks/getAllStories'
import Messages from './legacy-pages/Messages'
import MessageArea from './legacy-pages/MessageArea'
import {io} from "socket.io-client"
import { setOnlineUsers, setSocket } from './redux/socketSlice'
import getFollowingList from './hooks/getFollowingList'
import getPrevChatUsers from './hooks/getPrevChatUsers'
import Search from './legacy-pages/Search'
import getAllNotifications from './hooks/getAllNotifications'
import Notifications from './legacy-pages/Notifications'
import { setNotificationData, setUserData } from './redux/userSlice'
import { serverUrl } from './config'
import EmailVerificationForm from './components/EmailVerificationForm'
import AdminPanel from './components/AdminPanel'
import AccountSafetySettings from './components/AccountSafetySettings'
import Explore from './legacy-pages/Explore'
import ConsentGate from './components/ConsentGate'
import CreatorStudio from './legacy-pages/CreatorStudio'
import Nav from './components/Nav'

const reservedUsernames = new Set([
  'admin', 'api', 'auth', 'feed', 'home', 'messages', 'notifications',
  'profile', 'search', 'settings', 'signin', 'signup', 'story', 'upload',
  'loops', 'explore', 'creator', 'forgot-password', 'terms', 'privacy', 'pp', 'copyright', 'verify-email'
])

function EmailVerificationRoute() {
  const { userData } = useSelector(state => state.user)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  if (userData?.emailVerified !== false) {
    return <Navigate to="/" />
  }

  return (
    <div className="auth-page flex min-h-screen items-center justify-center px-4 py-10">
      <EmailVerificationForm
        onVerified={() => {
          dispatch(setUserData({ ...userData, emailVerified: true }))
          navigate("/")
        }}
        onContinue={() => navigate("/")}
      />
    </div>
  )
}

function SignInRoute() {
  const { userData } = useSelector(state => state.user)
  const { search } = useLocation()
  const returnTo = new URLSearchParams(search).get('returnTo')
  const safeReturnTo = returnTo && /^\/[a-zA-Z0-9._-]{1,30}$/.test(returnTo)
    ? returnTo
    : '/'

  return userData ? <Navigate to={safeReturnTo} replace /> : <SignIn />
}

function UsernameProfileRoute() {
  const { userName } = useParams()
  if (reservedUsernames.has(userName.toLowerCase())) {
    return <Navigate to="/" />
  }
  return <Profile />
}
function ApplicationRoutes() {
   getSuggestedUsers()
   getAllPost()
   getAllLoops()
   getAllStories()
   getFollowingList()
   getPrevChatUsers()
   getAllNotifications()
  const {userData,notificationData}=useSelector(state=>state.user)
   
    const {socket}=useSelector(state=>state.socket)
    const dispatch=useDispatch()
    const hasAcceptedPolicies = Boolean(
      userData?.consent?.ageConfirmed &&
      userData?.consent?.termsAcceptedAt &&
      userData?.consent?.privacyAcceptedAt
    )
 useEffect(()=>{
  if(userData){
    const socketIo=io(serverUrl,{withCredentials:true})
dispatch(setSocket(socketIo))


socketIo.on('getOnlineUsers',(users)=>{
  dispatch(setOnlineUsers(users))
  console.log(users)
})


return ()=>socketIo.close()
  }else{
    if(socket){
      socket.close()
      dispatch(setSocket(null))
    }
  }
 },[userData])

  if (userData && !hasAcceptedPolicies) {
    return <ConsentGate userData={userData} onAccepted={(updatedUser) => dispatch(setUserData(updatedUser))} />
  }

socket?.on("newNotification",(noti)=>{
  dispatch(setNotificationData([...notificationData,noti]))
})

  return (
    <>
    <Routes>
      <Route path='/signup' element={!userData?<SignUp/>:<Navigate to={"/"}/>}/>
       <Route path='/signin' element={<SignInRoute />}/>
        <Route path='/' element={userData?<Home/>:<Navigate to={"/signin"}/>}/>
       <Route path='/forgot-password' element={!userData?<ForgotPassword/>:<Navigate to={"/"}/>}/>
       <Route path='/verify-email' element={userData?<EmailVerificationRoute/>:<Navigate to={"/signin"}/>}/>
       <Route path='/admin' element={userData?<AdminPanel/>:<Navigate to={"/signin"}/>}/>
       <Route path='/account/safety' element={userData?<AccountSafetySettings/>:<Navigate to={"/signin"}/>}/>
       <Route path='/explore' element={userData?<Explore/>:<Navigate to={"/signin"}/>}/>
       <Route path='/creator' element={userData?<CreatorStudio/>:<Navigate to={"/signin"}/>}/>
      <Route path='/profile/:userName' element={<Profile/>}/>
      <Route path='/story/:userName' element={userData?<Story/>:<Navigate to={"/signin"}/>}/>
       <Route path='/upload' element={userData?<Upload/>:<Navigate to={"/signin"}/>}/>
        <Route path='/search' element={<Search/>}/>
          <Route path='/editprofile' element={userData?<EditProfile/>:<Navigate to={"/signin"}/>}/>
            <Route path='/messages' element={userData?<Messages/>:<Navigate to={"/signin"}/>}/>
            <Route path='/messageArea' element={userData?<MessageArea/>:<Navigate to={"/signin"}/>}/>
             <Route path='/notifications' element={userData?<Notifications/>:<Navigate to={"/signin"}/>}/>
          <Route path='/loops' element={userData?<Loops/>:<Navigate to={"/signin"}/>}/>
                 <Route path='/post/:postId' element={userData?<Home/>:<Navigate to={"/signin"}/>}/>
          <Route path='/:userName' element={<UsernameProfileRoute/>}/>
    </Routes>
    {userData && <Nav />}
    </>
  )
}

function App() {
  const { status, retry } = useCurrentUser()

  if (status === 'loading') {
    return (
      <main className="auth-page flex min-h-screen items-center justify-center px-4 py-8">
        <div className="rounded-2xl bg-slate-950/70 px-6 py-5 text-center text-white shadow-xl" role="status">
          <img src="/favicon.png" alt="" className="mx-auto mb-3 h-12 w-12 rounded-xl" />
          <p>Checking your session...</p>
        </div>
      </main>
    )
  }
  if (status === 'error') {
    return (
      <main className="auth-page flex min-h-screen items-center justify-center px-4 py-8">
        <div className="max-w-sm rounded-2xl bg-slate-950/70 px-6 py-5 text-center text-white shadow-xl" role="alert">
          <p>We couldn't verify your session. Check your connection and try again.</p>
          <button type="button" className="brand-button mt-4 rounded-xl px-5 py-3 font-semibold" onClick={retry}>
            Try again
          </button>
        </div>
      </main>
    )
  }

  return <ApplicationRoutes />
}

export default App
