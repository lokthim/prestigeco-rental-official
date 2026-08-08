const express = require('express');
const cors    = require('cors');
const db      = require('./db');
const authRoutes = require('./auth');

const app  = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));        // Serve HTML/CSS from /public
app.use('/api/auth', authRoutes);        // Mount auth routes at /api/auth')

// ── HEALTH CHECK ───────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'prestigeco-backend' });
});

// ── GET ALL RENTAL ITEMS ──────────────────────────────
app.get('/api/menu', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM rental_items ORDER BY category, name');
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('Rental items fetch error:', err.message);
    res.status(500).json({ success: false, error: 'Could not load rental items' });
  }
});

// ── GET RENTAL ITEMS BY CATEGORY ────────────────────
app.get('/api/menu/category/:category', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM rental_items WHERE category = ? ORDER BY name',
      [req.params.category]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.listen(PORT, () => console.log(`prestigeco backend running on port ${PORT}`));



// ════════════════════════════════════════════════════
// 🟢 USER SERVICE ZONE  →  services/user-service/
//    Deps: express · mysql2 · bcrypt · jsonwebtoken
//    DB:   MySQL  (users table)
// ════════════════════════════════════════════════════
// app.post('/api/auth/register', ...)
// app.post('/api/auth/login', ...)
// app.get('/api/users/:id', ...)

// ════════════════════════════════════════════════════
// 🔵 RENTAL SERVICE ZONE  →  services/rental-service/
//    Deps: express · mysql2
//    DB:   MySQL  (rental_items table)
// ════════════════════════════════════════════════════
// app.get('/api/menu', ...)
// app.get('/api/menu/:id', ...)
// app.get('/api/menu/category/:cat', ...)

// ════════════════════════════════════════════════════
// 🟣 ORDER SERVICE ZONE  →  services/order-service/
//    Deps: express · mongodb · redis · jsonwebtoken
//    DB:   MongoDB (orders) + Redis (cart)
// ════════════════════════════════════════════════════
// app.get('/api/cart/:userId', ...)
// app.post('/api/cart/:userId/items', ...)
// app.post('/api/orders', ...)
// app.get('/api/orders/user/:userId', ...)