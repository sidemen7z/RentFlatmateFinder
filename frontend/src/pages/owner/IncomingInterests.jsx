import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import ScoreBadge from '../../components/ScoreBadge';
import toast from 'react-hot-toast';

export default function IncomingInterests() {
  const [interests, setInterests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [responding, setResponding] = useState(null);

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

  const respond = async (id, status) => {
    setResponding(id);
    try {
      await api.patch(`/interests/${id}`, { status });
      toast.success(`Interest ${status}!`);
      fetchInterests();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to respond');
    } finally {
      setResponding(null);
    }
  };

  if (loading) {
    return <div className="loading-page"><div className="spinner"></div></div>;
  }

  const pending = interests.filter((i) => i.status === 'pending');
  const responded = interests.filter((i) => i.status !== 'pending');

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Incoming Interests 📩</h1>
        <p className="page-subtitle">Review tenant interest requests for your listings</p>
      </div>

      {interests.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📭</div>
          <div className="empty-state-title">No interest requests yet</div>
          <p>Tenants will appear here when they express interest in your listings</p>
        </div>
      ) : (
        <>
          {/* Pending Section */}
          {pending.length > 0 && (
            <div style={{ marginBottom: '40px' }}>
              <h2 style={{ fontSize: '1.2rem', marginBottom: '16px', fontFamily: 'var(--font-heading)', color: 'var(--accent-amber)' }}>
                ⏳ Pending ({pending.length})
              </h2>
              <div className="grid-cards">
                {pending.map((interest, i) => (
                  <div key={interest.id} className="glass-card animate-slide-up" style={{
                    padding: '24px',
                    borderLeft: '4px solid var(--accent-amber)',
                    animationDelay: `${i * 0.05}s`,
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                      <div>
                        <h3 style={{ fontSize: '1.05rem', fontFamily: 'var(--font-heading)', marginBottom: '4px' }}>
                          {interest.tenant?.name}
                        </h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                          Interested in: {interest.listing?.title}
                        </p>
                      </div>
                      {interest.compatibility && (
                        <ScoreBadge score={interest.compatibility.score} />
                      )}
                    </div>

                    {/* Tenant Profile Info */}
                    {interest.tenant?.tenantProfile && (
                      <div style={{
                        padding: '12px',
                        background: 'rgba(99, 102, 241, 0.04)',
                        borderRadius: 'var(--radius-sm)',
                        marginBottom: '12px',
                        fontSize: '0.85rem',
                        color: 'var(--text-secondary)',
                      }}>
                        <p>📍 Prefers: {interest.tenant.tenantProfile.preferred_location}</p>
                        <p>💰 Budget: ₹{Number(interest.tenant.tenantProfile.budget_min).toLocaleString()} – ₹{Number(interest.tenant.tenantProfile.budget_max).toLocaleString()}</p>
                        {interest.tenant.tenantProfile.move_in_date && (
                          <p>📅 Move-in: {new Date(interest.tenant.tenantProfile.move_in_date).toLocaleDateString()}</p>
                        )}
                      </div>
                    )}

                    {/* Score Explanation */}
                    {interest.compatibility?.explanation && (
                      <p style={{
                        fontSize: '0.82rem',
                        color: 'var(--text-secondary)',
                        marginBottom: '16px',
                        padding: '10px 12px',
                        background: 'rgba(99, 102, 241, 0.04)',
                        borderRadius: 'var(--radius-sm)',
                        borderLeft: '3px solid var(--accent-indigo)',
                      }}>
                        {interest.compatibility.is_fallback && '⚠️ Fallback: '}{interest.compatibility.explanation}
                      </p>
                    )}

                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => respond(interest.id, 'accepted')}
                        disabled={responding === interest.id}
                        className="btn btn-success btn-sm"
                        style={{ flex: 1 }}
                      >
                        ✅ Accept
                      </button>
                      <button
                        onClick={() => respond(interest.id, 'declined')}
                        disabled={responding === interest.id}
                        className="btn btn-danger btn-sm"
                        style={{ flex: 1 }}
                      >
                        ❌ Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Responded Section */}
          {responded.length > 0 && (
            <div>
              <h2 style={{ fontSize: '1.2rem', marginBottom: '16px', fontFamily: 'var(--font-heading)' }}>
                📋 Responded ({responded.length})
              </h2>
              <div className="grid-cards">
                {responded.map((interest, i) => (
                  <div key={interest.id} className="glass-card" style={{
                    padding: '20px',
                    borderLeft: `4px solid ${interest.status === 'accepted' ? 'var(--accent-green)' : 'var(--accent-red)'}`,
                    opacity: 0.85,
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <h4>{interest.tenant?.name}</h4>
                      <span className={`badge ${interest.status === 'accepted' ? 'badge-success' : 'badge-danger'}`}>
                        {interest.status === 'accepted' ? '✅ Accepted' : '❌ Declined'}
                      </span>
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '12px' }}>
                      {interest.listing?.title}
                    </p>
                    {interest.status === 'accepted' && (
                      <Link to={`/chat/${interest.id}`} className="btn btn-success btn-sm" style={{ width: '100%' }}>
                        💬 Open Chat
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
