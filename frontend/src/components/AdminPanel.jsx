import React, { useState, useEffect } from 'react'
import api from '../services/api'

export default function AdminPanel() {
  const token = localStorage.getItem('admin_token') || ''
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [view, setView] = useState('orders') // default to orders view

  // filters for orders
  const [uidSearch, setUidSearch] = useState('')
  const [userSearch, setUserSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  // product editor
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ name: '', description: '', price: 0, sku: '' })
  const [imageFile, setImageFile] = useState(null)
  const [existingImage, setExistingImage] = useState(null)

  useEffect(() => { fetchProducts() }, [])
  useEffect(() => { if (token) fetchOrders() }, [token])

  async function fetchProducts() {
    try {
      const list = await api.getProducts()
      setProducts(list)
    } catch (err) {
      console.error('Failed to load products', err)
    }
  }

  async function fetchOrders(){
    try{
      const list = await api.getOrders(token)
      setOrders(list || [])
    }catch(err){
      console.error('Failed to load orders', err)
    }
  }

  function startCreate(){
    setEditing(null)
    setForm({ name: '', description: '', price: 0, sku: '' })
    setImageFile(null)
    setExistingImage(null)
  }

  function startEdit(p){
    setEditing(p.id)
    setForm({ name: p.name, description: p.description, price: p.price, sku: p.sku })
    setExistingImage(p.image)
    setImageFile(null)
  }

  async function save(e){
    e.preventDefault()
    try{
      if (editing) {
        await api.updateProduct(editing, form, imageFile, token)
      } else {
        await api.createProduct(form, imageFile, token)
      }
      startCreate()
      fetchProducts()
    }catch(err){
      console.error('Save failed', err)
      alert('Save failed')
    }
  }

  async function remove(id){
    if (!confirm('Delete product?')) return
    try{
      await api.deleteProduct(id, token)
      fetchProducts()
    }catch(err){ console.error(err); alert('Delete failed') }
  }

  function logout(){
    localStorage.removeItem('admin_token')
    window.location.reload()
  }

  return (
    <div className="admin-root">
      <header style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:12,borderBottom:'1px solid #eee'}}>
        <h2>Admin Panel</h2>
        <div style={{display:'flex',gap:8,alignItems:'center'}}>
          <button onClick={() => setView('products')}>Products</button>
          <button onClick={() => setView('orders')}>Orders</button>
          <button onClick={logout}>Logout</button>
        </div>
      </header>

      <div style={{display:'flex',height:'calc(100% - 64px)'}}>
        {view === 'products' ? (
          <div style={{display:'flex',gap:16,flex:1,padding:16}}>
            <div style={{flex:2}}>
              <h3>Products</h3>
              <div className="admin-grid">
                {products.map(p => (
                  <div className="product-card" key={p.id}>
                    <img src={`${(import.meta.env.VITE_API_BASE || 'http://localhost:4000')}/uploads/${p.image}`} alt={p.name} style={{width:'100%',height:140,objectFit:'cover'}} />
                    <div style={{padding:8}}>
                      <strong>{p.name}</strong>
                      <div style={{color:'#666',fontSize:13}}>{p.sku}</div>
                      <div style={{marginTop:8}}>৳{Number(p.price).toFixed(2)}</div>
                      <div style={{display:'flex',gap:8,marginTop:8}}>
                        <button onClick={()=>startEdit(p)}>Edit</button>
                        <button onClick={()=>remove(p.id)}>Delete</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="editor" style={{width:360}}>
              <h3>{editing ? 'Edit product' : 'Create product'}</h3>
              <form onSubmit={save} className="form">
                <label>Name <input value={form.name} onChange={e=>setForm({...form, name:e.target.value})} required /></label>
                <label>Description <textarea value={form.description} onChange={e=>setForm({...form, description:e.target.value})} /></label>
                <label>Price <input type="number" step="0.01" value={form.price} onChange={e=>setForm({...form, price: parseFloat(e.target.value||0)})} required /></label>
                <label>SKU <input value={form.sku} onChange={e=>setForm({...form, sku:e.target.value})} /></label>
                <label>Image <input type="file" accept="image/*" onChange={e=>setImageFile(e.target.files[0])} /></label>
                {imageFile ? (
                  <div style={{marginTop:8}}>
                    <strong>Preview:</strong>
                    <div><img src={URL.createObjectURL(imageFile)} alt="preview" style={{width:200,marginTop:6,borderRadius:6}} /></div>
                  </div>
                ) : existingImage ? (
                  <div style={{marginTop:8}}>
                    <strong>Current image:</strong>
                    <div><img src={`${(import.meta.env.VITE_API_BASE || 'http://localhost:4000')}/uploads/${existingImage}`} alt="current" style={{width:200,marginTop:6,borderRadius:6}} /></div>
                  </div>
                ) : null}
                <div style={{marginTop:12,display:'flex',gap:8}}>
                  <button type="submit">Save</button>
                  <button type="button" onClick={() => { setEditing(null); startCreate(); }}>Cancel</button>
                </div>
              </form>
            </div>
          </div>
        ) : (
          <div className="admin-layout" style={{display:'flex',flex:1}}>
            <aside className="admin-sidebar" style={{width:280,padding:12,borderRight:'1px solid #eee'}}>
              <h4>Filters</h4>
              <div className="filter-row" style={{display:'flex',flexDirection:'column',gap:8}}>
                <input placeholder="Search by UID" value={uidSearch} onChange={e=>setUidSearch(e.target.value)} />
                <input placeholder="Search by user id" value={userSearch} onChange={e=>setUserSearch(e.target.value)} />
                <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}>
                  <option value="">All statuses</option>
                  <option value="pending">pending</option>
                  <option value="processing">processing</option>
                  <option value="completed">completed</option>
                  <option value="cancelled">cancelled</option>
                </select>
                <label>From <input type="date" value={fromDate} onChange={e=>setFromDate(e.target.value)} /></label>
                <label>To <input type="date" value={toDate} onChange={e=>setToDate(e.target.value)} /></label>
                <button onClick={()=>{ setUidSearch(''); setUserSearch(''); setStatusFilter(''); setFromDate(''); setToDate(''); }}>Clear</button>
              </div>
              <div style={{marginTop:12}}>
                <strong>Total orders:</strong> {orders.length}
              </div>
            </aside>

            <main className="admin-main" style={{flex:1,padding:12}}>
              <div className="orders-header" style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
                <div className="orders-search">
                  <input placeholder="Quick search UID or user id..." onChange={e=>{ setUidSearch(e.target.value); setUserSearch(e.target.value) }} />
                </div>
                <div>
                  <button onClick={fetchOrders}>Refresh</button>
                </div>
              </div>

              {orders.length === 0 ? <p>No orders yet.</p> : (
                <OrdersList
                  orders={orders}
                  uidSearch={uidSearch}
                  userSearch={userSearch}
                  statusFilter={statusFilter}
                  fromDate={fromDate}
                  toDate={toDate}
                  token={token}
                  onStatusChange={async (id, nv) => { await api.updateOrderStatus(id, nv, token); fetchOrders() }}
                />
              )}
            </main>
          </div>
        )}
      </div>
    </div>
  )
}

