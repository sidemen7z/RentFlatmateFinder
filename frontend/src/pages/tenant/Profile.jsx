import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function TenantProfile() {
  const [form, setForm] = useState({
    preferred_location: '',
    budget_min: '',
    budget_max: '',
    move_in_date: '',
  });
  const [isEdit, setIsEdit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const { data } = await api.get('/tenant-profile');
      setForm({
        preferred_location: data.profile.preferred_location || '',
        budget_min: data.profile.budget_min || '',
        budget_max: data.profile.budget_max || '',
        move_in_date: data.profile.move_in_date || '',
      });
      setIsEdit(true);
    } catch (err) {
      if (err.response?.status === 404) {
        setIsEdit(false);
      }
    } finally {
      setLoading(false);
    }
  };

  const updateField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (Number(form.budget_min) > Number(form.budget_max)) {
      return toast.error('Budget min cannot be greater than max');
    }

    setSaving(true);
    try {
      if (isEdit) {
        await api.put('/tenant-profile', form);
        toast.success('Profile updated! Compatibility scores are being recomputed.');
      } else {
        await api.post('/tenant-profile', form);
        toast.success('Profile created! You can now browse listings.');
      }
      navigate('/tenant/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="loading-page"><div className="spinner"></div></div>;
  }

  return (
    <div className="page" style={{ display: 'flex', justifyContent: 'center' }}>
      <div className="glass-card animate-fade-in" style={{ padding: '48px 40px', maxWidth: '560px', width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>🎯</div>
          <h1 style={{ fontSize: '1.6rem', fontFamily: 'var(--font-heading)' }}>
            {isEdit ? 'Edit Preferences' : 'Set Up Preferences'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px', fontSize: '0.9rem' }}>
            Tell us what you're looking for — our AI will find the best matches
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="pref-location">Preferred Location</label>
            <input
              id="pref-location"
              type="text"
              className="form-input"
              value={form.preferred_location}
              onChange={(e) => updateField('preferred_location', e.target.value)}
              placeholder="e.g. Mumbai, Delhi, Bangalore"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="budget-min">Budget Min (₹)</label>
              <input
                id="budget-min"
                type="number"
                className="form-input"
                value={form.budget_min}
                onChange={(e) => updateField('budget_min', e.target.value)}
                placeholder="5000"
                min="0"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="budget-max">Budget Max (₹)</label>
              <input
                id="budget-max"
                type="number"
                className="form-input"
                value={form.budget_max}
                onChange={(e) => updateField('budget_max', e.target.value)}
                placeholder="15000"
                min="0"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="move-in">Desired Move-in Date</label>
            <input
              id="move-in"
              type="date"
              className="form-input"
              value={form.move_in_date}
              onChange={(e) => updateField('move_in_date', e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={saving}
            style={{ width: '100%', marginTop: '12px' }}
          >
            {saving ? 'Saving...' : isEdit ? '💾 Update Preferences' : '🚀 Save Preferences'}
          </button>
        </form>
      </div>
    </div>
  );
}
