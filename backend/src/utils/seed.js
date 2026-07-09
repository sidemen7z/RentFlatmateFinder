require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const bcrypt = require('bcryptjs');
const { sequelize, User } = require('../models');

/**
 * Seed script to create a default admin user.
 * Run: npm run seed
 */
async function seed() {
  try {
    await sequelize.authenticate();
    await sequelize.sync();

    // Create admin user if it doesn't exist
    const [admin, created] = await User.findOrCreate({
      where: { email: 'admin@rentfinder.app' },
      defaults: {
        name: 'Admin',
        email: 'admin@rentfinder.app',
        password_hash: await bcrypt.hash('admin123', 12),
        role: 'admin',
        is_active: true,
      },
    });

    if (created) {
      console.log('✅ Admin user created: admin@rentfinder.app / admin123');
    } else {
      console.log('ℹ️  Admin user already exists.');
    }

    process.exit(0);
  } catch (err) {
    console.error('❌ Seed error:', err);
    process.exit(1);
  }
}

seed();
