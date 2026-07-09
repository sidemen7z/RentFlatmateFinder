import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export default function TenantDashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [interests, setInterests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [profileRes, interestsRes] = await Promise.allSettled([
        api.get('/tenant-profile'),
        api.get('/interests'),
      ]);
      if (profileRes.status === 'fulfilled') setProfile(profileRes.value.data.profile);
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

  const accepted = interests.filter((i) => i.status === 'accepted');
  const pending = interests.filter((i) => i.status === 'pending');
  const declined = interests.filter((i) => i.status === 'declined');

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Welcome, {user.name} 👋</h1>
        <p className="page-subtitle">Your tenant dashboard — find your perfect room</p>
      </div>

      {/* Profile Status */}
      {!profile ? (
        <div className="glass-card animate-fade-in" style={{ padding: '32px', marginBottom: '32px', textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', marginBottom: '12px' }}>⚠️</div>
          <h3 style={{ marginBottom: '8px' }}>Complete Your Profile</h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '20px' }}>
            Set up your preferences to get AI-powered room recommendations
          </p>
          <Link to="/tenant/profile" className="btn btn-primary">
            📝 Set Up Profile
          </Link>
        </div>
      ) : (
        <div className="glass-card animate-fade-in" style={{ padding: '24px', marginBottom: '32px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <h3 style={{ marginBottom: '8px', fontSize: '1.1rem' }}>📍 Your Preferences</h3>
              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                <span>📍 {profile.preferred_location}</span>
                <span>💰 ₹{Number(profile.budget_min).toLocaleString()} – ₹{Number(profile.budget_max).toLocaleString()}</span>
                {profile.move_in_date && <span>📅 Move-in: {new Date(profile.move_in_date).toLocaleDateString()}</span>}
              </div>
            </div>
            <Link to="/tenant/profile" className="btn btn-outline btn-sm">Edit Profile</Link>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid-stats" style={{ marginBottom: '32px' }}>
        {[
          { label: 'Interests Sent', value: interests.length, icon: '📩' },
          { label: 'Accepted', value: accepted.length, icon: '✅' },
          { label: 'Pending', value: pending.length, icon: '⏳' },
          { label: 'Declined', value: declined.length, icon: '❌' },
        ].map((stat, i) => (
          <div key={i} className="glass-card stat-card animate-slide-up" style={{ animationDelay: `${i * 0.1}s` }}>
            <div style={{ fontSize: '1.5rem', marginBottom: '8px' }}>{stat.icon}</div>
            <div className="stat-value">{stat.value}</div>
            <div className="stat-label">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
        <Link to="/tenant/listings" className="btn btn-primary btn-lg">
          🔍 Browse Listings
        </Link>
        <Link to="/tenant/interests" className="btn btn-outline btn-lg">
          📋 View My Interests
        </Link>
      </div>

      {/* Active Chats */}
      {accepted.length > 0 && (
        <div style={{ marginTop: '40px' }}>
          <h2 style={{ fontSize: '1.3rem', marginBottom: '16px', fontFamily: 'var(--font-heading)' }}>
            💬 Active Chats
          </h2>
          <div className="grid-cards">
            {accepted.map((interest) => (
              <div key={interest.id} className="glass-card" style={{ padding: '20px' }}>
                <h4 style={{ marginBottom: '8px' }}>{interest.listing?.title || 'Listing'}</h4>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '12px' }}>
                  📍 {interest.listing?.location} • 💰 ₹{Number(interest.listing?.rent).toLocaleString()}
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
