import React, { useEffect, useState } from 'react'
import api from '../services/api'
import { useNavigate } from 'react-router-dom'

function readCart(){
  try{ return JSON.parse(localStorage.getItem('alreze_cart')||'[]') }catch(e){return[]}
}

export default function DeliveryPayment(){
  const navigate = useNavigate()
  const [items, setItems] = useState(readCart())
  const [loading, setLoading] = useState(true)
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('')
  const [district, setDistrict] = useState('')
  const [division, setDivision] = useState('')
  const [postalCode, setPostalCode] = useState('')
  const [deliveryZone, setDeliveryZone] = useState('dhaka')
  const [paymentMethod, setPaymentMethod] = useState('cod')
  const [placing, setPlacing] = useState(false)

  // suggestions / autocomplete state for address input
  const [suggestions, setSuggestions] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [activeSuggestion, setActiveSuggestion] = useState(-1)

  // Preset locations (common selections). Selecting one populates address fields and delivery zone.
  const presets = [
    { id: 'manual', label: 'Enter address manually' },
    { id: 'gulshan', label: 'Gulshan — Dhaka', address: 'Gulshan 1, Road 12', city: 'Dhaka', district: 'Dhaka', division: 'Dhaka', postal_code: '1212', delivery_zone: 'dhaka' },
    { id: 'dhanmondi', label: 'Dhanmondi — Dhaka', address: 'Dhanmondi 32', city: 'Dhaka', district: 'Dhaka', division: 'Dhaka', postal_code: '1209', delivery_zone: 'dhaka' },
    { id: 'mirpur', label: 'Mirpur — Dhaka', address: 'Mirpur 10', city: 'Dhaka', district: 'Dhaka', division: 'Dhaka', postal_code: '1216', delivery_zone: 'dhaka' },
    { id: 'chattogram', label: 'Panchlaish — Chattogram', address: 'Panchlaish', city: 'Chattogram', district: 'Chattogram', division: 'Chattogram', postal_code: '4000', delivery_zone: 'rest_bd' },
    { id: 'khulna', label: 'Khulna City', address: 'Sonadanga', city: 'Khulna', district: 'Khulna', division: 'Khulna', postal_code: '9000', delivery_zone: 'rest_bd' }
  ]

  function handlePresetChange(e){
    const id = e.target.value
    if (!id || id === 'manual'){
      // clear or keep existing for manual entry
      setAddress('')
      setCity('')
      setDistrict('')
      setDivision('')
      setPostalCode('')
      setDeliveryZone('dhaka')
      return
    }
    const p = presets.find(x => x.id === id)
    if (!p) return
    setAddress(p.address || '')
    setCity(p.city || '')
    setDistrict(p.district || '')
    setDivision(p.division || '')
    setPostalCode(p.postal_code || '')
    setDeliveryZone(p.delivery_zone || 'dhaka')
  }

  useEffect(()=>{
    const token = localStorage.getItem('admin_token')
    if (token) {
      api.getCart(token).then(res=>{
        if (res && Array.isArray(res.items)){
          setItems(res.items)
          localStorage.setItem('alreze_cart', JSON.stringify(res.items))
        }
      }).catch(()=>{
        setItems(readCart())
      }).finally(()=>setLoading(false))
    } else {
      setItems(readCart())
      setLoading(false)
    }
  }, [])

  // fetch locations for dropdowns (divisions/districts)
  const [locations, setLocations] = useState(null)
  const [districtOptions, setDistrictOptions] = useState([])
  useEffect(()=>{
    fetch((import.meta.env.VITE_API_BASE || 'http://localhost:4000') + '/api/locations')
      .then(r=>r.json())
      .then(data=>{
        setLocations(data)
        if (data && data.divisions && data.divisions.length) {
          // default district list for initial division
          setDistrictOptions(data.divisions[0].districts || [])
        }
      }).catch(()=>setLocations(null))
  }, [])

  // build a flat list of suggestion candidates from locations + presets
  function buildCandidates(){
    const list = []
    // presets with address if available
    presets.forEach(p => {
      if (p.id !== 'manual') {
        const text = p.address ? `${p.address}, ${p.district || p.city || ''}, ${p.division || ''}`.replace(/,\s*,/g, ',').replace(/(^, |, $)/g,'').trim() : p.label
        list.push({type:'preset', text, data: p})
      }
    })
    if (locations && locations.divisions){
      locations.divisions.forEach(div => {
        const divName = div.name
        (div.districts || []).forEach(d => {
          const text = `${d}, ${divName}`
          list.push({type:'district', text, data: {district: d, division: divName}})
        })
      })
    }
    return list
  }

  function updateSuggestions(query){
    if (!query || query.trim().length < 1){
      setSuggestions([])
      setShowSuggestions(false)
      setActiveSuggestion(-1)
      return
    }
    const q = query.toLowerCase()
    const candidates = buildCandidates()
    const filtered = candidates.filter(c => c.text.toLowerCase().includes(q)).slice(0,8)
    setSuggestions(filtered)
    setShowSuggestions(filtered.length > 0)
    setActiveSuggestion(-1)
  }

  function applySuggestion(s){
    if (!s) return
    if (s.type === 'preset'){
      const p = s.data
      setAddress(p.address || s.text)
      setCity(p.city || p.district || '')
      setDistrict(p.district || '')
      setDivision(p.division || '')
      setPostalCode(p.postal_code || '')
      setDeliveryZone(p.delivery_zone || (p.division==='Dhaka' ? 'dhaka' : 'rest_bd'))
    } else if (s.type === 'district'){
      setAddress('')
      setCity(s.data.district)
      setDistrict(s.data.district)
      setDivision(s.data.division)
      setDeliveryZone(s.data.division === 'Dhaka' ? 'dhaka' : 'rest_bd')
    } else {
      setAddress(s.text)
    }
    setShowSuggestions(false)
    setActiveSuggestion(-1)
  }

  const subtotal = items.reduce((s,i)=> s + (i.price * (i.quantity||1)), 0)
  const deliveryCharge = deliveryZone === 'dhaka' ? 60 : 120
  const grandTotal = subtotal + deliveryCharge

  async function placeOrder(){
    const token = localStorage.getItem('admin_token')
    if (!token) { navigate('/login'); return }
    if (!address || !city || !district) { alert('Please enter address, city and district'); return }
    // ensure delivery zone aligns with division/district selection when locations available
    if (locations) {
      // for simplicity, consider Dhaka division as dhaka zone, others as rest_bd
      setDeliveryZone(division === 'Dhaka' ? 'dhaka' : 'rest_bd')
    }
    setPlacing(true)
    try{
      const extra = { address, city, district, division, postal_code: postalCode, delivery_zone: deliveryZone, payment_method: paymentMethod }
      const order = await api.createOrder(items, extra, token)
      if (paymentMethod === 'online') {
        const pay = await api.simulatePayment(order.id, token)
        alert('Payment successful. Order: ' + (pay.order.uid || pay.order.id))
        localStorage.setItem('alreze_cart', JSON.stringify([]))
        if (token) api.saveCart([], token).catch(()=>{})
        navigate(`/order/${pay.order.uid || pay.order.id}`)
      } else {
        localStorage.setItem('alreze_cart', JSON.stringify([]))
        if (token) api.saveCart([], token).catch(()=>{})
        alert('Order placed (Cash on Delivery). Your order code: ' + (order.uid || order.id))
        navigate(`/order/${order.uid || order.id}`)
      }
    }catch(err){
      console.error('Order failed', err)
      alert('Order failed: ' + (err.message || 'Server error'))
    }finally{ setPlacing(false) }
  }

  if (loading) return <div style={{padding:20}}>Loading...</div>

  return (
    <div className="container">
      <div className="checkout-page">
        <section className="checkout-left">
          <h2>Delivery Details</h2>
          <p className="muted">We currently deliver across Bangladesh. Choose your delivery zone to see the delivery charge.</p>
          <div className="card" style={{padding:16}}>
            <label>Choose location
              <select className="place-select" onChange={handlePresetChange} defaultValue="manual">
                {presets.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </label>

            <label style={{marginTop:8}}>Address
              <input
                className="address-input"
                value={address}
                onChange={e=>{ setAddress(e.target.value); updateSuggestions(e.target.value) }}
                onKeyDown={e=>{
                  if (!showSuggestions) return
                  if (e.key === 'ArrowDown'){
                    e.preventDefault(); setActiveSuggestion(a=> Math.min(a+1, suggestions.length-1))
                  } else if (e.key === 'ArrowUp'){
                    e.preventDefault(); setActiveSuggestion(a=> Math.max(a-1, 0))
                  } else if (e.key === 'Enter'){
                    e.preventDefault(); if (activeSuggestion >=0 && suggestions[activeSuggestion]) applySuggestion(suggestions[activeSuggestion])
                  } else if (e.key === 'Escape'){
                    setShowSuggestions(false); setActiveSuggestion(-1)
                  }
                }}
                onFocus={e=>{ if (address) updateSuggestions(address); }}
                onBlur={()=>{ setTimeout(()=> setShowSuggestions(false), 150) }}
                placeholder="Street, house no, area"
              />

              {showSuggestions && suggestions && suggestions.length>0 && (
                <ul className="suggestions-list" role="listbox">
                  {suggestions.map((s, idx) => (
                    <li
                      key={idx}
                      role="option"
                      aria-selected={activeSuggestion===idx}
                      className={"suggestion-item" + (activeSuggestion===idx ? ' active' : '')}
                      onMouseDown={e=>{ e.preventDefault(); applySuggestion(s) }}
                      onMouseEnter={()=>setActiveSuggestion(idx)}
                    >
                      {s.text}
                    </li>
                  ))}
                </ul>
              )}
            </label>
            <div style={{display:'flex',gap:8,marginTop:8}} className="form-row">
              <label style={{flex:1}}>City
                <input value={city} onChange={e=>setCity(e.target.value)} placeholder="City / Town" />
              </label>
              <label style={{flex:1}}>District
                {locations ? (
                  <select value={district} onChange={e=>setDistrict(e.target.value)} className="place-select" onFocus={()=>{
                    // ensure district options reflect current division
                    const d = locations.divisions.find(div=>div.name === division)
                    setDistrictOptions((d && d.districts) || [])
                  }}>
                    <option value="">Select district</option>
                    {districtOptions.map(d=> <option key={d} value={d}>{d}</option>)}
                  </select>
                ) : (
                  <input value={district} onChange={e=>setDistrict(e.target.value)} placeholder="District" />
                )}
              </label>
            </div>
            <div style={{display:'flex',gap:8,marginTop:8}} className="form-row">
              <label style={{flex:1}}>Division
                {locations ? (
                  <select value={division} onChange={e=>{ setDivision(e.target.value); const d = (locations.divisions.find(div=>div.name===e.target.value) || {}).districts || []; setDistrictOptions(d); setDistrict('') }} className="place-select">
                    {locations.divisions.map(div=> <option key={div.name} value={div.name}>{div.name}</option>)}
                  </select>
                ) : (
                  <input value={division} onChange={e=>setDivision(e.target.value)} placeholder="Division (e.g. Dhaka)" />
                )}
              </label>
              <label style={{width:160}}>Postal Code
                <input value={postalCode} onChange={e=>setPostalCode(e.target.value)} placeholder="Postal code" />
              </label>
            </div>

            <label style={{marginTop:12}}>Delivery Zone
              <select value={deliveryZone} onChange={e=>setDeliveryZone(e.target.value)}>
                <option value="dhaka">Dhaka (৳60)</option>
                <option value="rest_bd">Rest of Bangladesh (৳120)</option>
              </select>
            </label>

            <h3 style={{marginTop:14}}>Payment</h3>
            <div style={{display:'flex',flexDirection:'column',gap:8}}>
              <label style={{display:'flex',gap:8,alignItems:'center'}}><input type="radio" name="pay" checked={paymentMethod==='cod'} onChange={()=>setPaymentMethod('cod')} /> <strong>Cash on Delivery</strong> (Pay when you receive)</label>
              <label style={{display:'flex',gap:8,alignItems:'center'}}><input type="radio" name="pay" checked={paymentMethod==='online'} onChange={()=>setPaymentMethod('online')} /> <strong>Online Payment</strong> (Card / Mobile Banking)</label>
            </div>
          </div>
        </section>

        <aside className="checkout-right">
          <div className="summary-card">
            <h3>Order Summary</h3>
            <div className="summary-list">
              {items.map(it=> (
                <div key={it.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'8px 0',borderBottom:'1px solid #f1f3f2'}}>
                  <div>
                    <div style={{fontWeight:700}}>{it.name}</div>
                    <div className="meta">qty: {it.quantity||1} • ৳{(it.price||0).toFixed(2)}</div>
                  </div>
                  <div style={{fontWeight:700}}>৳{(((it.price||0) * (it.quantity||1))).toFixed(2)}</div>
                </div>
              ))}
            </div>

            <div style={{paddingTop:12}}>
              <div style={{display:'flex',justifyContent:'space-between',marginBottom:6}}><span>Subtotal</span><strong>৳{subtotal.toFixed(2)}</strong></div>
              <div style={{display:'flex',justifyContent:'space-between',marginBottom:6}}><span>Delivery</span><strong>৳{deliveryCharge.toFixed(2)}</strong></div>
              <div style={{display:'flex',justifyContent:'space-between',fontSize:'1.15rem',marginTop:8}}><span>Total</span><strong>৳{grandTotal.toFixed(2)}</strong></div>
            </div>

            <div style={{marginTop:14,display:'flex',gap:8}}>
              <button className="btn-secondary" onClick={()=>navigate('/cart')}>Back to Cart</button>
              <button className="btn" onClick={placeOrder} disabled={placing}>{placing ? 'Processing...' : (paymentMethod==='online' ? 'Pay Online' : 'Place Order (COD)')}</button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
