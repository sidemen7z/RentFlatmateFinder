const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const CompatibilityScore = sequelize.define('CompatibilityScore', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  tenant_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'users', key: 'id' },
  },
  listing_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'listings', key: 'id' },
  },
  score: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: { min: 0, max: 100 },
  },
  explanation: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  is_fallback: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  computed_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'compatibility_scores',
  timestamps: false,
  indexes: [
    {
      unique: true,
      fields: ['tenant_id', 'listing_id'],
    },
  ],
});

module.exports = CompatibilityScore;
