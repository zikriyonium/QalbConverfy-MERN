import React, { useState } from 'react'
import { IoIosEye } from "react-icons/io";
import { IoIosEyeOff } from "react-icons/io";
import axios from "axios"
import { serverUrl } from '../config';
import { ClipLoader } from '../components/QalbLoader'
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { setUserData } from '../redux/userSlice';
import EmailVerificationForm from '../components/EmailVerificationForm'
function SignUp() {
const [inputClicked,setInputClicked]=useState({
    name:false,
    userName:false,
    email:false,
    password:false
})
const [showPassword,setShowPassword]=useState(false)
const [loading,setLoading]=useState(false)
const [name,setName]=useState("")
const [userName,setUserName]=useState("")
const [err,setErr]=useState("")
const [email,setEmail]=useState("")
const [password,setPassword]=useState("")
const [step,setStep]=useState("details")
const [pendingUser,setPendingUser]=useState(null)
const [emailDelivery,setEmailDelivery]=useState({verification:"failed",welcome:"failed"})
const [ageConfirmed,setAgeConfirmed]=useState(false)
const [termsAccepted,setTermsAccepted]=useState(false)
const [privacyAccepted,setPrivacyAccepted]=useState(false)
const navigate=useNavigate()
const dispatch=useDispatch()
const { search }=useLocation()
const googleStatus = new URLSearchParams(search).get('google')
const googleMessage = googleStatus === 'account-exists'
  ? 'A QalbConverfy account already uses this email. Sign in with it, then connect Google from Settings.'
  : googleStatus
    ? 'Google sign-up could not be completed. Please try again.'
    : ''
const recordConsent=async (user)=>{
  await axios.post(
    `${serverUrl}/api/user/consent`,
    {ageConfirmed:true,termsAccepted:true,privacyAccepted:true},
    {withCredentials:true}
  )
  const acceptedAt=new Date().toISOString()
  return {
    ...user,
    consent:{
      ...user.consent,
      ageConfirmed:true,
      termsAcceptedAt:acceptedAt,
      privacyAcceptedAt:acceptedAt,
      parentalConsentRequired:false,
      parentalConsentStatus:"not-required"
    }
  }
}
const handleSignUp=async ()=>{
  if(!ageConfirmed || !termsAccepted || !privacyAccepted){
    setErr("Confirm your age eligibility and accept the Terms and Privacy Policy to continue.")
    return
  }
  setLoading(true)
  setErr("")

  try {
    const result=await axios.post(`${serverUrl}/api/auth/signup`,{name,userName,email,password},{withCredentials:true})
    setEmailDelivery(result.data.emailDelivery)
    try {
      setPendingUser(await recordConsent(result.data.user))
      setStep("verify")
    } catch (consentError) {
      setPendingUser(result.data.user)
      setErr(consentError.response?.data?.message || "Your account was created, but consent could not be saved. Retry to continue.")
      setStep("consent")
    }
    setLoading(false)
  } catch (error) {
    setErr(error.response?.data?.message || "Unable to create your account")
    setLoading(false)
  }
}

const retryConsent=async ()=>{
  if(!pendingUser) return
  setLoading(true)
  setErr("")
  try {
    setPendingUser(await recordConsent(pendingUser))
    setStep("verify")
  } catch (error) {
    setErr(error.response?.data?.message || "Consent could not be saved. Please retry.")
  } finally {
    setLoading(false)
  }
}

const continueWithoutVerification=()=>{
  if(pendingUser){
    dispatch(setUserData(pendingUser))
    navigate("/")
  }
}


  return (
    <div className='auth-page w-full flex flex-col justify-center items-center px-4 py-8'>
      <div className='auth-card w-full lg:max-w-[980px] h-auto bg-white rounded-[2rem] flex justify-center items-stretch overflow-hidden'>
<div className='auth-form w-full lg:w-[50%] bg-white flex flex-col items-center justify-center gap-[18px]'>

{step === "details" ? <>
<div className='flex gap-3 items-center text-[20px] font-semibold'>
    <img src="/favicon.png" alt="QalbConverfy heart logo" className='w-12 rounded-xl'/>
    <span className='bg-gradient-to-r from-blue-600 via-violet-600 to-fuchsia-600 bg-clip-text font-bold text-transparent'>Join QalbConverfy</span>
</div>
{googleMessage && <p className='w-full rounded-lg bg-amber-50 p-3 text-sm text-amber-800' role='status'>{googleMessage}</p>}

<div className='relative flex items-center justify-start w-full h-[54px] rounded-xl mt-3 border-2 border-slate-200' onClick={()=>setInputClicked({...inputClicked,name:true})}>
    <label htmlFor='name' className={`text-gray-700 absolute left-[20px] p-[5px] bg-white text-[15px] ${inputClicked.name?"top-[-15px]":""}`}> Enter Your Name</label>
        <input type="text" id='name' className='auth-input w-[100%] h-[100%] rounded-xl px-[20px] outline-none border-0' required onChange={(e)=>setName(e.target.value)} value={name}/>

</div>
<div className='relative flex items-center justify-start w-full h-[54px] rounded-xl border-2 border-slate-200' onClick={()=>setInputClicked({...inputClicked,userName:true})}>
    <label htmlFor='userName' className={`text-gray-700 absolute left-[20px] p-[5px] bg-white text-[15px] ${inputClicked.userName?"top-[-15px]":""}`}> Enter Username</label>
        <input type="text" id='userName' className='auth-input w-[100%] h-[100%] rounded-xl px-[20px] outline-none border-0' required onChange={(e)=>setUserName(e.target.value)} value={userName}/>

</div>
<div className='relative flex items-center justify-start w-full h-[54px] rounded-xl border-2 border-slate-200' onClick={()=>setInputClicked({...inputClicked,email:true})}>
    <label htmlFor='email' className={`text-gray-700 absolute left-[20px] p-[5px] bg-white text-[15px] ${inputClicked.email?"top-[-15px]":""}`}> Enter Email</label>
        <input type="email" id='email' className='auth-input w-[100%] h-[100%] rounded-xl px-[20px] outline-none border-0' required onChange={(e)=>setEmail(e.target.value)} value={email}/>

</div>
<div className='relative flex items-center justify-start w-full h-[54px] rounded-xl border-2 border-slate-200' onClick={()=>setInputClicked({...inputClicked,password:true})}>
    <label htmlFor='password' className={`text-gray-700 absolute left-[20px] p-[5px] bg-white text-[15px] ${inputClicked.password?"top-[-15px]":""}`}> Enter password</label>
        <input type={showPassword?"text":"password"} id='password' className='auth-input w-[100%] h-[100%] rounded-xl px-[20px] outline-none border-0' required onChange={(e)=>setPassword(e.target.value)} value={password}/>
        {!showPassword?<IoIosEye className='absolute cursor-pointer right-[20px] w-[25px] h-[25px]' onClick={()=>setShowPassword(true)}/>:<IoIosEyeOff className='absolute cursor-pointer right-[20px] w-[25px] h-[25px]' onClick={()=>setShowPassword(false)}/>}
</div>
{err && <p className='text-red-500'>{err}</p>}

<div className="w-full space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-sm text-slate-700">
  <label className="flex items-start gap-3">
    <input type="checkbox" className="mt-1 h-4 w-4 accent-violet-600" checked={ageConfirmed} onChange={(event)=>setAgeConfirmed(event.target.checked)}/>
    <span>I meet the minimum age required to use QalbConverfy where I live.</span>
  </label>
  <label className="flex items-start gap-3">
    <input type="checkbox" className="mt-1 h-4 w-4 accent-violet-600" checked={termsAccepted} onChange={(event)=>setTermsAccepted(event.target.checked)}/>
    <span>I agree to the <a className="font-semibold text-blue-700 underline" href="/terms" target="_blank" rel="noreferrer">Terms of Service</a>.</span>
  </label>
  <label className="flex items-start gap-3">
    <input type="checkbox" className="mt-1 h-4 w-4 accent-violet-600" checked={privacyAccepted} onChange={(event)=>setPrivacyAccepted(event.target.checked)}/>
    <span>I have read the <a className="font-semibold text-blue-700 underline" href="/pp" target="_blank" rel="noreferrer">Privacy Policy</a>.</span>
  </label>
</div>
<button className='brand-button w-full px-[20px] py-[10px] text-white font-semibold h-[52px] cursor-pointer rounded-xl mt-2 disabled:cursor-not-allowed disabled:opacity-60' onClick={handleSignUp} disabled={loading || !ageConfirmed || !termsAccepted || !privacyAccepted}>{loading?<ClipLoader size={30} color='white'/>:"Create account"}</button>
<a className='w-full rounded-xl border border-slate-300 px-5 py-3 text-center font-semibold text-slate-800 hover:bg-slate-50' href={`${serverUrl}/api/auth/google/start`}>
  Continue with Google
</a>
<p className="w-full text-center text-xs leading-5 text-slate-500">
  Google sign-in uses basic account identity only. YouTube access is separate and optional. Read our{' '}
  <a className="font-medium text-blue-700 underline" href="/pp#google-youtube-data">Privacy Policy</a>
  {' '}and <a className="font-medium text-blue-700 underline" href="/terms">Terms</a>.
</p>
<p className='cursor-pointer text-center text-sm text-gray-600' onClick={()=>navigate("/signin")}>Already have an account? <span className='font-semibold text-blue-700 hover:text-fuchsia-700'>Sign in</span></p>
</> : step === "consent" ? <>
  <div className="w-full rounded-2xl bg-white p-6 text-center shadow-lg">
    <img src="/favicon.png" alt="QalbConverfy heart logo" className="mx-auto mb-4 w-14 rounded-xl"/>
    <h2 className="text-xl font-bold text-slate-900">Finish account setup</h2>
    <p className="mt-2 text-sm leading-6 text-slate-600">Your account was created. We still need to record the Terms and Privacy acceptance before you continue.</p>
    {err && <p className="mt-4 text-sm text-red-600" role="alert">{err}</p>}
    <button className="brand-button mt-5 w-full rounded-xl px-5 py-3 font-semibold text-white disabled:opacity-60" onClick={retryConsent} disabled={loading}>
      {loading ? <ClipLoader size={24} color="white"/> : "Retry consent"}
    </button>
  </div>
</> : <>
<EmailVerificationForm
    email={email}
    emailDelivery={emailDelivery}
    onVerified={()=>{dispatch(setUserData({...pendingUser,emailVerified:true}));navigate("/")}}
    onContinue={continueWithoutVerification}
/>
</>}
</div>
<div className='brand-visual lg:w-[50%] hidden lg:flex justify-center items-center flex-col gap-5 p-10 text-white text-center font-semibold'>

<img src="/favicon.png" alt="QalbConverfy heart logo" className='w-36 rounded-[2rem] shadow-xl shadow-blue-950/50 ring-1 ring-white/15'/>
<span className='bg-gradient-to-r from-cyan-300 via-violet-300 to-fuchsia-300 bg-clip-text text-3xl font-bold text-transparent'>QalbConverfy</span>
<span className='text-xs uppercase tracking-[0.3em] text-slate-400'>By ZEAIPC</span>
<p className='text-lg text-slate-200'>Dil Se Judo</p>
<p className='max-w-xs text-sm font-normal leading-6 text-slate-300'>A brighter place for moments, stories, and conversations.</p>
</div>
      </div>
    </div>
  )
}

export default SignUp
