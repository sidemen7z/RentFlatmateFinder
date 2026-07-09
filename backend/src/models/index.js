const sequelize = require('../config/database');
const User = require('./User');
const TenantProfile = require('./TenantProfile');
const Listing = require('./Listing');
const CompatibilityScore = require('./CompatibilityScore');
const Interest = require('./Interest');
const Message = require('./Message');
const Notification = require('./Notification');

// ─── Associations ────────────────────────────────────

// User ↔ TenantProfile (1:1)
User.hasOne(TenantProfile, { foreignKey: 'user_id', as: 'tenantProfile' });
TenantProfile.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// User ↔ Listings (1:many, owner)
User.hasMany(Listing, { foreignKey: 'owner_id', as: 'listings' });
Listing.belongsTo(User, { foreignKey: 'owner_id', as: 'owner' });

// CompatibilityScore → User (tenant), Listing
CompatibilityScore.belongsTo(User, { foreignKey: 'tenant_id', as: 'tenant' });
CompatibilityScore.belongsTo(Listing, { foreignKey: 'listing_id', as: 'listing' });
User.hasMany(CompatibilityScore, { foreignKey: 'tenant_id', as: 'scores' });
Listing.hasMany(CompatibilityScore, { foreignKey: 'listing_id', as: 'scores' });

// Interest → User (tenant), Listing
Interest.belongsTo(User, { foreignKey: 'tenant_id', as: 'tenant' });
Interest.belongsTo(Listing, { foreignKey: 'listing_id', as: 'listing' });
User.hasMany(Interest, { foreignKey: 'tenant_id', as: 'sentInterests' });
Listing.hasMany(Interest, { foreignKey: 'listing_id', as: 'interests' });

// Message → Interest (conversation), User (sender/receiver)
Message.belongsTo(Interest, { foreignKey: 'interest_id', as: 'interest' });
Message.belongsTo(User, { foreignKey: 'sender_id', as: 'sender' });
Message.belongsTo(User, { foreignKey: 'receiver_id', as: 'receiver' });
Interest.hasMany(Message, { foreignKey: 'interest_id', as: 'messages' });

// Notification → User
Notification.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
User.hasMany(Notification, { foreignKey: 'user_id', as: 'notifications' });

module.exports = {
  sequelize,
  User,
  TenantProfile,
  Listing,
  CompatibilityScore,
  Interest,
  Message,
  Notification,
};
