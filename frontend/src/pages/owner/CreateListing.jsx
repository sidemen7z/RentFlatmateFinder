import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function CreateListing() {
  const { id } = useParams(); // edit mode if id exists
  const navigate = useNavigate();
  const [loading, setLoading] = useState(!!id);
  const [saving, setSaving] = useState(false);
  const [photos, setPhotos] = useState([]);
  const [existingPhotos, setExistingPhotos] = useState([]);
  const [form, setForm] = useState({
    title: '',
    location: '',
    rent: '',
    available_from: '',
    room_type: 'single',
    furnishing_status: 'unfurnished',
    description: '',
  });

  useEffect(() => {
    if (id) fetchListing();
  }, [id]);

  const fetchListing = async () => {
    try {
      const { data } = await api.get(`/listings/${id}`);
      const l = data.listing;
      setForm({
        title: l.title || '',
        location: l.location || '',
        rent: l.rent || '',
        available_from: l.available_from || '',
        room_type: l.room_type || 'single',
        furnishing_status: l.furnishing_status || 'unfurnished',
        description: l.description || '',
      });
      setExistingPhotos(l.photos || []);
    } catch (err) {
      toast.error('Failed to load listing');
      navigate('/owner/listings');
    } finally {
      setLoading(false);
    }
  };

  const updateField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handlePhotos = (e) => {
    const files = Array.from(e.target.files);
    if (files.length + existingPhotos.length > 5) {
      return toast.error('Maximum 5 photos allowed');
    }
    setPhotos(files);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, val]) => {
        if (val) formData.append(key, val);
      });
      photos.forEach((file) => formData.append('photos', file));

      if (id) {
        await api.put(`/listings/${id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Listing updated!');
      } else {
        await api.post('/listings', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Listing created!');
      }
      navigate('/owner/listings');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save listing');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="loading-page"><div className="spinner"></div></div>;
  }

  const apiUrl = import.meta.env.VITE_API_URL || '';

  return (
    <div className="page" style={{ display: 'flex', justifyContent: 'center' }}>
      <div className="glass-card animate-fade-in" style={{ padding: '48px 40px', maxWidth: '640px', width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>{id ? '✏️' : '🏠'}</div>
          <h1 style={{ fontSize: '1.6rem', fontFamily: 'var(--font-heading)' }}>
            {id ? 'Edit Listing' : 'Post a New Room'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px', fontSize: '0.9rem' }}>
            {id ? 'Update your listing details' : 'Fill in the room details to attract tenants'}
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="listing-title">Title</label>
            <input
              id="listing-title"
              type="text"
              className="form-input"
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="Spacious 1BHK in Andheri West"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="listing-location">Location</label>
              <input
                id="listing-location"
                type="text"
                className="form-input"
                value={form.location}
                onChange={(e) => updateField('location', e.target.value)}
                placeholder="e.g. Mumbai, Andheri"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="listing-rent">Monthly Rent (₹)</label>
              <input
                id="listing-rent"
                type="number"
                className="form-input"
                value={form.rent}
                onChange={(e) => updateField('rent', e.target.value)}
                placeholder="10000"
                min="0"
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="listing-date">Available From</label>
              <input
                id="listing-date"
                type="date"
                className="form-input"
                value={form.available_from}
                onChange={(e) => updateField('available_from', e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="listing-type">Room Type</label>
              <select
                id="listing-type"
                className="form-select"
                value={form.room_type}
                onChange={(e) => updateField('room_type', e.target.value)}
              >
                <option value="single">Single Room</option>
                <option value="double">Double Room</option>
                <option value="shared">Shared Room</option>
                <option value="studio">Studio</option>
                <option value="apartment">Apartment</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="listing-furnishing">Furnishing Status</label>
            <select
              id="listing-furnishing"
              className="form-select"
              value={form.furnishing_status}
              onChange={(e) => updateField('furnishing_status', e.target.value)}
            >
              <option value="furnished">Furnished</option>
              <option value="semi-furnished">Semi-Furnished</option>
              <option value="unfurnished">Unfurnished</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="listing-desc">Description</label>
            <textarea
              id="listing-desc"
              className="form-textarea"
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Describe the room, amenities, nearby landmarks..."
              rows={4}
            />
          </div>

          {/* Existing Photos */}
          {existingPhotos.length > 0 && (
            <div className="form-group">
              <label className="form-label">Current Photos</label>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {existingPhotos.map((photo, i) => (
                  <div key={i} style={{
                    width: '80px',
                    height: '80px',
                    borderRadius: 'var(--radius-sm)',
                    background: `url(${apiUrl}${photo}) center/cover`,
                    border: '1px solid var(--border-color)',
                  }} />
                ))}
              </div>
            </div>
          )}

          {/* Photo Upload */}
          <div className="form-group">
            <label className="form-label" htmlFor="listing-photos">
              {id ? 'Add More Photos' : 'Photos'} (max 5, JPEG/PNG/WebP)
            </label>
            <input
              id="listing-photos"
              type="file"
              className="form-input"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              onChange={handlePhotos}
              style={{ padding: '10px' }}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={saving}
            style={{ width: '100%', marginTop: '12px' }}
          >
            {saving ? 'Saving...' : id ? '💾 Update Listing' : '🚀 Post Listing'}
          </button>
        </form>
      </div>
    </div>
  );
}
