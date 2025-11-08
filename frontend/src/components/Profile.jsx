import React, { useEffect, useState } from 'react'
import MyOrders from './MyOrders'

export default function Profile(){
  const [email, setEmail] = useState('')
  const [role, setRole] = useState(localStorage.getItem('user_role') || '')

  useEffect(()=>{
    // no backend user endpoint currently; read from token or localStorage
    const token = localStorage.getItem('admin_token')
    const storedRole = localStorage.getItem('user_role')
    setRole(storedRole || '')
    // try to decode token to get email (simple base64 decode of payload)
    if (token) {
      try{
        const parts = token.split('.')
        if (parts.length === 3) {
          const payload = JSON.parse(atob(parts[1].replace(/-/g,'+').replace(/_/g,'/')))
          setEmail(payload.email || '')
        }
      }catch(e){}
    }
  }, [])

  function logout(){
    localStorage.removeItem('admin_token')
    localStorage.removeItem('user_role')
    try { window.dispatchEvent(new Event('client:logout')) } catch(e){}
    window.location.href = '/'
  }

  return (
    <div>
      <h2>Profile</h2>
      <p><strong>Email:</strong> {email}</p>
      <p><strong>Role:</strong> {role}</p>
      <button onClick={logout}>Logout</button>

      {role === 'client' ? (
        <section style={{marginTop:24}}>
          <h3>Your Orders</h3>
          <MyOrders />
        </section>
      ) : null}
    </div>
  )
}
