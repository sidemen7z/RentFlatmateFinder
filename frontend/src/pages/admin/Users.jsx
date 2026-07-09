import { useState, useEffect } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [toggling, setToggling] = useState(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async (params = {}) => {
    setLoading(true);
    try {
      const query = new URLSearchParams();
      if (params.search || search) query.set('search', params.search || search);
      if (params.role || roleFilter) query.set('role', params.role || roleFilter);

      const { data } = await api.get(`/admin/users?${query.toString()}`);
      setUsers(data.users);
    } catch (err) {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchUsers();
  };

  const toggleStatus = async (id) => {
    setToggling(id);
    try {
      const { data } = await api.patch(`/admin/users/${id}`);
      toast.success(data.message);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update user');
    } finally {
      setToggling(null);
    }
  };

  const getRoleBadge = (role) => {
    const map = {
      tenant: 'badge-info',
      owner: 'badge-purple',
      admin: 'badge-warning',
    };
    return <span className={`badge ${map[role] || 'badge-info'}`}>{role}</span>;
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">User Management 👥</h1>
        <p className="page-subtitle">View and manage all platform users</p>
      </div>

      {/* Search/Filter */}
      <form onSubmit={handleSearch} className="glass-card" style={{ padding: '16px 20px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="form-group" style={{ flex: '1 1 200px', marginBottom: 0 }}>
            <input
              type="text"
              className="form-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email..."
            />
          </div>
          <div className="form-group" style={{ flex: '0 1 150px', marginBottom: 0 }}>
            <select
              className="form-select"
              value={roleFilter}
              onChange={(e) => { setRoleFilter(e.target.value); fetchUsers({ role: e.target.value }); }}
            >
              <option value="">All Roles</option>
              <option value="tenant">Tenants</option>
              <option value="owner">Owners</option>
              <option value="admin">Admins</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary btn-sm">🔍 Search</button>
        </div>
      </form>

      {/* Users Table */}
      {loading ? (
        <div className="loading-page"><div className="spinner"></div></div>
      ) : (
        <div className="table-container glass-card">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td style={{ color: 'var(--text-muted)' }}>#{u.id}</td>
                  <td style={{ fontWeight: 500 }}>{u.name}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{u.email}</td>
                  <td>{getRoleBadge(u.role)}</td>
                  <td>
                    <span className={`badge ${u.is_active ? 'badge-success' : 'badge-danger'}`}>
                      {u.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                  <td>
                    {u.role !== 'admin' && (
                      <button
                        onClick={() => toggleStatus(u.id)}
                        disabled={toggling === u.id}
                        className={`btn btn-sm ${u.is_active ? 'btn-danger' : 'btn-success'}`}
                      >
                        {u.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                    No users found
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
