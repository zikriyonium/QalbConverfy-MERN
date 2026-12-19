import React from 'react'
import Feed from '../components/Feed'
import RightHome from '../components/RightHome'

function Home() {
  return (
    <div className='w-full flex justify-center items-center lg:pl-[76px]'>
      <Feed/>
      <RightHome/>
    </div>
  )
}

export default Home
