import React, { useState } from 'react'
import api from '../services/api'
import { useNavigate } from 'react-router-dom'

export default function Login({ isSignup = false }){
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function submit(e){
    e.preventDefault()
    try{
      let res
      if (isSignup) {
        res = await api.signup(email, password)
      } else {
        res = await api.login(email, password)
      }
      localStorage.setItem('admin_token', res.token)
      localStorage.setItem('user_role', res.role)
      // notify app
      try { window.dispatchEvent(new Event(res.role === 'admin' ? 'admin:login' : 'client:login')) } catch(e){}
      if (res.role === 'admin') navigate('/admin')
      else navigate('/cart')
    }catch(err){
      console.error('Auth error:', err)
      // If server returned a descriptive message, show it; otherwise show generic
      setError(err.message || (isSignup ? 'Signup failed' : 'Login failed'))
    }
  }

  return (
    <div>
  <h2>{isSignup ? 'Sign up' : 'Login'}</h2>
      <form onSubmit={submit} className="form">
        <label>Email <input value={email} onChange={e=>setEmail(e.target.value)} /></label>
        <label>Password <input type="password" value={password} onChange={e=>setPassword(e.target.value)} /></label>
        <div style={{color:'red'}}>{error}</div>
        <button type="submit">{isSignup ? 'Sign up' : 'Sign in'}</button>
      </form>
    </div>
  )
}
