import React, { useEffect, useState } from 'react'
import api from '../services/api'
import { Link } from 'react-router-dom'

export default function MyOrders(){
  const [orders, setOrders] = useState([])
  const [error, setError] = useState('')

  useEffect(()=>{
    const token = localStorage.getItem('admin_token')
    if (!token) { setError('Please log in to view your orders'); return }
    api.getMyOrders(token).then(o=> setOrders(o)).catch(err=> setError(err.message || 'Failed to load'))
  }, [])

  if (error) return <div style={{color:'red'}}>{error}</div>

  return (
    <div>
      <h2>My Orders</h2>
      {orders.length===0 ? <p>You have no orders.</p> : (
        <div>
          {orders.map(o=> (
            <div key={o.id} className="list-item" style={{marginBottom:12}}>
              <div style={{display:'flex',justifyContent:'space-between',width:'100%'}}>
                <div>
                  <strong>Order {o.uid || o.id}</strong>
                  <div className="meta">Placed: {new Date(o.created_at).toLocaleString()}</div>
                </div>
                <div>
                  <strong>{o.status}</strong>
                </div>
              </div>
              <div style={{marginTop:8}}>
                <Link to={`/order/${o.uid}`}>View details</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
