import React, { useEffect, useState } from 'react'
import api from '../services/api'
import { useParams } from 'react-router-dom'

export default function OrderDetails(){
  const { uid } = useParams()
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')

  useEffect(()=>{
    const token = localStorage.getItem('admin_token')
    api.getOrderByUid(uid, token).then(o=> setOrder(o)).catch(err=> setError(err.message || 'Not found'))
  }, [uid])

  if (error) return <div><h2>Order lookup</h2><div style={{color:'red'}}>{error}</div></div>
  if (!order) return <div><h2>Order lookup</h2><p>Loading...</p></div>

  return (
    <div>
      <h2>Order {order.uid || order.id}</h2>
      <div className="meta">Status: <strong>{order.status}</strong></div>
  <div className="meta">Total: ৳{Number(order.total||0).toFixed(2)}</div>
      <div className="meta">Placed: {new Date(order.created_at).toLocaleString()}</div>
      <h3>Items</h3>
      <ul>
        {(order.items ? JSON.parse(order.items || '[]') : (order.items || [])).map(it=> (
          <li key={it.id}>{it.name} — qty: {it.quantity} — ৳{Number(it.lineTotal|| (it.price*it.quantity)).toFixed(2)}</li>
        ))}
      </ul>
    </div>
  )
}
