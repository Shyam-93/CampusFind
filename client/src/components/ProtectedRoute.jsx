import { Navigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({
  children,
  allowedRoles,
  disallowRoles,
  redirectDisallowedTo = '/admin',
}) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
        Checking session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (disallowRoles && disallowRoles.includes(user.role)) {
    return <Navigate to={redirectDisallowedTo} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return (
      <div className="empty-state">
        <h3>Access restricted</h3>
        <p style={{ margin: '8px 0 16px' }}>
          This page requires one of the following roles: {allowedRoles.join(', ')}. Your account role is{' '}
          <strong>{user.role}</strong>.
        </p>
        <Link to="/" className="btn btn-secondary btn-sm">
          Back to Feed
        </Link>
      </div>
    );
  }

  return children;
}
