import React, { useEffect, useState } from 'react'
import api from '../services/api'
import { useNavigate } from 'react-router-dom'

function readCart(){
  try{ return JSON.parse(localStorage.getItem('alreze_cart')||'[]') }catch(e){return[]}
}

export default function Cart(){
  const [items, setItems] = useState(readCart())
  const navigate = useNavigate()

  useEffect(()=>{
    // on mount load either server cart (if logged in) or local
    const token = localStorage.getItem('admin_token')
    if (token) {
      api.getCart(token).then(res=>{
        if (res && Array.isArray(res.items)){
          setItems(res.items)
          localStorage.setItem('alreze_cart', JSON.stringify(res.items))
        }
      }).catch(()=>{
        setItems(readCart())
      })
    } else {
      setItems(readCart())
    }
  }, [])

  useEffect(()=>{
    // listen for login event to sync local cart to server
    function onClientLogin(){
      const token = localStorage.getItem('admin_token')
      if (!token) return
      const local = readCart()
      if (local.length) {
        // save local to server then replace with server version
        api.saveCart(local, token).then(()=> api.getCart(token)).then(res=>{
          if (res && Array.isArray(res.items)){
            setItems(res.items)
            localStorage.setItem('alreze_cart', JSON.stringify(res.items))
          }
        }).catch(()=>{})
      } else {
        // no local items, just load server
        api.getCart(token).then(res=>{
          if (res && Array.isArray(res.items)){
            setItems(res.items)
            localStorage.setItem('alreze_cart', JSON.stringify(res.items))
          }
        }).catch(()=>{})
      }
    }
    window.addEventListener('client:login', onClientLogin)
    return ()=> window.removeEventListener('client:login', onClientLogin)
  }, [])

  function saveCart(updated){
    localStorage.setItem('alreze_cart', JSON.stringify(updated))
    setItems(updated)
    const token = localStorage.getItem('admin_token')
    if (token) {
      api.saveCart(updated, token).catch(()=>{})
    }
  }

  function removeItem(id){
    const updated = items.filter(i=>i.id !== id)
    saveCart(updated)
  }

  function changeQty(id, qty){
    const updated = items.map(i=> i.id===id?{...i, quantity: qty}:i)
    saveCart(updated)
  }

  const total = items.reduce((s,i)=> s + (i.price * (i.quantity||1)), 0)
  const [showCheckout, setShowCheckout] = useState(false)
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('')
  const [district, setDistrict] = useState('')
  const [division, setDivision] = useState('')
  const [postalCode, setPostalCode] = useState('')
  const [deliveryZone, setDeliveryZone] = useState('dhaka') // dhaka | rest_bd
  const [paymentMethod, setPaymentMethod] = useState('cod') // cod | online
  const [placing, setPlacing] = useState(false)

  // client-side mapping (server authoritative): dhaka => 60, rest_bd => 120
  const deliveryCharge = deliveryZone === 'dhaka' ? 60 : 120
  const grandTotal = total + deliveryCharge

  async function placeOrder(){
    const token = localStorage.getItem('admin_token')
    if (!token) { navigate('/login'); return }
    if (!address || !city || !district) { alert('Please enter address, city and district'); return }
    if (division && division.toLowerCase && division.toLowerCase().includes('outside')) { alert('Delivery is available only within Bangladesh'); return }
    setPlacing(true)
    try{
      const extra = { address, city, district, division, postal_code: postalCode, delivery_zone: deliveryZone, payment_method: paymentMethod }
      const order = await api.createOrder(items, extra, token)
      // On COD: mark as placed. On online: simulate payment flow
      if (paymentMethod === 'online') {
        // simulate payment (development)
        try{
          const pay = await api.simulatePayment(order.id, token)
          alert('Payment successful. Order: ' + (pay.order.uid || pay.order.id))
          saveCart([])
          if (token) api.saveCart([], token).catch(()=>{})
          navigate(`/order/${pay.order.uid || pay.order.id}`)
        }catch(pe){
          console.error('Payment failed', pe)
          alert('Payment failed: ' + (pe.message || 'Payment error'))
        }
      } else {
        // COD flow
        saveCart([])
        if (token) api.saveCart([], token).catch(()=>{})
        alert('Order placed (Cash on Delivery). Your order code: ' + (order.uid || order.id))
        navigate(`/order/${order.uid || order.id}`)
      }
    }catch(err){
      console.error('Order failed', err)
      alert('Order failed: ' + (err.message || 'Server error'))
    }finally{ setPlacing(false) }
  }

  return (
    <div className="cart-container">
      <h2>Your Cart</h2>
      {items.length===0 ? <p>Your cart is empty.</p> : (
        <div>
          <div className="cart-list">
            {items.map(i=> (
              <div key={i.id} className="cart-item">
                <div className="cart-item-left">
                  {i.image ? <img src={`http://localhost:4000/uploads/${i.image}`} alt={i.name} /> : null}
                  <div>
                    <strong>{i.name}</strong>
                    <div className="meta">৳{i.price?.toFixed(2)} • SKU: {i.sku}</div>
                  </div>
                </div>
                <div className="cart-item-right">
                  <input className="qty-input" type="number" value={i.quantity||1} min={1} onChange={e=>changeQty(i.id, parseInt(e.target.value||1))} />
                  <button className="btn-ghost" onClick={()=>removeItem(i.id)}>Remove</button>
                </div>
              </div>
            ))}
          </div>

          <div style={{marginTop:12}}>
            <div className="cart-total">Subtotal: ৳{total.toFixed(2)}</div>
            <div className="cart-total">Delivery: ৳{deliveryCharge.toFixed(2)}</div>
            <div className="cart-total" style={{fontSize: '1.15rem', marginTop:6}}>Grand total: ৳{grandTotal.toFixed(2)}</div>
          </div>

          <div className="checkout-btn" style={{marginTop:12}}>
            <button className="btn-primary" onClick={() => navigate('/checkout')}>Checkout</button>
          </div>
        </div>
      )}
    </div>
  )
}
