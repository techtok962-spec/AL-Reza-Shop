const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken');
const { db, run, all, init } = require('./db');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';

app.use(cors());
app.use(bodyParser.json());

// Serve uploaded files
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', express.static(uploadsDir));

// multer setup
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const name = Date.now() + '-' + Math.random().toString(36).slice(2, 8) + ext;
    cb(null, name);
  }
});
const upload = multer({ storage });

// simple auth middleware
function verifyToken(req) {
  const auth = req.headers.authorization;
  if (!auth) return null;
  const parts = auth.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') return null;
  const token = parts[1];
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return null;
  }
}

function requireAdmin(req, res, next) {
  const payload = verifyToken(req);
  if (!payload) return res.status(401).json({ error: 'Missing or invalid token' });
  if (payload.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  req.user = payload;
  next();
}

function requireAuth(req, res, next) {
  const payload = verifyToken(req);
  if (!payload) return res.status(401).json({ error: 'Missing or invalid token' });
  req.user = payload;
  next();
}

// Auth: login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Missing email or password' });
  try {
    const rows = await all('SELECT * FROM users WHERE email = ?', [email]);
    const user = rows[0];
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    const ok = bcrypt.compareSync(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '8h' });
    res.json({ token, email: user.email, role: user.role });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Signup: create a client user
app.post('/api/auth/signup', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Missing email or password' });
  try {
    const exists = await all('SELECT * FROM users WHERE email = ?', [email]);
    if (exists.length) return res.status(400).json({ error: 'Email already registered' });
    const hash = bcrypt.hashSync(password, 10);
    const r = await run('INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)', [email, hash, 'client']);
    const id = r.lastID;
    const token = jwt.sign({ id, email, role: 'client' }, JWT_SECRET, { expiresIn: '8h' });
    res.json({ token, email, role: 'client' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Cart endpoints: get and save cart for authenticated user
app.get('/api/cart', requireAuth, async (req, res) => {
  try {
    const rows = await all('SELECT * FROM carts WHERE user_id = ?', [req.user.id]);
    if (!rows[0]) return res.json({ items: [] });
    const items = JSON.parse(rows[0].items || '[]');
    res.json({ items });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/cart', requireAuth, async (req, res) => {
  try {
    const items = req.body.items || [];
    const s = JSON.stringify(items);
    // upsert using unique user_id
    const existing = await all('SELECT * FROM carts WHERE user_id = ?', [req.user.id]);
    if (existing[0]) {
      await run('UPDATE carts SET items = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?', [s, req.user.id]);
    } else {
      await run('INSERT INTO carts (user_id, items) VALUES (?, ?)', [req.user.id, s]);
    }
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create an order for authenticated user
app.post('/api/orders', requireAuth, async (req, res) => {
  try {
    const items = req.body.items || [];
    if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ error: 'Cart empty' });

    // Build detailed items and compute total from product prices
    const ids = items.map(i => i.id);
    const placeholders = ids.map(()=>'?').join(',') || 'NULL';
    const productRows = await all(`SELECT id, name, price FROM products WHERE id IN (${placeholders})`, ids);
    const priceMap = {};
    for (const p of productRows) priceMap[p.id] = { name: p.name, price: p.price };

    let total = 0;
    const detailed = items.map(i => {
      const info = priceMap[i.id] || { name: i.name || 'Unknown', price: Number(i.price || 0) };
      const qty = Number(i.quantity || 1);
      const lineTotal = (Number(info.price) || 0) * qty;
      total += lineTotal;
      return { id: i.id, name: info.name, price: info.price, quantity: qty, lineTotal };
    });

    // determine delivery charge based on delivery_zone (server-side authoritative)
    // allowed zones: 'dhaka' => 60, 'rest_bd' => 120
    const delivery_zone = req.body.delivery_zone || 'dhaka'
    let delivery_charge = 0
    if (delivery_zone === 'dhaka') delivery_charge = 60
    else if (delivery_zone === 'rest_bd') delivery_charge = 120
    else return res.status(400).json({ error: 'Delivery service is available only within Bangladesh' })

    // payment method
    const payment_method = req.body.payment_method === 'online' ? 'online' : 'cod'

    // address fields
    const address = req.body.address || ''
    const city = req.body.city || ''
    const district = req.body.district || ''
    const division = req.body.division || ''
    const postal_code = req.body.postal_code || ''

    const grandTotal = total + delivery_charge

    // generate a short unique order code (uid)
    const uid = 'ORD-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,7).toUpperCase()

    await run('INSERT INTO orders (user_id, items, total, uid, delivery_charge, delivery_zone, payment_method, payment_status, address, city, district, division, postal_code) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [
      req.user.id,
      JSON.stringify(detailed),
      grandTotal,
      uid,
      delivery_charge,
      delivery_zone,
      payment_method,
      payment_method === 'online' ? 'unpaid' : 'pending',
      address, city, district, division, postal_code
    ]);
    const r = await all('SELECT * FROM orders WHERE uid = ?', [uid]);
    res.status(201).json(r[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Simulate an online payment for an order (development/testing only)
app.post('/api/payments/simulate', requireAuth, async (req, res) => {
  const { order_id } = req.body
  if (!order_id) return res.status(400).json({ error: 'Missing order_id' })
  try{
    const rows = await all('SELECT * FROM orders WHERE id = ?', [order_id])
    if (!rows[0]) return res.status(404).json({ error: 'Order not found' })
    const order = rows[0]
    if (order.payment_method !== 'online') return res.status(400).json({ error: 'Order not set for online payment' })
    // mark paid
    await run('UPDATE orders SET payment_status = ?, status = ? WHERE id = ?', ['paid', 'processing', order_id])
    const updated = await all('SELECT * FROM orders WHERE id = ?', [order_id])
    res.json({ success: true, order: updated[0] })
  }catch(err){ console.error(err); res.status(500).json({ error: 'Server error' }) }
})

// Public: get order by uid (customers can lookup by code). If requester is admin or owner, return full details.
app.get('/api/orders/uid/:uid', async (req, res) => {
  try {
    const uid = req.params.uid
    const rows = await all('SELECT * FROM orders WHERE uid = ?', [uid])
    if (!rows[0]) return res.status(404).json({ error: 'Order not found' })
    const order = rows[0]
    // if requester provides token and is admin or owner, return full
    const payload = verifyToken(req)
    if (payload && (payload.role === 'admin' || payload.id === order.user_id)) {
      return res.json(order)
    }
    // otherwise return a limited view (status, uid, total, created_at)
    return res.json({ id: order.id, uid: order.uid, status: order.status, total: order.total, created_at: order.created_at })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Server error' })
  }
})

// Get current user's orders
app.get('/api/orders/my', requireAuth, async (req, res) => {
  try {
    const rows = await all('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin: list all orders
app.get('/api/orders', requireAdmin, async (req, res) => {
  try {
    const rows = await all('SELECT * FROM orders ORDER BY created_at DESC');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin: update order status
app.patch('/api/orders/:id', requireAdmin, async (req, res) => {
  const id = req.params.id
  const { status } = req.body
  if (!status) return res.status(400).json({ error: 'Missing status' })
  try {
    await run('UPDATE orders SET status = ? WHERE id = ?', [status, id])
    const rows = await all('SELECT * FROM orders WHERE id = ?', [id])
    if (!rows[0]) return res.status(404).json({ error: 'Order not found' })
    res.json(rows[0])
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Server error' })
  }
})

// Products: list
app.get('/api/products', async (req, res) => {
  try {
    const rows = await all('SELECT * FROM products ORDER BY created_at DESC');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Locations: basic Bangladesh divisions and districts (used by frontend address selector)
app.get('/api/locations', async (req, res) => {
  try {
    // Prefer serving a data file if available (backend/data/locations.json)
    const dataPath = path.join(__dirname, 'data', 'locations.json')
    if (fs.existsSync(dataPath)) {
      const raw = fs.readFileSync(dataPath, 'utf8')
      const parsed = JSON.parse(raw)
      return res.json(parsed)
    }

    // Fallback minimal dataset if file not present
    const locations = {
      country: 'Bangladesh',
      divisions: [
        { name: 'Dhaka', districts: ['Dhaka', 'Faridpur', 'Gazipur', 'Gopalganj', 'Kishoreganj', 'Madaripur', 'Manikganj', 'Munshiganj', 'Narayanganj', 'Narsingdi', 'Rajbari', 'Shariatpur', 'Tangail'] },
        { name: 'Chattogram', districts: ['Chattogram', 'Brahmanbaria', 'Chandpur', 'Cumilla', "Cox's Bazar", 'Feni', 'Khagrachhari', 'Lakshmipur', 'Noakhali', 'Rangamati', 'Bandarban'] },
        { name: 'Khulna', districts: ['Khulna', 'Bagerhat', 'Chuadanga', 'Jessore', 'Jhenaidah', 'Kushtia', 'Magura', 'Meherpur', 'Narail', 'Satkhira'] },
        { name: 'Rajshahi', districts: ['Rajshahi', 'Bogra', 'Chapai Nawabganj', 'Joypurhat', 'Naogaon', 'Natore', 'Pabna', 'Sirajganj'] },
        { name: 'Sylhet', districts: ['Sylhet', 'Habiganj', 'Moulvibazar', 'Sunamganj'] },
        { name: 'Barishal', districts: ['Barishal', 'Barguna', 'Bhola', 'Jhalokati', 'Patuakhali', 'Pirojpur'] },
        { name: 'Rangpur', districts: ['Rangpur', 'Dinajpur', 'Kurigram', 'Lalmonirhat', 'Nilphamari', 'Panchagarh', 'Thakurgaon', 'Gaibandha'] },
        { name: 'Mymensingh', districts: ['Mymensingh', 'Jamalpur', 'Netrokona', 'Sherpur'] }
      ]
    }
    res.json(locations)
  } catch (err) {
    console.error('Failed to return locations', err)
    res.status(500).json({ error: 'Server error' })
  }
})

// Products: create (admin)
app.post('/api/products', requireAdmin, upload.single('image'), async (req, res) => {
  const { name, description, price, sku } = req.body;
  const imageFile = req.file;
  if (!name || price == null) return res.status(400).json({ error: 'Missing name or price' });
  try {
    const r = await run('INSERT INTO products (name, description, price, sku, image) VALUES (?, ?, ?, ?, ?)', [name, description || '', price, sku || '', imageFile ? imageFile.filename : null]);
    const id = r.lastID;
    const rows = await all('SELECT * FROM products WHERE id = ?', [id]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Products: update (admin)
app.put('/api/products/:id', requireAdmin, upload.single('image'), async (req, res) => {
  const id = req.params.id;
  const { name, description, price, sku } = req.body;
  const imageFile = req.file;
  try {
    // If a new image was uploaded, store filename; else keep existing
    if (imageFile) {
      // get old image to remove
      const old = await all('SELECT * FROM products WHERE id = ?', [id]);
      if (old[0] && old[0].image) {
        const oldPath = path.join(uploadsDir, old[0].image);
        try { if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath); } catch (e) { console.warn('Could not delete old image', e); }
      }
      await run('UPDATE products SET name = ?, description = ?, price = ?, sku = ?, image = ? WHERE id = ?', [name, description, price, sku, imageFile.filename, id]);
    } else {
      await run('UPDATE products SET name = ?, description = ?, price = ?, sku = ? WHERE id = ?', [name, description, price, sku, id]);
    }
    const rows = await all('SELECT * FROM products WHERE id = ?', [id]);
    if (!rows[0]) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Products: delete (admin)
app.delete('/api/products/:id', requireAdmin, async (req, res) => {
  const id = req.params.id;
  try {
    // remove file if exists
    const rows = await all('SELECT * FROM products WHERE id = ?', [id]);
    if (rows[0] && rows[0].image) {
      const p = path.join(uploadsDir, rows[0].image);
      try { if (fs.existsSync(p)) fs.unlinkSync(p); } catch (e) { console.warn('Could not delete image', e); }
    }
    await run('DELETE FROM products WHERE id = ?', [id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Start server after DB init
init().then(() => {
  app.listen(PORT, () => {
    console.log(`Backend listening on http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('Failed to init DB', err);
});

// if running locally (not serverless), start the server:
if (process.env.NODE_ENV !== 'production') {
  const port = process.env.PORT || 4000;
  app.listen(port, () => console.log('Server listening on', port));
}

// Export the app for serverless wrapper
module.exports = app;
