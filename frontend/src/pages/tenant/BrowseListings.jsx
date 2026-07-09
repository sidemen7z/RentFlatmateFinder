import { useState, useEffect } from 'react';
import api from '../../services/api';
import ScoreBadge from '../../components/ScoreBadge';
import toast from 'react-hot-toast';

export default function BrowseListings() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ location: '', budget_min: '', budget_max: '' });
  const [sendingInterest, setSendingInterest] = useState(null);

  useEffect(() => {
    fetchListings();
  }, []);

  const fetchListings = async (params = {}) => {
    setLoading(true);
    try {
      const query = new URLSearchParams();
      if (params.location || filters.location) query.set('location', params.location || filters.location);
      if (params.budget_min || filters.budget_min) query.set('budget_min', params.budget_min || filters.budget_min);
      if (params.budget_max || filters.budget_max) query.set('budget_max', params.budget_max || filters.budget_max);

      const { data } = await api.get(`/listings/search?${query.toString()}`);
      setListings(data.listings);
    } catch (err) {
      toast.error('Failed to load listings');
    } finally {
      setLoading(false);
    }
  };

  const handleFilter = (e) => {
    e.preventDefault();
    fetchListings(filters);
  };

  const clearFilters = () => {
    setFilters({ location: '', budget_min: '', budget_max: '' });
    fetchListings({ location: '', budget_min: '', budget_max: '' });
  };

  const sendInterest = async (listingId) => {
    setSendingInterest(listingId);
    try {
      await api.post('/interests', { listing_id: listingId });
      toast.success('Interest sent! The owner will be notified.');
      fetchListings();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send interest');
    } finally {
      setSendingInterest(null);
    }
  };

  const apiUrl = import.meta.env.VITE_API_URL || '';

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Browse Rooms 🔍</h1>
        <p className="page-subtitle">Listings ranked by AI compatibility with your preferences</p>
      </div>

      {/* Filters */}
      <form onSubmit={handleFilter} className="glass-card" style={{ padding: '20px 24px', marginBottom: '28px' }}>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="form-group" style={{ flex: '1 1 200px', marginBottom: 0 }}>
            <label className="form-label">Location</label>
            <input
              type="text"
              className="form-input"
              value={filters.location}
              onChange={(e) => setFilters((p) => ({ ...p, location: e.target.value }))}
              placeholder="Search location..."
            />
          </div>
          <div className="form-group" style={{ flex: '0 1 140px', marginBottom: 0 }}>
            <label className="form-label">Min Budget</label>
            <input
              type="number"
              className="form-input"
              value={filters.budget_min}
              onChange={(e) => setFilters((p) => ({ ...p, budget_min: e.target.value }))}
              placeholder="₹ Min"
            />
          </div>
          <div className="form-group" style={{ flex: '0 1 140px', marginBottom: 0 }}>
            <label className="form-label">Max Budget</label>
            <input
              type="number"
              className="form-input"
              value={filters.budget_max}
              onChange={(e) => setFilters((p) => ({ ...p, budget_max: e.target.value }))}
              placeholder="₹ Max"
            />
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="submit" className="btn btn-primary btn-sm">🔍 Search</button>
            <button type="button" onClick={clearFilters} className="btn btn-ghost btn-sm">Clear</button>
          </div>
        </div>
      </form>

      {/* Results */}
      {loading ? (
        <div className="loading-page"><div className="spinner"></div></div>
      ) : listings.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🏠</div>
          <div className="empty-state-title">No listings found</div>
          <p>Try adjusting your filters or check back later</p>
        </div>
      ) : (
        <div className="grid-cards">
          {listings.map((listing, index) => (
            <div
              key={listing.id}
              className="glass-card animate-slide-up"
              style={{ padding: '0', overflow: 'hidden', animationDelay: `${index * 0.05}s` }}
            >
              {/* Photo */}
              {listing.photos && listing.photos.length > 0 ? (
                <div style={{
                  height: '180px',
                  background: `url(${apiUrl}${listing.photos[0]}) center/cover`,
                  borderBottom: '1px solid var(--border-color)',
                }} />
              ) : (
                <div style={{
                  height: '180px',
                  background: 'linear-gradient(135deg, rgba(6,182,212,0.1), rgba(139,92,246,0.1))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '3rem',
                  borderBottom: '1px solid var(--border-color)',
                }}>🏠</div>
              )}

              <div style={{ padding: '20px' }}>
                {/* Score + Title */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ fontSize: '1.1rem', marginBottom: '4px', fontFamily: 'var(--font-heading)' }}>
                      {listing.title}
                    </h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      📍 {listing.location}
                    </p>
                  </div>
                  {listing.compatibility && (
                    <ScoreBadge score={listing.compatibility.score} size="md" />
                  )}
                </div>

                {/* Details */}
                <div style={{
                  display: 'flex',
                  gap: '12px',
                  flexWrap: 'wrap',
                  marginBottom: '12px',
                  fontSize: '0.85rem',
                }}>
                  <span className="badge badge-info">💰 ₹{Number(listing.rent).toLocaleString()}/mo</span>
                  <span className="badge badge-purple">{listing.room_type}</span>
                  <span className="badge badge-warning">{listing.furnishing_status}</span>
                </div>

                {/* Explanation */}
                {listing.compatibility?.explanation && (
                  <p style={{
                    fontSize: '0.82rem',
                    color: 'var(--text-muted)',
                    marginBottom: '16px',
                    lineHeight: 1.5,
                    padding: '10px 12px',
                    background: 'rgba(30, 41, 59, 0.5)',
                    borderRadius: 'var(--radius-sm)',
                    borderLeft: '3px solid var(--accent-cyan)',
                  }}>
                    {listing.compatibility.is_fallback && '⚠️ '}{listing.compatibility.explanation}
                  </p>
                )}

                {/* Owner & Date */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.82rem',
                  color: 'var(--text-muted)',
                  marginBottom: '16px',
                }}>
                  <span>By {listing.owner?.name}</span>
                  <span>Available: {new Date(listing.available_from).toLocaleDateString()}</span>
                </div>

                {/* Action */}
                <button
                  onClick={() => sendInterest(listing.id)}
                  disabled={sendingInterest === listing.id}
                  className="btn btn-primary btn-sm"
                  style={{ width: '100%' }}
                >
                  {sendingInterest === listing.id ? 'Sending...' : '❤️ Express Interest'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
