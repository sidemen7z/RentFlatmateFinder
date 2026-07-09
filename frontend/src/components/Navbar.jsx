import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => location.pathname.startsWith(path) ? 'navbar-link active' : 'navbar-link';

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          <span className="navbar-brand-icon">🏠</span>
          <span className="navbar-brand-gradient">RentFinder</span>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {!user ? (
            <ul className="navbar-nav">
              <li><Link to="/login" className={isActive('/login')}>Login</Link></li>
              <li><Link to="/register" className="btn btn-primary btn-sm">Get Started</Link></li>
            </ul>
          ) : (
            <>
              <ul className="navbar-nav">
                {user.role === 'tenant' && (
                  <>
                    <li><Link to="/tenant/dashboard" className={isActive('/tenant/dashboard')}>Dashboard</Link></li>
                    <li><Link to="/tenant/listings" className={isActive('/tenant/listings')}>Browse</Link></li>
                    <li><Link to="/tenant/interests" className={isActive('/tenant/interests')}>My Interests</Link></li>
                  </>
                )}
                {user.role === 'owner' && (
                  <>
                    <li><Link to="/owner/dashboard" className={isActive('/owner/dashboard')}>Dashboard</Link></li>
                    <li><Link to="/owner/listings" className={isActive('/owner/listings')}>My Listings</Link></li>
                    <li><Link to="/owner/interests" className={isActive('/owner/interests')}>Interests</Link></li>
                  </>
                )}
                {user.role === 'admin' && (
                  <>
                    <li><Link to="/admin" className={isActive('/admin')}>Dashboard</Link></li>
                    <li><Link to="/admin/users" className={isActive('/admin/users')}>Users</Link></li>
                    <li><Link to="/admin/listings" className={isActive('/admin/listings')}>Listings</Link></li>
                  </>
                )}
              </ul>

              <div className="navbar-user">
                <div className="navbar-avatar">
                  {user.name?.charAt(0).toUpperCase()}
                </div>
                <button onClick={handleLogout} className="btn btn-ghost btn-sm">
                  Logout
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
