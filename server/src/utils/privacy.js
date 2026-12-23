const PRIVILEGED_ROLES = new Set(['admin', 'security']);

/**
 * Returns true if the requester owns the item or is admin/security.
 */
export function canViewPrivateContact(item, user) {
  if (!user) return false;
  if (PRIVILEGED_ROLES.has(user.role)) return true;

  const reqEmail = String(user.email || '').trim().toLowerCase();
  const ownerEmail = String(item.reported_by_email || '').trim().toLowerCase();
  const contactEmail = String(item.contact_email || '').trim().toLowerCase();

  return Boolean(reqEmail && (reqEmail === ownerEmail || reqEmail === contactEmail));
}

/**
 * Sanitizes an item document for public/non-admin responses:
 * - Maps `_id` to `id` when no custom string `id` is present and strips `_id` / `__v`
 * - ALWAYS strips `secret_verification_hint`
 * - Masks/omits `contact_phone` when `is_phone_private` is true / 1
 *   unless the requester is the item owner, admin, or security.
 */
export function sanitizePublicItem(doc, user = null) {
  if (!doc) return null;

  const raw = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const { secret_verification_hint, _id, __v, ...item } = raw;
  if (!item.id && _id) {
    item.id = String(_id);
  }
  const isPrivate = item.is_phone_private === true || Number(item.is_phone_private) === 1;
  const canSeePhone = !isPrivate || canViewPrivateContact(item, user);

  return {
    ...item,
    is_phone_private: isPrivate ? 1 : 0,
    is_phone_hidden: !canSeePhone && Boolean(item.contact_phone),
    contact_phone: canSeePhone ? item.contact_phone : null,
  };
}

/**
 * Category valuation lookup used for SDG 12 impact estimates on new reports.
 */
const CATEGORY_ESTIMATES = {
  Calculators: { valueInr: 1500.0, co2Kg: 8.0 },
  'ID Cards & Passes': { valueInr: 350.0, co2Kg: 2.0 },
  'Mobile Phones & Earbuds': { valueInr: 6500.0, co2Kg: 35.0 },
  'Hostel & Vehicle Keys': { valueInr: 350.0, co2Kg: 2.5 },
  'Lab Manuals & Observation Books': { valueInr: 300.0, co2Kg: 3.5 },
  'Stationery & Drawing Drafters': { valueInr: 700.0, co2Kg: 5.0 },
  'Backpacks & Bottles': { valueInr: 950.0, co2Kg: 10.0 },
  'Wallets & Metro Passes': { valueInr: 850.0, co2Kg: 5.0 },
  Others: { valueInr: 400.0, co2Kg: 3.0 },
};

export function getCategoryEstimate(category) {
  return CATEGORY_ESTIMATES[category] || { valueInr: 500.0, co2Kg: 4.0 };
}
