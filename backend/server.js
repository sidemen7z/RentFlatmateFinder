require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const { sequelize } = require('./src/models');
const { initChatSocket } = require('./src/socket/chatHandler');

// Route imports
const authRoutes = require('./src/routes/auth');
const listingRoutes = require('./src/routes/listings');
const tenantProfileRoutes = require('./src/routes/tenantProfile');
const interestRoutes = require('./src/routes/interests');
const conversationRoutes = require('./src/routes/conversations');
const adminRoutes = require('./src/routes/admin');

const app = express();
const server = http.createServer(app);

// ─── CORS ────────────────────────────────────────────
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
app.use(cors({
  origin: [frontendUrl, 'http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
}));

// ─── Body Parsing ────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Static Files (uploads) ──────────────────────────
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// ─── API Routes ──────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/tenant-profile', tenantProfileRoutes);
app.use('/api/interests', interestRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/admin', adminRoutes);

// ─── Health Check ────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// ─── Error Handling ──────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);

  if (err.name === 'MulterError') {
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }

  res.status(500).json({ error: 'Internal server error.' });
});

// ─── Socket.IO ───────────────────────────────────────
const io = new Server(server, {
  cors: {
    origin: [frontendUrl, 'http://localhost:5173', 'http://localhost:3000'],
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

initChatSocket(io);

// ─── Start Server ────────────────────────────────────
const PORT = process.env.PORT || 5000;

async function start() {
  try {
    // Authenticate DB connection
    await sequelize.authenticate();
    console.log('✅ Database connected');

    // Sync models (creates tables if they don't exist)
    await sequelize.sync({ alter: process.env.NODE_ENV === 'development' });
    console.log('✅ Database synced');

    server.listen(PORT, () => {
      console.log(`\n🚀 Server running on http://localhost:${PORT}`);
      console.log(`📡 Socket.IO ready`);
      console.log(`🌐 Frontend URL: ${frontendUrl}`);
      console.log(`📊 LLM Provider: ${process.env.LLM_PROVIDER || 'none (fallback mode)'}`);
      console.log(`📧 Email Provider: ${process.env.EMAIL_PROVIDER || 'none (skipping emails)'}\n`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
}

start();
