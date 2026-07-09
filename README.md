# 🏠 Rent & Flatmate Finder

> **AI-powered room matching platform** — Connecting room owners with compatible tenants through intelligent compatibility scoring, real-time chat, and email notifications.

![Node.js](https://img.shields.io/badge/Node.js-18+-green) ![React](https://img.shields.io/badge/React-18-blue) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-blue) ![Socket.IO](https://img.shields.io/badge/Socket.IO-4-purple)

---

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Setup Guide](#setup-guide)
- [Environment Variables](#environment-variables)
- [Database Schema](#database-schema)
- [API Documentation](#api-documentation)
- [LLM Integration](#llm-integration)
- [WebSocket Events](#websocket-events)

---

## ✨ Features

- **Role-based Auth** — JWT authentication with tenant, owner, and admin roles
- **AI Compatibility Scoring** — LLM-powered (Groq/Gemini) scoring with rule-based fallback
- **Real-time Chat** — Socket.IO WebSocket messaging with persistence
- **Email Notifications** — High-match alerts and interest response emails (Resend/Brevo)
- **Admin Panel** — User/listing management with platform statistics
- **Photo Uploads** — Multer-based image upload for listings
- **Dark UI** — Glassmorphism design with micro-animations

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 (Vite), React Router, Socket.IO Client |
| Backend | Node.js, Express 4, Sequelize ORM |
| Database | PostgreSQL (Supabase/Neon free tier) |
| Real-time | Socket.IO 4 |
| AI/LLM | Groq (primary) / Google Gemini (swappable) |
| Email | Resend / Brevo (swappable) |
| Auth | JWT + bcryptjs |

---

## 🚀 Setup Guide

### Prerequisites

- Node.js >= 18
- PostgreSQL database (local or hosted on [Supabase](https://supabase.com) / [Neon](https://neon.tech))
- Groq API key (free at [console.groq.com](https://console.groq.com))

### 1. Clone the repository

```bash
git clone <repo-url>
cd rent-flatmate-finder
```

### 2. Backend setup

```bash
cd backend
cp .env.example .env
# Edit .env with your database URL, API keys, etc.
npm install
```

### 3. Frontend setup

```bash
cd ../frontend
npm install
```

### 4. Database Setup & Testing Credentials

The database tables are automatically created on first server start via Sequelize sync. To seed the database with the default administrator account:

```bash
cd ../backend
npm run seed
```

#### 🔑 Credentials & Keys for Evaluators/Testing
To make testing as smooth as possible, the project is configured with the following credentials and API keys:

* **Seeded Admin User:**
  * **Email:** `admin@rentfinder.app`
  * **Password:** `admin123`
* **Local/Supabase Database Password:**
  * `RentFlatmateFinder`
* **Shared Groq API Key (Free Tier):**
  * `gsk_YOUR_GROQ_API_KEY_HERE` (Obtain from Groq Console)
  *(Already configured in the local `backend/.env` file. Do not commit your actual key to a public repository.)*


### 5. Start the application

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
# Server runs on http://localhost:5000
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
# Frontend runs on http://localhost:5173
```

> **Note:** If deploying on Render free tier, the backend may take ~30 seconds to wake up on first request after inactivity.

---

## 🔐 Environment Variables

Create a `.env` file in `backend/` (see `.env.example`):

```env
# Server
PORT=5000

# Database
DATABASE_URL=postgresql://user:password@host:5432/dbname

# JWT
JWT_SECRET=your_secret_key
JWT_EXPIRES_IN=7d

# LLM (swap provider by changing LLM_PROVIDER)
LLM_PROVIDER=groq
GROQ_API_KEY=your_groq_key
GROQ_MODEL=llama-3.3-70b-versatile
GEMINI_API_KEY=your_gemini_key
GEMINI_MODEL=gemini-2.0-flash

# Email (swap provider by changing EMAIL_PROVIDER)
EMAIL_PROVIDER=resend
RESEND_API_KEY=your_resend_key
BREVO_API_KEY=your_brevo_key
EMAIL_FROM=onboarding@resend.dev

# Frontend URL
FRONTEND_URL=http://localhost:5173
```

---

## 📊 Database Schema

```
┌─────────────────────┐      ┌──────────────────────────┐
│       users          │      │    tenant_profiles       │
├─────────────────────┤      ├──────────────────────────┤
│ id (PK)             │──1:1─│ id (PK)                  │
│ name                │      │ user_id (FK → users)     │
│ email (unique)      │      │ preferred_location       │
│ password_hash       │      │ budget_min               │
│ role (enum)         │      │ budget_max               │
│ is_active           │      │ move_in_date             │
│ created_at          │      │ created_at               │
└─────────────────────┘      └──────────────────────────┘
         │
         │ 1:many
         ▼
┌─────────────────────┐      ┌──────────────────────────┐
│      listings        │      │  compatibility_scores    │
├─────────────────────┤      ├──────────────────────────┤
│ id (PK)             │──1:N─│ id (PK)                  │
│ owner_id (FK)       │      │ tenant_id (FK → users)   │
│ title               │      │ listing_id (FK)          │
│ location            │      │ score (0-100)            │
│ rent                │      │ explanation              │
│ available_from      │      │ is_fallback (boolean)    │
│ room_type (enum)    │      │ computed_at              │
│ furnishing_status   │      │ UNIQUE(tenant,listing)   │
│ description         │      └──────────────────────────┘
│ photos (JSON[])     │
│ is_filled           │      ┌──────────────────────────┐
│ created_at          │      │       interests          │
└─────────────────────┘      ├──────────────────────────┤
                        ──N──│ id (PK)                  │
                             │ tenant_id (FK → users)   │
                             │ listing_id (FK)          │
                             │ status (enum)            │
                             │ created_at               │
                             │ UNIQUE(tenant,listing)   │
                             └──────────────────────────┘
                                        │
                                        │ 1:many
                                        ▼
                             ┌──────────────────────────┐
                             │       messages           │
                             ├──────────────────────────┤
                             │ id (PK)                  │
                             │ interest_id (FK)         │
                             │ sender_id (FK → users)   │
                             │ receiver_id (FK → users) │
                             │ content                  │
                             │ created_at               │
                             └──────────────────────────┘

┌──────────────────────────┐
│     notifications        │
├──────────────────────────┤
│ id (PK)                  │
│ user_id (FK → users)     │
│ type                     │
│ message                  │
│ sent_at                  │
└──────────────────────────┘
```

---

## 📡 API Documentation

All endpoints are prefixed with `/api`. Authentication uses `Authorization: Bearer <JWT_TOKEN>`.

### Auth

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | No | Register a new user |
| POST | `/auth/login` | No | Login and get JWT |
| GET | `/auth/me` | Yes | Get current user |

**POST /auth/register**
```json
// Request
{ "name": "John", "email": "john@test.com", "password": "secret123", "role": "tenant" }
// Response 201
{ "message": "Registration successful.", "token": "eyJ...", "user": { "id": 1, "name": "John", "email": "john@test.com", "role": "tenant" } }
```

**POST /auth/login**
```json
// Request
{ "email": "john@test.com", "password": "secret123" }
// Response 200
{ "message": "Login successful.", "token": "eyJ...", "user": { ... } }
```

---

### Listings

| Method | Path | Auth | Role | Description |
|---|---|---|---|---|
| GET | `/listings/search?location=&budget_min=&budget_max=` | Yes | Any | Browse listings (tenants get compatibility scores) |
| GET | `/listings/mine` | Yes | Owner | Get own listings |
| POST | `/listings` | Yes | Owner | Create listing (multipart/form-data for photos) |
| GET | `/listings/:id` | Yes | Any | Get single listing |
| PUT | `/listings/:id` | Yes | Owner | Update listing |
| DELETE | `/listings/:id` | Yes | Owner/Admin | Delete listing |
| PATCH | `/listings/:id/fill` | Yes | Owner | Toggle filled status |

**POST /listings** (multipart/form-data)
```
title: "Spacious 1BHK"
location: "Mumbai"
rent: 12000
available_from: "2026-08-01"
room_type: "single"
furnishing_status: "furnished"
description: "Near metro station"
photos: [file1.jpg, file2.jpg]
```

**GET /listings/search** (as tenant)
```json
// Response
{
  "listings": [
    {
      "id": 1, "title": "Spacious 1BHK", "location": "Mumbai", "rent": 12000,
      "room_type": "single", "furnishing_status": "furnished",
      "owner": { "id": 2, "name": "Owner Name" },
      "compatibility": { "score": 85, "explanation": "Good budget and location match", "is_fallback": false }
    }
  ]
}
```

---

### Tenant Profile

| Method | Path | Auth | Role | Description |
|---|---|---|---|---|
| GET | `/tenant-profile` | Yes | Tenant | Get profile |
| POST | `/tenant-profile` | Yes | Tenant | Create profile |
| PUT | `/tenant-profile` | Yes | Tenant | Update profile (triggers score recomputation) |

---

### Interests

| Method | Path | Auth | Role | Description |
|---|---|---|---|---|
| GET | `/interests` | Yes | Tenant/Owner | Get interests (role-based) |
| POST | `/interests` | Yes | Tenant | Send interest |
| PATCH | `/interests/:id` | Yes | Owner | Accept/decline interest |

**POST /interests**
```json
{ "listing_id": 1 }
```

**PATCH /interests/:id**
```json
{ "status": "accepted" }  // or "declined"
```

---

### Conversations

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/conversations/:interestId/messages?page=1&limit=50` | Yes | Get chat history |

---

### Admin

| Method | Path | Auth | Role | Description |
|---|---|---|---|---|
| GET | `/admin/users?search=&role=` | Yes | Admin | List users |
| PATCH | `/admin/users/:id` | Yes | Admin | Toggle user active status |
| GET | `/admin/listings?search=` | Yes | Admin | List all listings |
| DELETE | `/admin/listings/:id` | Yes | Admin | Remove listing |
| GET | `/admin/stats` | Yes | Admin | Platform statistics |

---

## 🤖 LLM Integration

### Prompt Used

```
Given this room listing: {listing_json} and this tenant profile: {tenant_profile_json},
compute a compatibility score from 0 to 100 based on budget and location match.
Return JSON: { "score": number, "explanation": string }
```

### Example Input/Output

**Input (to LLM):**
```
Given this room listing: {"location":"Mumbai","rent":12000,"available_from":"2026-08-01","room_type":"single","furnishing_status":"furnished"} and this tenant profile: {"preferred_location":"Mumbai","budget_min":8000,"budget_max":15000,"move_in_date":"2026-08-15"},
compute a compatibility score from 0 to 100 based on budget and location match.
Return JSON: { "score": number, "explanation": string }
```

**Output (from LLM):**
```json
{
  "score": 88,
  "explanation": "Excellent match. Location is an exact match (Mumbai). Rent of ₹12,000 falls well within the tenant's budget range of ₹8,000–₹15,000, sitting comfortably in the middle. Move-in dates are close (Aug 1 vs Aug 15)."
}
```

### Fallback Logic

If the LLM call fails or times out (15s), a rule-based score is computed:
- **Location match**: exact = 50pts, partial = 30pts, none = 0pts
- **Budget match**: rent within range = up to 50pts (based on proximity to midpoint), outside range = penalized proportionally
- Fallback scores are flagged with `is_fallback: true` in the database

---

## 🔌 WebSocket Events

| Event | Direction | Payload | Description |
|---|---|---|---|
| `join_conversation` | Client → Server | `{ interestId }` | Join a chat room |
| `send_message` | Client → Server | `{ interestId, content, receiverId }` | Send a message |
| `receive_message` | Server → Client | `{ id, sender_id, content, created_at, sender }` | Receive a message |
| `typing` | Client → Server | `{ interestId }` | Typing indicator |
| `user_typing` | Server → Client | `{ userId }` | Someone is typing |
| `error` | Server → Client | `{ message }` | Error notification |

---

## 📁 Project Structure

```
├── backend/
│   ├── src/
│   │   ├── config/          # Database configuration
│   │   ├── controllers/     # Route handlers (auth, listing, interest, message, admin)
│   │   ├── middleware/       # JWT auth, role authorization, validation
│   │   ├── models/          # Sequelize models + associations
│   │   ├── routes/          # Express route definitions
│   │   ├── services/        # LLM, scoring, email services
│   │   ├── socket/          # Socket.IO chat handler
│   │   └── utils/           # Seed script, helpers
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI (Navbar, ScoreBadge, ProtectedRoute)
│   │   ├── context/         # AuthContext, SocketContext
│   │   ├── pages/           # All page components
│   │   ├── services/        # API client
│   │   └── index.css        # Global design system
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── README.md
└── SYSTEM_DESIGN.md
```

---

## 📄 License

MIT
