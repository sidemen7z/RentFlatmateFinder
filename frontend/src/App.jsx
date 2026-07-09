import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import TenantDashboard from './pages/tenant/Dashboard';
import TenantProfile from './pages/tenant/Profile';
import BrowseListings from './pages/tenant/BrowseListings';
import TenantInterests from './pages/tenant/MyInterests';
import OwnerDashboard from './pages/owner/Dashboard';
import CreateListing from './pages/owner/CreateListing';
import MyListings from './pages/owner/MyListings';
import OwnerInterests from './pages/owner/IncomingInterests';
import ChatPage from './pages/Chat';
import AdminDashboard from './pages/admin/Dashboard';
import AdminUsers from './pages/admin/Users';
import AdminListings from './pages/admin/Listings';

export default function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-page">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          {/* Public */}
          <Route path="/" element={user ? <Navigate to={
            user.role === 'admin' ? '/admin' :
            user.role === 'owner' ? '/owner/dashboard' : '/tenant/dashboard'
          } /> : <Landing />} />
          <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
          <Route path="/register" element={user ? <Navigate to="/" /> : <Register />} />

          {/* Tenant */}
          <Route path="/tenant/dashboard" element={
            <ProtectedRoute roles={['tenant']}><TenantDashboard /></ProtectedRoute>
          } />
          <Route path="/tenant/profile" element={
            <ProtectedRoute roles={['tenant']}><TenantProfile /></ProtectedRoute>
          } />
          <Route path="/tenant/listings" element={
            <ProtectedRoute roles={['tenant']}><BrowseListings /></ProtectedRoute>
          } />
          <Route path="/tenant/interests" element={
            <ProtectedRoute roles={['tenant']}><TenantInterests /></ProtectedRoute>
          } />

          {/* Owner */}
          <Route path="/owner/dashboard" element={
            <ProtectedRoute roles={['owner']}><OwnerDashboard /></ProtectedRoute>
          } />
          <Route path="/owner/listings/new" element={
            <ProtectedRoute roles={['owner']}><CreateListing /></ProtectedRoute>
          } />
          <Route path="/owner/listings/edit/:id" element={
            <ProtectedRoute roles={['owner']}><CreateListing /></ProtectedRoute>
          } />
          <Route path="/owner/listings" element={
            <ProtectedRoute roles={['owner']}><MyListings /></ProtectedRoute>
          } />
          <Route path="/owner/interests" element={
            <ProtectedRoute roles={['owner']}><OwnerInterests /></ProtectedRoute>
          } />

          {/* Chat — accessible to both tenant and owner */}
          <Route path="/chat/:interestId" element={
            <ProtectedRoute roles={['tenant', 'owner']}><ChatPage /></ProtectedRoute>
          } />

          {/* Admin */}
          <Route path="/admin" element={
            <ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>
          } />
          <Route path="/admin/users" element={
            <ProtectedRoute roles={['admin']}><AdminUsers /></ProtectedRoute>
          } />
          <Route path="/admin/listings" element={
            <ProtectedRoute roles={['admin']}><AdminListings /></ProtectedRoute>
          } />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </>
  );
}
