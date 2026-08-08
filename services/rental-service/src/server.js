const express = require('express');
const mysql   = require('mysql2/promise');
const cors    = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

function validateRating(rating) {
  if (rating === undefined || rating === null) {
    return { valid: false, error: 'Rating is required' };
  }

  if (typeof rating !== 'number' || Number.isNaN(rating)) {
    return { valid: false, error: 'Rating must be a number' };
  }

  if (!Number.isInteger(rating)) {
    return { valid: false, error: 'Rating must be a whole number' };
  }

  if (rating < 1 || rating > 5) {
    return { valid: false, error: 'Rating must be between 1 and 5' };
  }

  return { valid: true };
}

app.get('/health', (req, res) =>
  res.json({ status: 'ok', service: 'rental-service', port: 3002 })
);

const db = mysql.createPool({
  host:     process.env.MYSQL_HOST     || 'db',
  user:     process.env.MYSQL_USER     || 'root',
  password: process.env.MYSQL_PASSWORD || 'password',
  database: process.env.MYSQL_DATABASE || 'prestigeco',
});

// ── GET ALL RENTAL ITEMS ────────────────────────────────
app.get('/api/menu', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM rental_items ORDER BY category, name'
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('Rental items fetch error:', err.message);
    res.status(500).json({ success: false, error: 'Could not load rental items' });
  }
});

// ── GET SINGLE RENTAL ITEM BY ID ────────────────────────
app.get('/api/menu/:id', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM rental_items WHERE id = ?',
      [req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Rental item not found' });
    }
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error('Rental item fetch error:', err.message);
    res.status(500).json({ success: false, error: 'Could not load rental item' });
  }
});

// ── GET RENTAL ITEMS BY CATEGORY ────────────────────────
app.get('/api/menu/category/:cat', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM rental_items WHERE category = ? ORDER BY name',
      [req.params.cat]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('Rental items by category fetch error:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

const PORT = process.env.PORT || 3002;
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () =>
    console.log(`[rental-service] Running on http://localhost:${PORT}`)
  );
}

// ===== EXPORT FOR TESTING (add at bottom of file) =====
// Only exports when Jest sets NODE_ENV=test
// Production server is unaffected
if (process.env.NODE_ENV === 'test') {
  module.exports = { app, validateRating };
}