function OrdersList({ orders, uidSearch, userSearch, statusFilter, fromDate, toDate, token, onStatusChange }){
  const [page, setPage] = React.useState(1)
  const [pageSize] = React.useState(10)
  const [selected, setSelected] = React.useState(null)
  const [showModal, setShowModal] = React.useState(false)

  const filtered = orders.filter(o=>{
    if (uidSearch && !(o.uid||'').toLowerCase().includes(uidSearch.toLowerCase())) return false
    if (userSearch && !(String(o.user_id||'').includes(userSearch))) return false
    if (statusFilter && o.status !== statusFilter) return false
    if (fromDate) {
      const d = new Date(o.created_at).toISOString().slice(0,10)
      if (d < fromDate) return false
    }
    if (toDate) {
      const d = new Date(o.created_at).toISOString().slice(0,10)
      if (d > toDate) return false
    }
    return true
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const pageItems = filtered.slice((page-1)*pageSize, page*pageSize)

  return (
    <div>
      <div className="orders-table">
        {pageItems.map(o => (
          <div key={o.id} className="order-row">
            <div className="left">
              <div>
                <strong>Order {o.uid || ('#' + o.id)}</strong>
                <div className="meta">User: {o.user_id} • {new Date(o.created_at).toLocaleString()}</div>
              </div>
            </div>
            <div style={{display:'flex',alignItems:'center',gap:12}}>
              <div style={{minWidth:110, textAlign:'right'}}>
                <span className={`status-badge ${o.status||'pending'}`}>{o.status}</span>
              </div>
              <div className="order-actions">
                <select defaultValue={o.status} onChange={async e=>{ const nv = e.target.value; await onStatusChange(o.id, nv) }}>
                  <option value="pending">pending</option>
                  <option value="processing">processing</option>
                  <option value="completed">completed</option>
                  <option value="cancelled">cancelled</option>
                </select>
                <button onClick={()=>{ setSelected(o); setShowModal(true) }}>View</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="page-controls" style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginTop:12}}>
        <div>Page {page} / {totalPages}</div>
        <div style={{display:'flex',gap:8}}>
          <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page<=1}>Prev</button>
          <button onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page>=totalPages}>Next</button>
        </div>
      </div>

      {showModal && selected && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}>
            <button className="modal-close" aria-label="Close" onClick={() => setShowModal(false)}>×</button>
            <h4>Order {selected.uid || ('#' + selected.id)}</h4>
            <div className="order-meta">User: {selected.user_id} • {new Date(selected.created_at).toLocaleString()}</div>
            <div style={{marginTop:8}}>Status: <strong>{selected.status}</strong></div>
            <div className="order-details">
              <h5>Items</h5>
              <ul>
                {JSON.parse(selected.items || '[]').map(it=> (
                  <li key={it.id}>{it.name} — qty: {it.quantity} — ৳{Number(it.lineTotal).toFixed(2)}</li>
                ))}
              </ul>
              <h5>Total: ৳{selected.total?.toFixed(2)}</h5>
            </div>
            <div style={{display:'flex',gap:8,justifyContent:'flex-end',marginTop:12}}>
              <button className="btn-ghost" onClick={() => setShowModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
