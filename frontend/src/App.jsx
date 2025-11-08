import React, { useEffect, useState } from 'react'
import { Routes, Route, Link, Navigate } from 'react-router-dom'
import ProductList from './components/ProductList'
import AdminPanel from './components/AdminPanel'
import Login from './components/Login'
import Cart from './components/Cart'
import Profile from './components/Profile'
import OrderDetails from './components/OrderDetails'
import MyOrders from './components/MyOrders'
import DeliveryPayment from './components/DeliveryPayment'

export default function App() {
  const [token, setToken] = React.useState(localStorage.getItem('admin_token') || '')
  const [role, setRole] = React.useState(localStorage.getItem('user_role') || '')

  React.useEffect(() => {
    function onAdminLogin() {
      setToken(localStorage.getItem('admin_token') || '')
      setRole(localStorage.getItem('user_role') || '')
    }
    function onAdminLogout() {
      setToken('')
      setRole('')
    }
    function onClientLogin() {
      setToken(localStorage.getItem('admin_token') || '')
      setRole(localStorage.getItem('user_role') || '')
    }
    function onClientLogout() {
      setToken('')
      setRole('')
    }
    window.addEventListener('admin:login', onAdminLogin)
    window.addEventListener('admin:logout', onAdminLogout)
    window.addEventListener('client:login', onClientLogin)
    window.addEventListener('client:logout', onClientLogout)
    return () => {
      window.removeEventListener('admin:login', onAdminLogin)
      window.removeEventListener('admin:logout', onAdminLogout)
      window.removeEventListener('client:login', onClientLogin)
      window.removeEventListener('client:logout', onClientLogout)
    }
  }, [])

  return (
    <div className="container">
      <header>
        <div style={{display:'flex',alignItems:'center',gap:10}}>
          {/* simple inline leaf logo */}
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
            <path d="M12 2C7 2 4 6 4 10c0 4 4 8 8 10 4-2 8-6 8-10 0-4-3-8-8-8z" fill="#37b24d" />
            <path d="M8 10c1.5-2 4-3 6-3" stroke="#fff" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <h1>Al Reza</h1>
        </div>
        <nav>
          <Link to="/">Store</Link>
          {role === 'admin' ? <Link to="/admin">Admin</Link> : null}
          {role === 'client' ? <Link to="/cart">Cart</Link> : null}
          {!token ? (
            <>
              <Link to="/login">Login</Link>
              <Link to="/signup">Sign up</Link>
            </>
          ) : role === 'client' ? <Link to="/profile">Profile</Link> : null}
        </nav>
      </header>

      <main>
        <Routes>
          <Route path="/" element={<ProductList />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Login isSignup />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<DeliveryPayment />} />
          <Route path="/orders" element={<MyOrders />} />
          <Route path="/order/:uid" element={<OrderDetails />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/admin/*" element={token ? <AdminPanel /> : <Navigate to="/" replace />} />
        </Routes>
      </main>

      <footer>
        <small>© Al Reza</small>
      </footer>
    </div>
  )
}
