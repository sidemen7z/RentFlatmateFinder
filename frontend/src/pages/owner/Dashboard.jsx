import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export default function OwnerDashboard() {
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [interests, setInterests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [listingsRes, interestsRes] = await Promise.allSettled([
        api.get('/listings/mine'),
        api.get('/interests'),
      ]);
      if (listingsRes.status === 'fulfilled') setListings(listingsRes.value.data.listings);
      if (interestsRes.status === 'fulfilled') setInterests(interestsRes.value.data.interests);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading-page"><div className="spinner"></div></div>;
  }

  const activeListings = listings.filter((l) => !l.is_filled);
  const filledListings = listings.filter((l) => l.is_filled);
  const pendingInterests = interests.filter((i) => i.status === 'pending');
  const acceptedInterests = interests.filter((i) => i.status === 'accepted');

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Welcome, {user.name} 🏡</h1>
        <p className="page-subtitle">Your owner dashboard — manage listings & tenants</p>
      </div>

      {/* Stats */}
      <div className="grid-stats" style={{ marginBottom: '32px' }}>
        {[
          { label: 'Active Listings', value: activeListings.length, icon: '🏠' },
          { label: 'Filled', value: filledListings.length, icon: '✅' },
          { label: 'Pending Requests', value: pendingInterests.length, icon: '⏳' },
          { label: 'Active Chats', value: acceptedInterests.length, icon: '💬' },
        ].map((stat, i) => (
          <div key={i} className="glass-card stat-card animate-slide-up" style={{ animationDelay: `${i * 0.1}s` }}>
            <div style={{ fontSize: '1.5rem', marginBottom: '8px' }}>{stat.icon}</div>
            <div className="stat-value">{stat.value}</div>
            <div className="stat-label">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '40px' }}>
        <Link to="/owner/listings/new" className="btn btn-primary btn-lg">
          ➕ Post New Listing
        </Link>
        <Link to="/owner/listings" className="btn btn-outline btn-lg">
          📋 Manage Listings
        </Link>
        <Link to="/owner/interests" className="btn btn-outline btn-lg">
          📩 View Interests {pendingInterests.length > 0 && `(${pendingInterests.length} pending)`}
        </Link>
      </div>

      {/* Pending Interests Alert */}
      {pendingInterests.length > 0 && (
        <div className="glass-card" style={{
          padding: '24px',
          marginBottom: '32px',
          borderLeft: '4px solid var(--accent-amber)',
        }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '12px', color: 'var(--accent-amber)' }}>
            ⏳ {pendingInterests.length} Pending Interest{pendingInterests.length > 1 ? 's' : ''}
          </h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '16px', fontSize: '0.9rem' }}>
            Tenants are waiting for your response. Review and accept or decline.
          </p>
          <Link to="/owner/interests" className="btn btn-primary btn-sm">Review Now</Link>
        </div>
      )}

      {/* Active Chats */}
      {acceptedInterests.length > 0 && (
        <div>
          <h2 style={{ fontSize: '1.3rem', marginBottom: '16px', fontFamily: 'var(--font-heading)' }}>
            💬 Active Conversations
          </h2>
          <div className="grid-cards">
            {acceptedInterests.map((interest) => (
              <div key={interest.id} className="glass-card" style={{ padding: '20px' }}>
                <h4 style={{ marginBottom: '4px' }}>{interest.listing?.title}</h4>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '12px' }}>
                  🔍 Tenant: {interest.tenant?.name}
                </p>
                <Link to={`/chat/${interest.id}`} className="btn btn-success btn-sm">
                  💬 Open Chat
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
