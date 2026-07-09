import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function MyListings() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchListings();
  }, []);

  const fetchListings = async () => {
    try {
      const { data } = await api.get('/listings/mine');
      setListings(data.listings);
    } catch (err) {
      toast.error('Failed to load listings');
    } finally {
      setLoading(false);
    }
  };

  const toggleFill = async (id) => {
    try {
      const { data } = await api.patch(`/listings/${id}/fill`);
      toast.success(data.message);
      fetchListings();
    } catch (err) {
      toast.error('Failed to update listing');
    }
  };

  const deleteListing = async (id) => {
    if (!confirm('Are you sure you want to delete this listing?')) return;
    try {
      await api.delete(`/listings/${id}`);
      toast.success('Listing deleted');
      fetchListings();
    } catch (err) {
      toast.error('Failed to delete listing');
    }
  };

  if (loading) {
    return <div className="loading-page"><div className="spinner"></div></div>;
  }

  const apiUrl = import.meta.env.VITE_API_URL || '';

  return (
    <div className="page">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 className="page-title">My Listings 🏠</h1>
          <p className="page-subtitle">Manage your room listings</p>
        </div>
        <Link to="/owner/listings/new" className="btn btn-primary">
          ➕ Post New Listing
        </Link>
      </div>

      {listings.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🏠</div>
          <div className="empty-state-title">No listings yet</div>
          <p style={{ marginBottom: '20px' }}>Post your first room listing to start finding tenants</p>
          <Link to="/owner/listings/new" className="btn btn-primary">Post a Listing</Link>
        </div>
      ) : (
        <div className="grid-cards">
          {listings.map((listing, i) => (
            <div key={listing.id} className="glass-card animate-slide-up" style={{ padding: '0', overflow: 'hidden', animationDelay: `${i * 0.05}s` }}>
              {/* Photo */}
              {listing.photos && listing.photos.length > 0 ? (
                <div style={{
                  height: '160px',
                  background: `url(${apiUrl}${listing.photos[0]}) center/cover`,
                  borderBottom: '1px solid var(--border-color)',
                  position: 'relative',
                }}>
                  {listing.is_filled && (
                    <div style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      background: 'rgba(239, 68, 68, 0.9)',
                      color: '#fff',
                      padding: '4px 12px',
                      borderRadius: '20px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                    }}>FILLED</div>
                  )}
                </div>
              ) : (
                <div style={{
                  height: '160px',
                  background: 'linear-gradient(135deg, rgba(6,182,212,0.1), rgba(139,92,246,0.1))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '3rem',
                  borderBottom: '1px solid var(--border-color)',
                  position: 'relative',
                }}>
                  🏠
                  {listing.is_filled && (
                    <div style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      background: 'rgba(239, 68, 68, 0.9)',
                      color: '#fff',
                      padding: '4px 12px',
                      borderRadius: '20px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                    }}>FILLED</div>
                  )}
                </div>
              )}

              <div style={{ padding: '20px' }}>
                <h3 style={{ fontSize: '1.05rem', marginBottom: '8px', fontFamily: 'var(--font-heading)' }}>
                  {listing.title}
                </h3>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px', fontSize: '0.85rem' }}>
                  <span className="badge badge-info">💰 ₹{Number(listing.rent).toLocaleString()}/mo</span>
                  <span className="badge badge-purple">{listing.room_type}</span>
                  <span className="badge badge-warning">{listing.furnishing_status}</span>
                </div>

                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '4px' }}>
                  📍 {listing.location}
                </p>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '16px' }}>
                  Available: {new Date(listing.available_from).toLocaleDateString()}
                </p>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <Link to={`/owner/listings/edit/${listing.id}`} className="btn btn-outline btn-sm" style={{ flex: 1 }}>
                    ✏️ Edit
                  </Link>
                  <button onClick={() => toggleFill(listing.id)} className={`btn btn-sm ${listing.is_filled ? 'btn-success' : 'btn-outline'}`} style={{ flex: 1 }}>
                    {listing.is_filled ? '🔓 Mark Available' : '🔒 Mark Filled'}
                  </button>
                  <button onClick={() => deleteListing(listing.id)} className="btn btn-danger btn-sm">
                    🗑️
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
