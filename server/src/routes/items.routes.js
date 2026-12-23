import { Router } from 'express';
import mongoose from 'mongoose';
import { ActivityLog, Item, ITEM_STATUSES, ITEM_TYPES, User } from '../models/index.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { generateId } from '../utils/auth.js';
import { deleteItemWithCleanup } from '../utils/itemCleanup.js';
import {
  canViewPrivateContact,
  getCategoryEstimate,
  sanitizePublicItem,
} from '../utils/privacy.js';

const router = Router();

const VALID_TYPES = new Set(ITEM_TYPES);
const VALID_STATUSES = new Set(ITEM_STATUSES);

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildItemIdFilter(rawId) {
  const id = String(rawId || '').trim();
  if (mongoose.isValidObjectId(id)) {
    return { $or: [{ id }, { _id: id }] };
  }
  return { id };
}

/**
 * GET /api/items
 * Public catalog with parameterized filtering by type, category, status, and search query q.
 */
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const filter = {};

    const type = String(req.query.type || '').trim().toLowerCase();
    if (type && type !== 'all') {
      if (!VALID_TYPES.has(type)) {
        return res.status(400).json({ error: 'Invalid type filter. Use "lost" or "found".' });
      }
      filter.type = type;
    }

    const category = String(req.query.category || '').trim();
    if (category && category !== 'all') {
      filter.category = category;
    }

    const status = String(req.query.status || '').trim().toLowerCase();
    if (status && status !== 'all') {
      if (!VALID_STATUSES.has(status)) {
        return res.status(400).json({ error: 'Invalid status filter.' });
      }
      filter.status = status;
    }

    const q = String(req.query.q || '').trim();
    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i');
      filter.$or = [
        { title: regex },
        { description: regex },
        { location: regex },
        { category: regex },
        { contact_name: regex },
        { contact_usn: regex },
      ];
    }

    // `secret_verification_hint` is excluded by default via schema `select: false`.
    const docs = await Item.find(filter).sort({ created_at: -1 }).lean();
    const items = docs.map((doc) => sanitizePublicItem(doc, req.user));

    return res.json({ items });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/items/:id
 * Public item detail view applying the exact same privacy rules.
 */
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const doc = await Item.findOne(buildItemIdFilter(req.params.id)).lean();

    if (!doc) {
      return res.status(404).json({ error: 'Item not found.' });
    }

    return res.json({ item: sanitizePublicItem(doc, req.user) });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/items
 * Protected: creates a new lost/found report, increments user report count, and logs activity.
 */
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const type = String(req.body.type || '').trim().toLowerCase();
    const title = String(req.body.title || '').trim();
    const category = String(req.body.category || '').trim();
    const description = String(req.body.description || '').trim();
    const location = String(req.body.location || '').trim();
    const locationDetail = String(req.body.location_detail || '').trim() || null;
    const dateOccurred =
      String(req.body.date_occurred || '').trim() || new Date().toISOString().slice(0, 10);
    const timeOccurred = String(req.body.time_occurred || '').trim() || null;
    const custodyLocation = String(req.body.custody_location || '').trim() || null;
    const imageUrl = String(req.body.image_url || '').trim() || null;
    const reward = String(req.body.reward || '').trim() || null;
    const secretHint = String(req.body.secret_verification_hint || '').trim() || null;
    const isPhonePrivate = Boolean(req.body.is_phone_private);

    if (!VALID_TYPES.has(type)) {
      return res.status(400).json({ error: 'Type must be "lost" or "found".' });
    }
    if (!title || title.length > 200) {
      return res.status(400).json({ error: 'Title is required (max 200 characters).' });
    }
    if (!category || category.length > 100) {
      return res.status(400).json({ error: 'Category is required (max 100 characters).' });
    }
    if (!description) {
      return res.status(400).json({ error: 'Description is required.' });
    }
    if (!location || location.length > 200) {
      return res.status(400).json({ error: 'Location is required (max 200 characters).' });
    }

    const userDoc = await User.findOne({ email: req.user.email.toLowerCase() })
      .select('email usn name role phone')
      .lean();
    const reporter = userDoc || req.user;
    const contactPhone = String(req.body.contact_phone || reporter.phone || '').trim() || null;

    const itemId = generateId('itm');
    const { valueInr, co2Kg } = getCategoryEstimate(category);

    const createdItem = await Item.create({
      id: itemId,
      type,
      title,
      category,
      description,
      location,
      location_detail: locationDetail,
      date_occurred: dateOccurred,
      time_occurred: timeOccurred,
      custody_location: custodyLocation,
      image_url: imageUrl,
      contact_name: reporter.name,
      contact_email: reporter.email,
      contact_phone: contactPhone,
      contact_usn: reporter.usn,
      is_phone_private: isPhonePrivate,
      reward,
      secret_verification_hint: secretHint,
      status: 'active',
      reported_by_email: reporter.email,
      reported_by_name: reporter.name,
      reported_by_role: reporter.role,
      estimated_value_inr: valueInr,
      kg_co2_saved: co2Kg,
    });

    await User.updateOne(
      { email: String(reporter.email).toLowerCase() },
      { $inc: { items_reported_count: 1, sustainability_points: 20 } }
    );

    const actionWord = type === 'lost' ? 'reported Lost' : 'registered Found';
    await ActivityLog.create({
      item_id: itemId,
      action_type: 'registered',
      description: `${reporter.name} ${actionWord} item: ${title}`,
      performed_by: reporter.email,
    });

    return res.status(201).json({
      message: 'Item reported successfully.',
      item: sanitizePublicItem(createdItem, req.user),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/items/:id/status
 * Protected: only item owner, admin, or security may change item status.
 */
router.patch('/:id/status', requireAuth, async (req, res, next) => {
  try {
    const newStatus = String(req.body.status || '').trim().toLowerCase();
    if (!VALID_STATUSES.has(newStatus)) {
      return res.status(400).json({
        error: 'Invalid status. Must be active, claimed, returned, or cancelled.',
      });
    }

    const item = await Item.findOne(buildItemIdFilter(req.params.id));
    if (!item) {
      return res.status(404).json({ error: 'Item not found.' });
    }

    if (!canViewPrivateContact(item, req.user)) {
      return res.status(403).json({
        error: 'Forbidden: only the item reporter, security, or admin can update status.',
      });
    }

    item.status = newStatus;
    item.returned_at = newStatus === 'returned' ? new Date() : null;
    await item.save();

    await ActivityLog.create({
      item_id: item.id,
      action_type: newStatus,
      description: `Item '${item.title}' marked as ${newStatus.toUpperCase()} by ${req.user.name}.`,
      performed_by: req.user.email,
    });

    return res.json({
      message: `Item status updated to ${newStatus}.`,
      item: sanitizePublicItem(item, req.user),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * DELETE /api/items/:id
 * Protected: admins may delete any listing; non-admin users may only delete their own.
 */
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const result = await deleteItemWithCleanup(req.params.id, req.user);
    if (result.error) {
      return res.status(result.status).json({ error: result.error });
    }

    return res.json({
      message: 'Item deleted successfully.',
      deleted_id: result.deletedId,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
