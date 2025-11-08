const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000'

async function request(path, opts = {}) {
  const res = await fetch(API_BASE + path, opts)
  if (!res.ok) {
    const err = await res.json().catch(()=>({ error: 'Request failed' }))
    throw new Error(err.error || 'Request failed')
  }
  return res.json().catch(()=>null)
}

export default {
  getProducts: () => request('/api/products'),
  login: (email, password) => request('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) }),
  signup: (email, password) => request('/api/auth/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) }),
  getCart: (token) => request('/api/cart', { method: 'GET', headers: { 'Authorization': 'Bearer ' + token } }),
  saveCart: (items, token) => request('/api/cart', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token }, body: JSON.stringify({ items }) }),
  // items: array, extra: { address, city, district, division, postal_code, delivery_zone, payment_method }
  createOrder: (items, extra, token) => request('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token }, body: JSON.stringify(Object.assign({ items }, extra || {})) }),
  getMyOrders: (token) => request('/api/orders/my', { method: 'GET', headers: { 'Authorization': 'Bearer ' + token } }),
  getOrders: (token) => request('/api/orders', { method: 'GET', headers: { 'Authorization': 'Bearer ' + token } }),
  updateOrderStatus: (id, status, token) => request('/api/orders/' + id, { method: 'PATCH', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token }, body: JSON.stringify({ status }) }),
  getOrderByUid: (uid, token) => request('/api/orders/uid/' + encodeURIComponent(uid), token ? { method: 'GET', headers: { 'Authorization': 'Bearer ' + token } } : { method: 'GET' }),
  // create/update support either JSON object or FormData (for image uploads)
  createProduct: (data, token) => {
    const opts = { method: 'POST', headers: {}, body: null }
    if (data instanceof FormData) {
      opts.body = data
      opts.headers['Authorization'] = 'Bearer ' + token
    } else {
      opts.body = JSON.stringify(data)
      opts.headers['Content-Type'] = 'application/json'
      opts.headers['Authorization'] = 'Bearer ' + token
    }
    return request('/api/products', opts)
  },
  updateProduct: (id, data, token) => {
    const opts = { method: 'PUT', headers: {}, body: null }
    if (data instanceof FormData) {
      opts.body = data
      opts.headers['Authorization'] = 'Bearer ' + token
    } else {
      opts.body = JSON.stringify(data)
      opts.headers['Content-Type'] = 'application/json'
      opts.headers['Authorization'] = 'Bearer ' + token
    }
    return request('/api/products/' + id, opts)
  },
  deleteProduct: (id, token) => request('/api/products/' + id, { method: 'DELETE', headers: { 'Authorization': 'Bearer ' + token } }),
  // Simulate online payment (development)
  simulatePayment: (orderId, token) => request('/api/payments/simulate', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token }, body: JSON.stringify({ order_id: orderId }) })
}
