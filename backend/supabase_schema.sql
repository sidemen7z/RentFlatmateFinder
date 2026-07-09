-- ═══════════════════════════════════════════════════════════
-- Rent & Flatmate Finder — Supabase SQL Schema
-- Run this in Supabase SQL Editor (optional — Sequelize sync auto-creates these)
-- ═══════════════════════════════════════════════════════════

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── Users ───────────────────────────────────────────────
CREATE TYPE user_role AS ENUM ('tenant', 'owner', 'admin');

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role user_role NOT NULL DEFAULT 'tenant',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ─── Tenant Profiles ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS tenant_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  preferred_location VARCHAR(255) NOT NULL,
  budget_min DECIMAL(10, 2) NOT NULL CHECK (budget_min >= 0),
  budget_max DECIMAL(10, 2) NOT NULL CHECK (budget_max >= 0),
  move_in_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ─── Listings ────────────────────────────────────────────
CREATE TYPE room_type_enum AS ENUM ('single', 'double', 'shared', 'studio', 'apartment');
CREATE TYPE furnishing_enum AS ENUM ('furnished', 'semi-furnished', 'unfurnished');

CREATE TABLE IF NOT EXISTS listings (
  id SERIAL PRIMARY KEY,
  owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  location VARCHAR(255) NOT NULL,
  rent DECIMAL(10, 2) NOT NULL CHECK (rent >= 0),
  available_from DATE NOT NULL,
  room_type room_type_enum NOT NULL DEFAULT 'single',
  furnishing_status furnishing_enum NOT NULL DEFAULT 'unfurnished',
  description TEXT,
  photos JSON DEFAULT '[]',
  is_filled BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ─── Compatibility Scores ────────────────────────────────
CREATE TABLE IF NOT EXISTS compatibility_scores (
  id SERIAL PRIMARY KEY,
  tenant_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  score INTEGER NOT NULL CHECK (score >= 0 AND score <= 100),
  explanation TEXT NOT NULL,
  is_fallback BOOLEAN DEFAULT FALSE,
  computed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE (tenant_id, listing_id)
);

-- ─── Interests ───────────────────────────────────────────
CREATE TYPE interest_status AS ENUM ('pending', 'accepted', 'declined');

CREATE TABLE IF NOT EXISTS interests (
  id SERIAL PRIMARY KEY,
  tenant_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  status interest_status DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE (tenant_id, listing_id)
);

-- ─── Messages ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  interest_id INTEGER NOT NULL REFERENCES interests(id) ON DELETE CASCADE,
  sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  receiver_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ─── Notifications ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL,
  message TEXT NOT NULL,
  sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ─── Indexes for Performance ─────────────────────────────
CREATE INDEX IF NOT EXISTS idx_listings_owner ON listings(owner_id);
CREATE INDEX IF NOT EXISTS idx_listings_location ON listings(location);
CREATE INDEX IF NOT EXISTS idx_listings_not_filled ON listings(is_filled) WHERE is_filled = FALSE;
CREATE INDEX IF NOT EXISTS idx_scores_tenant ON compatibility_scores(tenant_id);
CREATE INDEX IF NOT EXISTS idx_scores_listing ON compatibility_scores(listing_id);
CREATE INDEX IF NOT EXISTS idx_interests_tenant ON interests(tenant_id);
CREATE INDEX IF NOT EXISTS idx_interests_listing ON interests(listing_id);
CREATE INDEX IF NOT EXISTS idx_messages_interest ON messages(interest_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);

-- ─── Default Admin User ──────────────────────────────────
-- Password: admin123 (bcrypt hash, 12 rounds)
-- You can also create this by running: cd backend && npm run seed
INSERT INTO users (name, email, password_hash, role, is_active)
VALUES (
  'Admin',
  'admin@rentfinder.app',
  '$2a$12$LJ3m5Rs8YpMQzelRxS3hAOkNH6.J6TOj2FLH8tfRCvjeZ1JN7qKe.',
  'admin',
  TRUE
) ON CONFLICT (email) DO NOTHING;
