import React from 'react'
import { GoHomeFill } from "react-icons/go";
import { FiSearch } from "react-icons/fi";
import { RxVideo } from "react-icons/rx";
import { FiPlusSquare } from "react-icons/fi";
import dp from "../assets/dp.webp"
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

function Nav() {
  const navigate=useNavigate()
  const {userData}=useSelector(state=>state.user)
  return (
    <div className='brand-nav w-[90%] lg:w-[40%] h-[72px] flex justify-around items-center fixed bottom-[20px] rounded-full z-[100]'>
      <div onClick={()=>navigate("/")}><GoHomeFill className='text-white hover:text-cyan-300 cursor-pointer w-[25px] h-[25px]'/></div>
     <div onClick={()=>navigate("/search")}><FiSearch className='text-white hover:text-cyan-300 cursor-pointer w-[25px] h-[25px]'/></div>
     <div onClick={()=>navigate("/upload")}><FiPlusSquare className='text-white hover:text-fuchsia-300 cursor-pointer w-[25px] h-[25px]'/></div>
     <div onClick={()=>navigate("/loops")}><RxVideo className='text-white hover:text-fuchsia-300 cursor-pointer w-[28px] h-[28px]'/></div>
     <div className='w-[42px] h-[42px] border-2 border-violet-400 rounded-full cursor-pointer overflow-hidden shadow-md shadow-violet-500/30' onClick={()=>navigate(`/profile/${userData.userName}`)}>
         <img src={userData.profileImage || dp} alt="" className='w-full object-cover'/>
     </div>
    </div>
  )
}

export default Nav
