import React, { useEffect, useState } from 'react'
import api from '../services/api'
import { useNavigate } from 'react-router-dom'

function readCart(){
  try{ return JSON.parse(localStorage.getItem('alreze_cart')||'[]') }catch(e){return[]}
}

export default function ProductList() {
  const [allProducts, setAllProducts] = useState([])
  const [products, setProducts] = useState([])
  const [query, setQuery] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [sort, setSort] = useState('newest')
  const [showFilters, setShowFilters] = useState(false)
  const [loading, setLoading] = useState(true)
  const [quantities, setQuantities] = useState({})
  const [cartItems, setCartItems] = useState(readCart())
  const [showCartModal, setShowCartModal] = useState(false)
  const [modalItem, setModalItem] = useState(null)
  const navigate = useNavigate()

    useEffect(() => {
      api.getProducts().then(list => { 
        setAllProducts(list); 
        setProducts(list);
        setLoading(false);
      }).catch(() => setLoading(false))
  }, [])

    useEffect(()=>{
      // refresh cart items from storage when component mounts
      setCartItems(readCart())
    }, [])

  useEffect(() => {
    // filter locally
    let filtered = allProducts.slice()
    const q = query.trim().toLowerCase()
    if (q) filtered = filtered.filter(p => (p.name||'').toLowerCase().includes(q) || (p.description||'').toLowerCase().includes(q) || (p.sku||'').toLowerCase().includes(q))
    if (minPrice !== '') filtered = filtered.filter(p => Number(p.price) >= Number(minPrice))
    if (maxPrice !== '') filtered = filtered.filter(p => Number(p.price) <= Number(maxPrice))
    if (sort === 'price-asc') filtered.sort((a,b)=>a.price-b.price)
    else if (sort === 'price-desc') filtered.sort((a,b)=>b.price-a.price)
    else filtered.sort((a,b)=> new Date(b.created_at) - new Date(a.created_at))
    setProducts(filtered)
  }, [query, minPrice, maxPrice, sort, allProducts])

  function clearFilters(){ setQuery(''); setMinPrice(''); setMaxPrice(''); setSort('newest') }

  const activeFilterCount = [query, minPrice, maxPrice].filter(Boolean).length + (sort !== 'newest' ? 1 : 0)

    if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading products...</p>
      </div>
    )
  }

  return (
    <div className="product-list-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">Our Products</h2>
          <p className="page-subtitle">Fresh organic products</p>
        </div>
        <div className="results-info">
          <span className="result-count">{products.length} {products.length === 1 ? 'product' : 'products'}</span>
        </div>
      </div>

      {/* Search Bar */}
      <div className="search-container">
        <div className="search-wrapper">
          <svg className="search-icon" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <path d="m21 21-4.35-4.35"></path>
          </svg>
          <input 
            className="search-input" 
            placeholder="Search by name, description, or SKU..." 
            value={query} 
            onChange={e=>setQuery(e.target.value)} 
          />
          {query && (
            <button className="clear-search" onClick={() => setQuery('')} aria-label="Clear search">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          )}
        </div>
        
        <button 
          className={`filter-toggle-btn ${showFilters ? 'active' : ''}`}
          onClick={() => setShowFilters(!showFilters)}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
          </svg>
          Filters
          {activeFilterCount > 0 && <span className="filter-badge">{activeFilterCount}</span>}
        </button>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="filters-panel">
          <div className="filters-row">
            <div className="filter-group">
              <label className="filter-label">Price Range</label>
              <div className="filter-inputs">
                <input 
                  className="price-input" 
                  type="number" 
                  min="0" 
                  step="0.01"
                  placeholder="Min" 
                  value={minPrice} 
                  onChange={e=>setMinPrice(e.target.value)} 
                />
                <span className="price-separator">to</span>
                <input 
                  className="price-input" 
                  type="number" 
                  min="0" 
                  step="0.01"
                  placeholder="Max" 
                  value={maxPrice} 
                  onChange={e=>setMaxPrice(e.target.value)} 
                />
              </div>
            </div>
            
            <div className="filter-group">
              <label className="filter-label">Sort By</label>
              <select className="sort-select" value={sort} onChange={e=>setSort(e.target.value)}>
                <option value="newest">🆕 Newest First</option>
                <option value="price-asc">💰 Price: Low to High</option>
                <option value="price-desc">💎 Price: High to Low</option>
              </select>
            </div>

            {activeFilterCount > 0 && (
              <button className="clear-filters-btn" onClick={clearFilters}>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                </svg>
                Clear All
              </button>
            )}
          </div>
        </div>
      )}

      {/* Active Filter Chips */}
      {activeFilterCount > 0 && (
        <div className="filter-chips">
          {query && (
            <div className="chip">
              Search: "{query}"
              <button onClick={() => setQuery('')} aria-label="Remove filter">×</button>
            </div>
          )}
          {minPrice && (
            <div className="chip">
              Min: ৳{minPrice}
              <button onClick={() => setMinPrice('')} aria-label="Remove filter">×</button>
            </div>
          )}
          {maxPrice && (
            <div className="chip">
                Max: ৳{maxPrice}
              <button onClick={() => setMaxPrice('')} aria-label="Remove filter">×</button>
            </div>
          )}
          {sort !== 'newest' && (
            <div className="chip">
              {sort === 'price-asc' ? 'Price: Low to High' : 'Price: High to Low'}
              <button onClick={() => setSort('newest')} aria-label="Remove filter">×</button>
            </div>
          )}
        </div>
      )}

            {/* Products Grid */}
      {products.length === 0 ? (
        <div className="empty-state">
          <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
          <h3>No products found</h3>
          <p>Try adjusting your filters or search query</p>
          {activeFilterCount > 0 && (
            <button className="btn-primary" onClick={clearFilters}>Clear Filters</button>
          )}
        </div>
      ) : (
        <div className="products-grid">
          {products.map(p => (
          <div className="product-card" key={p.id}>
            <div className="card-image-wrapper">
              {p.image ? (
                <img src={`http://localhost:4000/uploads/${p.image}`} alt={p.name} className="card-img" />
              ) : (
                <div className="card-img-placeholder">
                  <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                    <circle cx="8.5" cy="8.5" r="1.5"></circle>
                    <polyline points="21 15 16 10 5 21"></polyline>
                  </svg>
                </div>
              )}
              {(() => {
                const it = (cartItems || []).find(ci => ci.id === p.id)
                // show badge only when quantity > 1 (hide for single item)
                if (it && (it.quantity || 0) > 1) {
                  return <div className="cart-qty-badge" aria-hidden>{it.quantity}</div>
                }
                return null
              })()}
            </div>
            <div className="card-body">
              <h3 className="card-title">{p.name}</h3>
              <p className="card-desc">{p.description}</p>

                            <div className="card-bottom">
            <div className="price-tag">৳{p.price?.toFixed(2)}</div>
                {p.sku && <div className="sku-badge">SKU: {p.sku}</div>}
                <div className="actions">
                  <input
                    className="qty-input"
                    type="number"
                    min={1}
                    value={quantities[p.id] || 1}
                    onChange={e => setQuantities(prev => ({ ...prev, [p.id]: Math.max(1, parseInt(e.target.value || '1')) }))}
                    aria-label={`Quantity for ${p.name}`}
                  />
                  {(() => {
                    // Always show Add to cart button. Modal will present checkout/view-cart options.
                    return (
                      <>
                        <button className="icon-button" title="Add to cart" aria-label={`Add ${p.name} to cart`} onClick={() => {
                          // add to localStorage cart
                          const raw = localStorage.getItem('alreze_cart') || '[]'
                          let cart = []
                          try { cart = JSON.parse(raw) } catch(e){}
                          const qty = Number(quantities[p.id] || 1)
                          const existing = cart.find(i=>i.id===p.id)
                          if (existing) existing.quantity = (existing.quantity||1) + qty
                          else cart.push({ id: p.id, name: p.name, price: p.price, sku: p.sku, image: p.image, quantity: qty })
                          localStorage.setItem('alreze_cart', JSON.stringify(cart))
                          setCartItems(cart)
                          // if logged in, persist to server
                          const token = localStorage.getItem('admin_token')
                          if (token) { api.saveCart(cart, token).catch(()=>{}) }
                          // show popup with Checkout / View Cart options
                          setModalItem({ product: p, quantity: qty })
                          setShowCartModal(true)
                        }}>
                          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <circle cx="9" cy="21" r="1"></circle>
                            <circle cx="20" cy="21" r="1"></circle>
                            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                          </svg>
                        </button>
                      </>
                    )
                  })()}
                </div>
              </div>
            </div>
          </div>
                ))}
        </div>
      )}
      {/* Cart modal shown immediately after adding an item */}
      {showCartModal && (
        <div className="modal-overlay" onClick={() => setShowCartModal(false)}>
          <div className="modal" role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
            <button className="modal-close" aria-label="Close" onClick={() => setShowCartModal(false)}>×</button>
            <h4>Item added to cart</h4>
            <p><strong>{modalItem?.product?.name}</strong> • Quantity: {modalItem?.quantity}</p>
            <div className="modal-buttons">
              <button className="btn-ghost" onClick={() => { setShowCartModal(false); navigate('/cart') }}>See cart list</button>
              <button className="btn-primary" onClick={() => { setShowCartModal(false); navigate('/cart') }}>Checkout</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
