import { useState, useEffect } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function AdminListings() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    fetchListings();
  }, []);

  const fetchListings = async (params = {}) => {
    setLoading(true);
    try {
      const query = new URLSearchParams();
      if (params.search || search) query.set('search', params.search || search);

      const { data } = await api.get(`/admin/listings?${query.toString()}`);
      setListings(data.listings);
    } catch (err) {
      toast.error('Failed to load listings');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchListings();
  };

  const removeListing = async (id) => {
    if (!confirm('Are you sure you want to remove this listing?')) return;
    setDeleting(id);
    try {
      await api.delete(`/admin/listings/${id}`);
      toast.success('Listing removed');
      fetchListings();
    } catch (err) {
      toast.error('Failed to remove listing');
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Listing Management 🏠</h1>
        <p className="page-subtitle">View and manage all platform listings</p>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="glass-card" style={{ padding: '16px 20px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end' }}>
          <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
            <input
              type="text"
              className="form-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title or location..."
            />
          </div>
          <button type="submit" className="btn btn-primary btn-sm">🔍 Search</button>
        </div>
      </form>

      {/* Listings Table */}
      {loading ? (
        <div className="loading-page"><div className="spinner"></div></div>
      ) : (
        <div className="table-container glass-card">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th>Location</th>
                <th>Rent</th>
                <th>Owner</th>
                <th>Type</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {listings.map((l) => (
                <tr key={l.id}>
                  <td style={{ color: 'var(--text-muted)' }}>#{l.id}</td>
                  <td style={{ fontWeight: 500, maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {l.title}
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{l.location}</td>
                  <td>₹{Number(l.rent).toLocaleString()}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{l.owner?.name || 'Unknown'}</td>
                  <td><span className="badge badge-purple">{l.room_type}</span></td>
                  <td>
                    <span className={`badge ${l.is_filled ? 'badge-danger' : 'badge-success'}`}>
                      {l.is_filled ? 'Filled' : 'Active'}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    {new Date(l.created_at).toLocaleDateString()}
                  </td>
                  <td>
                    <button
                      onClick={() => removeListing(l.id)}
                      disabled={deleting === l.id}
                      className="btn btn-danger btn-sm"
                    >
                      🗑️ Remove
                    </button>
                  </td>
                </tr>
              ))}
              {listings.length === 0 && (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                    No listings found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
