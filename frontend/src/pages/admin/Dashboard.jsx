import { useState, useEffect } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const { data } = await api.get('/admin/stats');
      setStats(data.stats);
    } catch (err) {
      toast.error('Failed to load stats');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading-page"><div className="spinner"></div></div>;
  }

  const statCards = [
    { label: 'Total Users', value: stats?.totalUsers || 0, icon: '👥', color: 'var(--accent-indigo)' },
    { label: 'Tenants', value: stats?.totalTenants || 0, icon: '🔍', color: 'var(--accent-violet)' },
    { label: 'Owners', value: stats?.totalOwners || 0, icon: '🏡', color: 'var(--accent-green)' },
    { label: 'Total Listings', value: stats?.totalListings || 0, icon: '🏠', color: 'var(--accent-blue)' },
    { label: 'Active Listings', value: stats?.activeListings || 0, icon: '📋', color: 'var(--accent-indigo)' },
    { label: 'Filled Listings', value: stats?.filledListings || 0, icon: '✅', color: 'var(--accent-green)' },
    { label: 'Total Interests', value: stats?.totalInterests || 0, icon: '❤️', color: 'var(--accent-red)' },
    { label: 'Accepted Matches', value: stats?.acceptedMatches || 0, icon: '🤝', color: 'var(--accent-green)' },
    { label: 'Pending', value: stats?.pendingInterests || 0, icon: '⏳', color: 'var(--accent-amber)' },
    { label: 'Declined', value: stats?.declinedInterests || 0, icon: '❌', color: 'var(--accent-red)' },
  ];

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Admin Dashboard 🛡️</h1>
        <p className="page-subtitle">Platform overview and activity statistics</p>
      </div>

      <div className="grid-stats" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))' }}>
        {statCards.map((stat, i) => (
          <div key={i} className="glass-card stat-card animate-slide-up" style={{ animationDelay: `${i * 0.05}s` }}>
            <div style={{ fontSize: '1.5rem', marginBottom: '8px' }}>{stat.icon}</div>
            <div className="stat-value" style={{
              background: `linear-gradient(135deg, ${stat.color}, var(--accent-violet))`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}>
              {stat.value}
            </div>
            <div className="stat-label">{stat.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
