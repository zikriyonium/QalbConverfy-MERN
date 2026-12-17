import axios from 'axios'
import React, { useState } from 'react'
import { ClipLoader } from 'react-spinners'
import { serverUrl } from '../config'
import { useNavigate } from 'react-router-dom'

function ForgotPassword() {
    const navigate=useNavigate()
    const [step,setStep]=useState(1)
    const [inputClicked,setInputClicked]=useState({
        email:false,
        otp:false,
        newPassword:false,
        confirmNewPassword:false
    })
    const [email,setEmail]=useState("")
    const [otp,setOtp]=useState("")
    const [resetToken,setResetToken]=useState("")
    const [err,setErr]=useState("")
      const [newPassword,setNewPassword]=useState("")
          const [confirmNewPassword,setConfirmNewPassword]=useState("")
    const [loading,setLoading]=useState(false)

const handleStep1=async ()=>{
    setLoading(true)
    setErr("")
    try {
        await axios.post(`${serverUrl}/api/auth/sendOtp`,{email},{withCredentials:true})
        setStep(2)
        setLoading(false)
    } catch (error) {
        setLoading(false)
        setErr(error.response?.data?.message || "Unable to send OTP")
    }
}
const handleStep2=async ()=>{
     setLoading(true)
     setErr("")
    try {
        const result=await axios.post(`${serverUrl}/api/auth/verifyOtp`,{email,otp},{withCredentials:true})
        setResetToken(result.data.resetToken)
        setLoading(false)
        setStep(3)
    } catch (error) {
        setLoading(false)
        setErr(error.response?.data?.message || "Invalid or expired OTP")
    }
}
const handleStep3=async ()=>{
    if(newPassword !== confirmNewPassword){
        return setErr("Passwords Do not match")
     }
    setErr("")
    setLoading(true)
    try {


        await axios.post(`${serverUrl}/api/auth/resetPassword`,{resetToken,password:newPassword},{withCredentials:true})
        setLoading(false)
        setStep(4)
    } catch (error) {
        setLoading(false)
        setErr(error.response?.data?.message || "Unable to reset password")
    }
}


  return (
    <div className='auth-page w-full flex flex-col justify-center items-center px-4 py-10'>
    {step==1 && <div className='auth-step-card bg-white rounded-2xl flex justify-center items-center flex-col gap-5'>
<img src="/favicon.png" alt="QalbConverfy heart logo" className='w-14 rounded-xl'/>
<h2 className='bg-gradient-to-r from-blue-600 via-violet-600 to-fuchsia-600 bg-clip-text text-[30px] font-bold text-transparent'>Forgot Password</h2>
<div className='relative flex items-center justify-start w-full h-[54px] rounded-xl border-2 border-slate-200' onClick={()=>setInputClicked({...inputClicked,email:true})}>
    <label htmlFor='email' className={`text-gray-700 absolute left-[20px] p-[5px] bg-white text-[15px] ${inputClicked.email?"top-[-15px]":""}`}> Enter Email</label>
        <input type="email" id='email' className='auth-input w-[100%] h-[100%] rounded-xl px-[20px] outline-none border-0' required onChange={(e)=>setEmail(e.target.value)} value={email}/>

</div>

{err && <p className='text-red-500'>{err}</p>}
<button className='brand-button w-full px-[20px] py-[10px] text-white font-semibold h-[52px] cursor-pointer rounded-xl'  disabled={loading} onClick={handleStep1}>{loading?<ClipLoader size={30} color='white'/>:"Send OTP"}</button>
      </div>}

      {step==2 && <div className='auth-step-card bg-white rounded-2xl flex justify-center items-center flex-col gap-5'>
<img src="/favicon.png" alt="QalbConverfy heart logo" className='w-14 rounded-xl'/>
<h2 className='bg-gradient-to-r from-blue-600 via-violet-600 to-fuchsia-600 bg-clip-text text-[30px] font-bold text-transparent'>Verify your email</h2>
<div className='relative flex items-center justify-start w-full h-[54px] rounded-xl border-2 border-slate-200' onClick={()=>setInputClicked({...inputClicked,otp:true})}>
    <label htmlFor='otp' className={`text-gray-700 absolute left-[20px] p-[5px] bg-white text-[15px] ${inputClicked.otp?"top-[-15px]":""}`}> Enter OTP</label>
        <input type="text" id='otp' className='auth-input w-[100%] h-[100%] rounded-xl px-[20px] outline-none border-0' required onChange={(e)=>setOtp(e.target.value)} value={otp}/>

</div>
{err && <p className='text-red-500'>{err}</p>}
<button className='brand-button w-full px-[20px] py-[10px] text-white font-semibold h-[52px] cursor-pointer rounded-xl'  disabled={loading} onClick={handleStep2}>{loading?<ClipLoader size={30} color='white'/>:"Verify OTP"}</button>
      </div>}

      {step==3 && <div className='auth-step-card bg-white rounded-2xl flex justify-center items-center flex-col gap-5'>
<img src="/favicon.png" alt="QalbConverfy heart logo" className='w-14 rounded-xl'/>
<h2 className='bg-gradient-to-r from-blue-600 via-violet-600 to-fuchsia-600 bg-clip-text text-[30px] font-bold text-transparent'>Choose a new password</h2>
<div className='relative flex items-center justify-start w-full h-[54px] rounded-xl border-2 border-slate-200' onClick={()=>setInputClicked({...inputClicked,newPassword:true})}>
    <label htmlFor='newPassword' className={`text-gray-700 absolute left-[20px] p-[5px] bg-white text-[15px] ${inputClicked.newPassword?"top-[-15px]":""}`}> Enter New Password</label>
        <input type="password" id='newPassword' className='auth-input w-[100%] h-[100%] rounded-xl px-[20px] outline-none border-0' required onChange={(e)=>setNewPassword(e.target.value)} value={newPassword}/>

</div>
<div className='relative flex items-center justify-start w-full h-[54px] rounded-xl border-2 border-slate-200' onClick={()=>setInputClicked({...inputClicked,confirmNewPassword:true})}>
    <label htmlFor='confirmNewPassword' className={`text-gray-700 absolute left-[20px] p-[5px] bg-white text-[15px] ${inputClicked.confirmNewPassword?"top-[-15px]":""}`}> Confirm New Password</label>
        <input type="password" id='confirmNewPassword' className='auth-input w-[100%] h-[100%] rounded-xl px-[20px] outline-none border-0' required onChange={(e)=>setConfirmNewPassword(e.target.value)} value={confirmNewPassword}/>

</div>
{err && <p className='text-red-500'>{err}</p>}
<button className='brand-button w-full px-[20px] py-[10px] text-white font-semibold h-[52px] cursor-pointer rounded-xl'  disabled={loading} onClick={handleStep3}>{loading?<ClipLoader size={30} color='white'/>:"Reset Password"}</button>
      </div>}

      {step==4 && <div className='auth-step-card bg-white rounded-2xl flex justify-center items-center flex-col gap-5'>
        <img src="/favicon.png" alt="QalbConverfy heart logo" className='w-14 rounded-xl'/>
        <h2 className='text-center text-[24px] font-semibold text-slate-900'>Password reset successfully</h2>
        <button className='brand-button w-full px-[20px] py-[10px] text-white font-semibold h-[52px] cursor-pointer rounded-xl' onClick={()=>navigate("/signin")}>Sign In</button>
      </div>}

    </div>
  )
}

export default ForgotPassword
