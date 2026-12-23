import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, isReviewer, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark">CF</span>
          <span>CampusFind</span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Feed
          </NavLink>
          {isAuthenticated && !isAdmin && (
            <>
              <NavLink
                to="/report"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                Report Item
              </NavLink>
              <NavLink
                to="/claims"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                My Claims
              </NavLink>
            </>
          )}
          {isReviewer && (
            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Admin Desk
            </NavLink>
          )}
        </nav>

        <div className="nav-user">
          {isAuthenticated ? (
            <>
              <div className="user-meta">
                <span className="user-name">{user.name}</span>
                <span className="user-role">
                  {user.usn} · {user.role}
                </span>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
                Sign out
              </button>
            </>
          ) : (
            <Link to="/login" className="btn btn-primary btn-sm">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
