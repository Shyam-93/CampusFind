import jwt from 'jsonwebtoken';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured.');
  }
  return secret;
}

/**
 * Extracts and verifies a Bearer JWT from the Authorization header.
 * Returns the decoded payload or null if absent/invalid.
 */
function parseToken(req) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  return jwt.verify(token, getJwtSecret());
}

/**
 * Requires a valid JWT. Returns 401 if unauthenticated.
 */
export function requireAuth(req, res, next) {
  try {
    const payload = parseToken(req);
    if (!payload) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }
    req.user = {
      email: payload.email,
      usn: payload.usn,
      name: payload.name,
      role: payload.role,
    };
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError' || err.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid or expired session token. Please sign in again.' });
    }
    return next(err);
  }
}

/**
 * Attaches req.user if a valid Bearer token is provided,
 * otherwise proceeds anonymously without error.
 */
export function optionalAuth(req, _res, next) {
  try {
    const payload = parseToken(req);
    if (payload) {
      req.user = {
        email: payload.email,
        usn: payload.usn,
        name: payload.name,
        role: payload.role,
      };
    }
  } catch {
    // Treat invalid/expired tokens as anonymous on public endpoints.
    req.user = null;
  }
  return next();
}

/**
 * Restricts access to users holding one of the allowed roles.
 * Must be placed after requireAuth.
 */
export function requireRole(allowedRoles = []) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Forbidden: you do not have permission to access this resource.',
      });
    }
    return next();
  };
}
