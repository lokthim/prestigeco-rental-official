-- Use the database created by Docker Compose environment variables
USE prestigeco_db;

-- Create rental_items table
CREATE TABLE IF NOT EXISTS rental_items (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(255) NOT NULL,
  category    VARCHAR(100) NOT NULL,
  price       DECIMAL(10, 2) NOT NULL,
  description TEXT,
  badge       VARCHAR(50),
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed sample rental items (only insert if table is empty)
INSERT IGNORE INTO rental_items (id, name, category, price, description, badge) VALUES
  (1, 'Porsche 911 Turbo S',   'Top Picks',              1800.00, 'The ultimate supercar benchmark. Its ferocious 3.7L Twin-Turbo Flat-6 belts out 640HP, launching you from 0-100 km/h in a mind-bending 2.6 seconds.', '⭐ Fan Favorite'),
  (2, 'Toyota GR Supra MK5',   'Top Picks',               480.00, 'A precision track weapon powered by a 3.0L Twin-Scroll Turbo Inline-6 pushing 382HP. Sharp, agile, and built for the twisting asphalt.', NULL),
  (3, 'Ferrari SF90 Stradale', 'Top Picks',              4200.00, 'An absolute hypercar masterpiece. It marries a roaring 4.0L Twin-Turbo V8 with 3 electric motors to unleash a staggering 986HP.', NULL),
  (4, 'BMW M4 Competition',    'Top Picks',               650.00, 'Executive luxury meets track brutality. Driven by a 3.0L Twin-Turbo Inline-6 yielding 503HP directly to an aggressive rear-wheel or xDrive system.', NULL),
  (5, 'Lexus LC500',           'Underrated Selections',   750.00, 'Rolling structural art with an old-school soul. Beneath the futuristic skin screams a dying breed: a 5.0L Naturally Aspirated V8 pumping out 471HP of pure acoustic bliss.', NULL),
  (6, 'Nissan R35 GT-R',       'Underrated Selections',   950.00, 'A ruthless, high-tech icon nicknamed ''Godzilla''. Propelled by a handcrafted 3.8L Twin-Turbo V6 delivering 565HP through a legendary ATTESA E-TS All-Wheel-Drive system.', NULL),
  (7, 'Toyota GR86',           'Underrated Selections',   380.00, 'Pure, analog driving bliss. Powered by a responsive 2.4L Naturally Aspirated Boxer-4 engine pushing 228HP, it pairs an ultra-lightweight chassis with rear-wheel drive for textbook cornering precision.', NULL);

-- ── USERS TABLE ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  email         VARCHAR(255) UNIQUE NOT NULL,        -- No duplicate accounts
  password_hash VARCHAR(255) NOT NULL,               -- NEVER plain text
  full_name     VARCHAR(255) NOT NULL,
  phone         VARCHAR(20),                           -- Optional
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email)                           -- Fast login lookup by email
);

-- ── ORDERS TABLE ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  user_id       INT NOT NULL,
  item_id       INT NOT NULL,
  total_amount  DECIMAL(10, 2) NOT NULL,
  status        ENUM('pending', 'confirmed', 'active', 'completed', 'cancelled') DEFAULT 'pending',
  rental_start  DATE NOT NULL,
  rental_end    DATE NOT NULL,
  pickup_location TEXT,
  notes         TEXT,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (item_id) REFERENCES rental_items(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_status  (status)
);

