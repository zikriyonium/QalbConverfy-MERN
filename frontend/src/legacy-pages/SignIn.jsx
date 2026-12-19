import React, { useEffect, useState } from 'react'
import { IoIosEye } from "react-icons/io";
import { IoIosEyeOff } from "react-icons/io";
import axios from "axios"
import { serverUrl } from '../config';
import { ClipLoader } from '../components/QalbLoader'
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { setUserData } from '../redux/userSlice';
import { startAuthentication } from '@simplewebauthn/browser'
import { readSavedAccounts, rememberAccount } from '../utils/savedAccounts'
function SignIn() {
const [inputClicked,setInputClicked]=useState({
    userName:false,
    password:false
})
const [showPassword,setShowPassword]=useState(false)
const [loading,setLoading]=useState(false)
const [userName,setUserName]=useState("")
const [password,setPassword]=useState("")
const [err,setErr]=useState("")
const [savedAccounts,setSavedAccounts]=useState([])
const [passkeySupported,setPasskeySupported]=useState(false)
const navigate=useNavigate()
const { search }=useLocation()
const dispatch=useDispatch()
useEffect(()=>{
  setSavedAccounts(readSavedAccounts().usernames)
  setPasskeySupported(typeof window!=='undefined' && 'PublicKeyCredential' in window && Boolean(navigator.credentials))
},[])
const googleStatus = new URLSearchParams(search).get('google')
const googleMessages = {
  'account-exists': 'A QalbConverfy account already uses this email. Sign in with your password, then connect Google from Settings.',
  'email-unverified': 'Google did not confirm this email address. Verify it with Google and try again.',
  'state-error': 'Google sign-in expired or could not be verified. Please try again.',
  'not-configured': 'Google sign-in is not configured yet.',
  failed: 'Google sign-in could not be completed. Please try again.',
}
const handleSignIn=async ()=>{
  setLoading(true)
  setErr("")
  try {
    const result=await axios.post(`${serverUrl}/api/auth/signin`,{userName,password},{withCredentials:true})
   dispatch(setUserData(result.data))
   rememberAccount(result.data.userName)
    setLoading(false)
  } catch (error) {
    setLoading(false)
    setErr(error.response?.data?.message)
  }
}

const handlePasskeySignIn=async()=>{
    if(!userName.trim()){
      setErr("Enter or choose your username first.")
      return
    }
    setLoading(true)
    setErr("")
    try{
      const {data:options}=await axios.post(`${serverUrl}/api/auth/passkeys/authentication/options`,{userName:userName.trim()},{withCredentials:true})
      const response=await startAuthentication({optionsJSON:options})
      const result=await axios.post(`${serverUrl}/api/auth/passkeys/authentication/verify`,{userName:userName.trim(),response},{withCredentials:true})
      dispatch(setUserData(result.data))
      rememberAccount(result.data.userName)
    }catch(error){
      setErr(error.response?.data?.message || (error.name==='NotAllowedError' ? "Passkey sign-in was canceled." : "Passkey sign-in failed. Try your password."))
    }finally{
      setLoading(false)
    }
  }


  return (
    <div className='auth-page w-full flex flex-col justify-center items-center px-4 py-8'>
      <div className='auth-card w-full lg:max-w-[980px] h-auto bg-white rounded-[2rem] flex justify-center items-stretch overflow-hidden'>
<div className='auth-form w-full lg:w-[50%] bg-white flex flex-col items-center justify-center gap-[20px]'>

<div className='flex gap-3 items-center text-[20px] font-semibold'>
    <img src="/favicon.png" alt="QalbConverfy heart logo" className='w-12 rounded-xl'/>
    <span className='bg-gradient-to-r from-blue-600 via-violet-600 to-fuchsia-600 bg-clip-text font-bold text-transparent'>QalbConverfy</span>
</div>

<div className='relative flex items-center justify-start w-full h-[54px] rounded-xl border-2 border-slate-200' onClick={()=>setInputClicked({...inputClicked,userName:true})}>
    <label htmlFor='userName' className={`text-gray-700 absolute left-[20px] p-[5px] bg-white text-[15px] ${inputClicked.userName?"top-[-15px]":""}`}> Enter Username</label>
        <input type="text" id='userName' className='auth-input w-[100%] h-[100%] rounded-xl px-[20px] outline-none border-0' required onChange={(e)=>setUserName(e.target.value)} value={userName}/>

</div>
{savedAccounts.length>0 && <label className="w-full text-xs font-medium text-slate-600" htmlFor="saved-account">Use a saved account
  <select id="saved-account" className="auth-input mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-slate-800" value={savedAccounts.includes(userName)?userName:""} onChange={(event)=>setUserName(event.target.value)}>
    <option value="">Choose account or type username</option>
    {savedAccounts.map((account)=><option value={account} key={account}>@{account}</option>)}
  </select>
</label>}

<div className='relative flex items-center justify-start w-full h-[54px] rounded-xl border-2 border-slate-200' onClick={()=>setInputClicked({...inputClicked,password:true})}>
    <label htmlFor='password' className={`text-gray-700 absolute left-[20px] p-[5px] bg-white text-[15px] ${inputClicked.password?"top-[-15px]":""}`}> Enter password</label>
        <input type={showPassword?"text":"password"} id='password' className='auth-input w-[100%] h-[100%] rounded-xl px-[20px] outline-none border-0' required onChange={(e)=>setPassword(e.target.value)} value={password}/>
        {!showPassword?<IoIosEye className='absolute cursor-pointer right-[20px] w-[25px] h-[25px]' onClick={()=>setShowPassword(true)}/>:<IoIosEyeOff className='absolute cursor-pointer right-[20px] w-[25px] h-[25px]' onClick={()=>setShowPassword(false)}/>}

</div>
<div className='w-full text-right text-sm font-medium text-blue-700 cursor-pointer hover:text-fuchsia-700' onClick={()=>navigate("/forgot-password")}>Forgot Password?</div>

{err && <p className='text-red-500'>{err}</p>}
{googleStatus && <p className='w-full rounded-lg bg-amber-50 p-3 text-sm text-amber-800' role='status'>
  {googleMessages[googleStatus] || googleMessages.failed}
</p>}

<button className='brand-button w-full px-[20px] py-[10px] text-white font-semibold h-[52px] cursor-pointer rounded-xl mt-2' onClick={handleSignIn} disabled={loading}>{loading?<ClipLoader size={30} color='white'/>:"Sign In"}</button>
{passkeySupported && <button type="button" className="w-full rounded-xl border border-violet-200 bg-violet-50 px-5 py-3 font-semibold text-violet-800 hover:bg-violet-100 disabled:opacity-60" onClick={handlePasskeySignIn} disabled={loading}>Continue with passkey / device unlock</button>}
<a className='w-full rounded-xl border border-slate-300 px-5 py-3 text-center font-semibold text-slate-800 hover:bg-slate-50' href={`${serverUrl}/api/auth/google/start`}>
  Continue with Google
</a>
<p className="w-full text-center text-xs leading-5 text-slate-500">
  Google sign-in uses basic account identity only. YouTube access is separate and optional. Read our{' '}
  <a className="font-medium text-blue-700 underline" href="/pp#google-youtube-data">Privacy Policy</a>
  {' '}and <a className="font-medium text-blue-700 underline" href="/terms">Terms</a>.
</p>
<p className='cursor-pointer text-center text-sm text-gray-600' onClick={()=>navigate("/signup")}>New to QalbConverfy? <span className='font-semibold text-blue-700 hover:text-fuchsia-700'>Create an account</span></p>
</div>
<div className='brand-visual lg:w-[50%] hidden lg:flex justify-center items-center flex-col gap-5 p-10 text-white text-center font-semibold'>

<img src="/favicon.png" alt="QalbConverfy heart logo" className='w-36 rounded-[2rem] shadow-xl shadow-blue-950/50 ring-1 ring-white/15'/>
<span className='bg-gradient-to-r from-cyan-300 via-violet-300 to-fuchsia-300 bg-clip-text text-3xl font-bold text-transparent'>QalbConverfy</span>
<span className='text-xs uppercase tracking-[0.3em] text-slate-400'>By ZEAIPC</span>
<p className='text-lg text-slate-200'>Dil Se Judo</p>
<p className='max-w-xs text-sm font-normal leading-6 text-slate-300'>Share your moments. Find your people. Stay close to what matters.</p>
</div>
      </div>
    </div>
  )
}

export default SignIn
