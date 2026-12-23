import { useState } from 'react';
import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { isAuthenticated, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [mode, setMode] = useState('login');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [loginForm, setLoginForm] = useState({
    identifier: '',
    password: '',
  });

  const [registerForm, setRegisterForm] = useState({
    name: '',
    email: '',
    usn: '',
    role: 'student',
    department: '',
    phone: '',
    password: '',
  });

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(loginForm.identifier.trim(), loginForm.password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register({
        ...registerForm,
        name: registerForm.name.trim(),
        email: registerForm.email.trim(),
        usn: registerForm.usn.trim().toUpperCase(),
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="card">
        <h1 className="page-title" style={{ marginBottom: 4 }}>
          {mode === 'login' ? 'Sign in to CampusFind' : 'Create campus account'}
        </h1>
        <p className="page-subtitle" style={{ marginBottom: 16 }}>
          {mode === 'login'
            ? 'Use your college email or USN to report items and manage claims.'
            : 'Register with your college email and USN / roll number.'}
        </p>

        <div className="tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Register
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {mode === 'login' ? (
          <form onSubmit={handleLogin} className="stack">
            <div className="field">
              <label htmlFor="login-identifier">College Email or USN</label>
              <input
                id="login-identifier"
                className="input"
                type="text"
                required
                placeholder="e.g. student@college.edu.in or 1RV21CS042"
                value={loginForm.identifier}
                onChange={(e) => setLoginForm({ ...loginForm, identifier: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                className="input"
                type="password"
                required
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="stack">
            <div className="field">
              <label htmlFor="reg-name">Full Name</label>
              <input
                id="reg-name"
                className="input"
                type="text"
                required
                value={registerForm.name}
                onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="reg-email">College Email</label>
              <input
                id="reg-email"
                className="input"
                type="email"
                required
                placeholder="student@college.edu.in"
                value={registerForm.email}
                onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
              />
            </div>

            <div className="form-grid">
              <div className="field">
                <label htmlFor="reg-usn">USN / Roll Number</label>
                <input
                  id="reg-usn"
                  className="input"
                  type="text"
                  required
                  placeholder="1RV21CS042"
                  value={registerForm.usn}
                  onChange={(e) => setRegisterForm({ ...registerForm, usn: e.target.value })}
                />
              </div>

              <div className="field">
                <label htmlFor="reg-role">Role</label>
                <select
                  id="reg-role"
                  className="select"
                  value={registerForm.role}
                  onChange={(e) => setRegisterForm({ ...registerForm, role: e.target.value })}
                >
                  <option value="student">Student</option>
                  <option value="staff">Staff / Faculty</option>
                </select>
              </div>
            </div>

            <div className="form-grid">
              <div className="field">
                <label htmlFor="reg-dept">Department</label>
                <input
                  id="reg-dept"
                  className="input"
                  type="text"
                  placeholder="e.g. CSE"
                  value={registerForm.department}
                  onChange={(e) => setRegisterForm({ ...registerForm, department: e.target.value })}
                />
              </div>

              <div className="field">
                <label htmlFor="reg-phone">Phone (optional)</label>
                <input
                  id="reg-phone"
                  className="input"
                  type="tel"
                  placeholder="+91 98XXXXXXXX"
                  value={registerForm.phone}
                  onChange={(e) => setRegisterForm({ ...registerForm, phone: e.target.value })}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="reg-password">Password</label>
              <input
                id="reg-password"
                className="input"
                type="password"
                minLength={6}
                required
                placeholder="Minimum 6 characters"
                value={registerForm.password}
                onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
