import { useState } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'
import { Route, Routes , useLocation } from 'react-router-dom'
import Login from './Pages/Login'
import SignUp from './Pages/SignUp'
import Home from './Pages/Home'
import PostAd from './Pages/PostAd'
import ProtectedRoute from './components/ProtectedRoute'
import Search from './Pages/Search'
import AdDetails from './components/AdDetails'
import Chat from './Pages/Chat'
import Wishlist from './Pages/Wishlist'
import Admin from './Pages/Admin'
import Footer from './components/Footer'
import Subscription from './Pages/Subscription'
import Profile from './Pages/Profile'
import MyAds from './Pages/MyAds'

function App() {

  const { pathname } = useLocation();
  const isAdminPage = pathname.startsWith('/admin')

  return (
    

    <div className="flex min-h-screen flex-col bg-white text-neutral-900">
      <div className="flex-1">

     <Routes>
      

      {/* only people who are not logged in  */}
      <Route element={<ProtectedRoute guestOnly />}>
      <Route index element={<SignUp />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<SignUp />} />
      </Route>

{/* Public user pages (guests & regular users only — admins redirected to /admin) */}
          <Route element={<ProtectedRoute userOnly requireAuth={false} />}>
            <Route path="/home" element={<Home />} />
            <Route path="/search" element={<Search />} />
            <Route path="/ads/:id" element={<AdDetails />} />
          </Route>

          {/* Logged-in regular users only */}
          <Route element={<ProtectedRoute userOnly />}>
            <Route path="/post-ad" element={<PostAd />} />
            <Route path="/chat" element={<Chat />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/subscription" element={<Subscription />} />
            <Route path='/profile' element={<Profile/>} />
            <Route path='/my-ads' element={<MyAds/>} />
          </Route>

          {/* Admin / Moderator only */}
          <Route element={<ProtectedRoute role="admin" />}>
            <Route path="/admin" element={<Admin />} />
          </Route>
        </Routes>
      </div>

      {!isAdminPage && <Footer />}
    </div>
    
  )
}

export default App
