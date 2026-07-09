import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function MyInterests() {
  const [interests, setInterests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInterests();
  }, []);

  const fetchInterests = async () => {
    try {
      const { data } = await api.get('/interests');
      setInterests(data.interests);
    } catch (err) {
      toast.error('Failed to load interests');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading-page"><div className="spinner"></div></div>;
  }

  const getStatusBadge = (status) => {
    const map = {
      pending: { cls: 'badge-warning', icon: '⏳', label: 'Pending' },
      accepted: { cls: 'badge-success', icon: '✅', label: 'Accepted' },
      declined: { cls: 'badge-danger', icon: '❌', label: 'Declined' },
    };
    const s = map[status] || map.pending;
    return <span className={`badge ${s.cls}`}>{s.icon} {s.label}</span>;
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">My Interests 📋</h1>
        <p className="page-subtitle">Track your interest requests and chat with accepted matches</p>
      </div>

      {interests.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📭</div>
          <div className="empty-state-title">No interests sent yet</div>
          <p style={{ marginBottom: '20px' }}>Browse listings and express interest to get started</p>
          <Link to="/tenant/listings" className="btn btn-primary">Browse Listings</Link>
        </div>
      ) : (
        <div className="grid-cards">
          {interests.map((interest, i) => (
            <div key={interest.id} className="glass-card animate-slide-up" style={{ padding: '24px', animationDelay: `${i * 0.05}s` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                <h3 style={{ fontSize: '1.05rem', fontFamily: 'var(--font-heading)' }}>
                  {interest.listing?.title || 'Listing'}
                </h3>
                {getStatusBadge(interest.status)}
              </div>

              <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '12px' }}>
                <p>📍 {interest.listing?.location}</p>
                <p>💰 ₹{Number(interest.listing?.rent).toLocaleString()}/month</p>
                {interest.listing?.owner && (
                  <p style={{ marginTop: '4px' }}>🏡 Owner: {interest.listing.owner.name}</p>
                )}
              </div>

              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
                Sent: {new Date(interest.created_at).toLocaleDateString()}
              </div>

              {interest.status === 'accepted' && (
                <Link to={`/chat/${interest.id}`} className="btn btn-success btn-sm" style={{ width: '100%' }}>
                  💬 Open Chat
                </Link>
              )}
              {interest.status === 'declined' && (
                <p style={{ fontSize: '0.85rem', color: 'var(--accent-red)', textAlign: 'center' }}>
                  This interest was declined. Browse more listings!
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
