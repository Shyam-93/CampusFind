import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';
import {
  buildInitials,
  hashPassword,
  toSafeUser,
  validateEmail,
  validateUsn,
  verifyPassword,
} from '../utils/auth.js';

const router = Router();

function signAccessToken(user) {
  return jwt.sign(
    {
      email: user.email,
      usn: user.usn,
      name: user.name,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

/**
 * POST /api/auth/register
 * Creates a new student or staff account with legacy-compatible SHA-256 salted hash.
 */
router.post('/register', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const department = String(req.body.department || '').trim() || null;
    const phone = String(req.body.phone || '').trim() || null;
    const password = String(req.body.password || '');

    // Self-registration is limited to non-privileged roles.
    const requestedRole = String(req.body.role || 'student').toLowerCase();
    const role = requestedRole === 'staff' ? 'staff' : 'student';

    if (name.length < 2 || name.length > 120) {
      return res.status(400).json({ error: 'Full name must be between 2 and 120 characters.' });
    }

    const emailCheck = validateEmail(req.body.email);
    if (!emailCheck.valid) {
      return res.status(400).json({ error: emailCheck.error });
    }

    const usnCheck = validateUsn(req.body.usn);
    if (!usnCheck.valid) {
      return res.status(400).json({ error: usnCheck.error });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const email = emailCheck.value;
    const usn = usnCheck.value;

    const existingEmail = await User.findOne({ email }).select('_id').lean();
    if (existingEmail) {
      return res.status(409).json({
        error: `An account with email '${email}' already exists. Please sign in.`,
      });
    }

    const existingUsn = await User.findOne({ usn }).select('_id').lean();
    if (existingUsn) {
      return res.status(409).json({
        error: `An account with USN '${usn}' already exists.`,
      });
    }

    const { passwordHash, salt } = hashPassword(password);
    const initials = buildInitials(name);

    const created = await User.create({
      email,
      usn,
      name,
      role,
      department,
      phone,
      password_hash: passwordHash,
      salt,
      avatar_initials: initials,
      items_reported_count: 0,
      items_recovered_count: 0,
      sustainability_points: 50,
    });

    const user = toSafeUser(created);
    const token = signAccessToken(user);

    return res.status(201).json({
      message: 'Account registered successfully.',
      token,
      user,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'An account with this email or USN already exists.' });
    }
    return next(err);
  }
});

/**
 * POST /api/auth/login
 * Authenticates via email or USN and returns JWT + safe user profile.
 */
router.post('/login', async (req, res, next) => {
  try {
    const identifier = String(
      req.body.identifier || req.body.email || req.body.usn || ''
    ).trim();
    const password = String(req.body.password || '');

    if (!identifier || !password) {
      return res.status(400).json({ error: 'Email or USN and password are required.' });
    }

    const userDoc = await User.findOne({
      $or: [
        { email: identifier.toLowerCase() },
        { usn: identifier.toUpperCase() },
      ],
    }).select('+password_hash +salt');

    if (!userDoc) {
      return res.status(401).json({ error: 'Invalid email/USN or password.' });
    }

    const isValid = verifyPassword(password, userDoc.password_hash, userDoc.salt);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid email/USN or password.' });
    }

    const user = toSafeUser(userDoc);
    const token = signAccessToken(user);

    return res.json({
      message: `Welcome back, ${user.name}.`,
      token,
      user,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/auth/me
 * Protected endpoint returning the currently signed-in user's profile.
 */
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const userDoc = await User.findOne({ email: req.user.email.toLowerCase() });

    if (!userDoc) {
      return res.status(404).json({ error: 'User account not found.' });
    }

    return res.json({ user: toSafeUser(userDoc) });
  } catch (err) {
    return next(err);
  }
});

export default router;
