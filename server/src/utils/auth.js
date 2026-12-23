import crypto from 'node:crypto';

/**
 * Preserves the legacy Python password hashing format:
 *   salt   = 32-char lowercase hex (16 random bytes)
 *   hashed = SHA-256(salt + password) as 64-char lowercase hex
 *
 * This ensures users migrated from campus_find.db can log in without resetting passwords.
 */
export function hashPassword(password, existingSalt = null) {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const passwordHash = crypto
    .createHash('sha256')
    .update(`${salt}${password}`, 'utf8')
    .digest('hex');

  return { passwordHash, salt };
}

/**
 * Verifies a plaintext password against the stored SHA-256 hash and salt
 * using constant-time buffer comparison to avoid timing side channels.
 */
export function verifyPassword(password, storedHash, salt) {
  if (!password || !storedHash || !salt) return false;
  const { passwordHash } = hashPassword(password, salt);

  const a = Buffer.from(passwordHash, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) return false;

  return crypto.timingSafeEqual(a, b);
}

/**
 * Validates Indian college USN / SRN / Roll Number.
 * Matches patterns like 1RV21CS042, 01FE26BCS751, FAC-PHY-402, SEC-GATE1-09, ADMIN.
 */
export function validateUsn(usn) {
  if (!usn || typeof usn !== 'string') {
    return { valid: false, error: 'USN / Roll Number is required.' };
  }
  const clean = usn.trim().toUpperCase();
  if (clean === 'CAMPUS-ADMIN' || clean === 'ADMIN') {
    return { valid: true, value: clean };
  }
  const pattern = /^(?=.*[A-Z])[A-Z0-9-]{4,20}$/;
  if (!pattern.test(clean)) {
    return {
      valid: false,
      error: 'USN must be 4-20 alphanumeric characters containing at least one letter (e.g. 1RV21CS042).',
    };
  }
  return { valid: true, value: clean };
}

/**
 * Validates basic email format.
 */
export function validateEmail(email) {
  if (!email || typeof email !== 'string') {
    return { valid: false, error: 'College email is required.' };
  }
  const clean = email.trim().toLowerCase();
  const pattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!pattern.test(clean)) {
    return {
      valid: false,
      error: 'Please enter a valid email address (e.g. student@college.edu.in).',
    };
  }
  return { valid: true, value: clean };
}

/**
 * Removes sensitive auth fields and Mongo internal keys before sending a user object to clients.
 */
export function toSafeUser(userDoc) {
  if (!userDoc) return null;
  const raw = typeof userDoc.toObject === 'function' ? userDoc.toObject() : { ...userDoc };
  const { password_hash, salt, _id, __v, ...safeUser } = raw;
  if (!safeUser.id && _id) {
    safeUser.id = String(_id);
  }
  return safeUser;
}

/**
 * Generates up to 2 uppercase avatar initials from a display name.
 */
export function buildInitials(name) {
  return String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'CF';
}

/**
 * Generates short readable IDs consistent with the existing schema (e.g. itm-482910).
 */
export function generateId(prefix) {
  const randomDigits = crypto.randomInt(100000, 999999);
  return `${prefix}-${randomDigits}`;
}
