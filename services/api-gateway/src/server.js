const express      = require('express');
const cors         = require('cors');
const jwt          = require('jsonwebtoken');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
app.use(cors());

// ── Service URLs (Docker Compose DNS names) ────────────
const SERVICES = {
  user:   process.env.USER_SERVICE_URL    || 'http://user-service:3004',
  rental: process.env.RENTAL_SERVICE_URL  || 'http://rental-service:3002',
  order:  process.env.ORDER_SERVICE_URL   || 'http://order-service:3003',
};

// ── Health check for the gateway itself ────────────────
app.get('/health', (req, res) =>
  res.json({ status: 'ok', service: 'api-gateway', port: 8000, routes: SERVICES })
);

// ── JWT Authentication Middleware ──────────────────────
const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret';

function requireAuth(req, res, next) {
  const header = req.headers['authorization'];
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Missing or malformed Authorization header',
      hint:  'Send: Authorization: Bearer <your_token>'
    });
  }
  const token = header.slice(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;   // downstream services can read this header
    req.headers['x-user-id']    = decoded.id;
    req.headers['x-user-email'] = decoded.email;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// ── Proxy factory helper ───────────────────────────────
function proxy(target) {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathRewrite: (path, req) => req.originalUrl, // Preserves full path so downstream services receive /api/...
    fixReqeustBody: true,
    on: {
      error: (err, req, res) => {
        res.status(503).json({
          error: 'Upstream service unavailable',
          target,
          detail: err.message
        });
      }
    }
  });
}


// ── JWT AUTHENTICATION MIDDLEWARE ──
function authenticateToken(req, res, next) {
  // Get the Authorization header: "Bearer eyJ..."
  const authHeader = req.headers['authorization'];
  const token      = authHeader && authHeader.split(' ')[1];

  // No token at all → 401 Unauthorized
  if (!token) {
    return res.status(401).json({ error: 'No token provided. Please log in.' });
  }

  // Verify the token using our secret
  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      // Token is invalid OR has expired
      return res.status(401).json({ error: 'Invalid or expired token. Please log in again.' });
    }
    // Token is valid — attach decoded user info to the request
    req.user = decoded;  // { userId, email, name, iat, exp }
    next();              // pass control to the actual route handler
  });
}

// ── ROLE AUTHORISATION MIDDLEWARE ──
// Usage: requireRole('admin') or requireRole('admin', 'owner')
function requireRole(...roles) {
  return (req, res, next) => {
    // authenticateToken must have run first — req.user must exist
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Check if the user's role is in the allowed list
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. This route requires role: ${roles.join(' or ')}.`
      });
    }

    next(); // Role is allowed — continue to the route handler
  };
}

// ── ADMIN ROUTES ──

/**
 * GET /api/admin/users
 * Returns all users with their roles.
 * Requires: valid JWT (authenticateToken) AND role = admin (requireRole)
 */
app.get('/api/admin/users',
  authenticateToken,          // step 1: must be logged in
  requireRole('admin'),       // step 2: must be admin
  (req, res) => {
    db.query(
      'SELECT id, name, email, role, created_at FROM users ORDER BY id',
      (err, results) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        res.json({ users: results });
      }
    );
  }
);

app.get('/api/admin/stats',
  authenticateToken,
  requireRole('admin'),
  (req, res) => {
    db.query(
      `SELECT
        (SELECT COUNT(*) FROM users) AS total_users,
        (SELECT COUNT(*) FROM users WHERE role = 'admin') AS admin_count,
        (SELECT COUNT(*) FROM users WHERE role = 'customer') AS customer_count,
        (SELECT COUNT(*) FROM orders) AS total_orders`,
      (err, results) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        res.json({ stats: results[0], requested_by: req.user.email });
      }
    );
  }
);
// ══════════════════════════════════════════════════════
//  ROUTE TABLE
// ══════════════════════════════════════════════════════

// ── User Service — public routes (no auth) ─────────────
app.use('/api/auth', proxy(SERVICES.user));

// ── User Service — protected routes ───────────────────
app.use('/api/users', requireAuth, proxy(SERVICES.user));

// ── Rental Service — public (browsing doesn't need login) ─
app.use('/api/menu', proxy(SERVICES.rental));

// ── Order Service — protected (must be logged in) ─────
app.use('/api/cart',   requireAuth, proxy(SERVICES.order));
app.use('/api/orders', requireAuth, proxy(SERVICES.order));

// ── 404 for unknown routes ─────────────────────────────
app.use((req, res) =>
  res.status(404).json({
    error:           'Route not found in gateway',
    requestedPath:   req.path,
    availableRoutes: ['/api/auth', '/api/users', '/api/menu', '/api/cart', '/api/orders']
  })
);

const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
  console.log(`[api-gateway] Listening on :${PORT}`);
  console.log(`  /api/auth    → ${SERVICES.user}`);
  console.log(`  /api/menu    → ${SERVICES.rental}`);
  console.log(`  /api/orders  → ${SERVICES.order}`);
});