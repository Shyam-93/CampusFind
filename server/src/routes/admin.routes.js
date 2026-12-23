import { Router } from 'express';
import mongoose from 'mongoose';
import {
  ActivityLog,
  Claim,
  CLAIM_STATUSES,
  Item,
  User,
  mapId,
} from '../models/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { deleteItemWithCleanup } from '../utils/itemCleanup.js';

const router = Router();

const VALID_CLAIM_STATUSES = new Set(CLAIM_STATUSES);
const STATUS_SORT_RANK = { pending: 0, approved: 1, rejected: 2 };

function buildIdFilter(rawId) {
  const id = String(rawId || '').trim();
  if (mongoose.isValidObjectId(id)) {
    return { $or: [{ id }, { _id: id }] };
  }
  return { id };
}

// Every admin route requires authentication + admin or security role.
router.use(requireAuth, requireRole(['admin', 'security']));

/**
 * GET /api/admin/claims
 * Returns claims merged with item details, including `secret_verification_hint`
 * so reviewers can compare it against `verification_answer`.
 */
router.get('/claims', async (req, res, next) => {
  try {
    const status = String(req.query.status || '').trim().toLowerCase();
    const filter = {};

    if (status && status !== 'all') {
      if (!VALID_CLAIM_STATUSES.has(status)) {
        return res.status(400).json({ error: 'Invalid status filter.' });
      }
      filter.status = status;
    }

    const claimDocs = await Claim.find(filter).sort({ created_at: -1 }).lean();
    if (claimDocs.length === 0) {
      return res.json({ claims: [] });
    }

    const itemIds = [...new Set(claimDocs.map((c) => c.item_id))];
    const itemDocs = await Item.find({ id: { $in: itemIds } })
      .select(
        '+secret_verification_hint id title type status category location custody_location reported_by_email reported_by_name'
      )
      .lean();
    const itemsById = new Map(itemDocs.map((item) => [item.id, item]));

    const claims = claimDocs
      .map((doc) => {
        const item = itemsById.get(doc.item_id);
        if (!item) return null;
        const claim = mapId(doc);
        return {
          id: claim.id,
          item_id: claim.item_id,
          claimant_name: claim.claimant_name,
          claimant_email: claim.claimant_email,
          claimant_phone: claim.claimant_phone,
          claimant_usn: claim.claimant_usn,
          claimant_role: claim.claimant_role,
          proof_details: claim.proof_details,
          verification_answer: claim.verification_answer,
          proof_image_url: claim.proof_image_url,
          status: claim.status,
          created_at: claim.created_at,
          reviewed_at: claim.reviewed_at,
          reviewer_email: claim.reviewer_email,
          reviewer_notes: claim.reviewer_notes,
          item_title: item.title,
          item_type: item.type,
          item_status: item.status,
          item_category: item.category,
          item_location: item.location,
          custody_location: item.custody_location,
          secret_verification_hint: item.secret_verification_hint ?? null,
          reported_by_email: item.reported_by_email ?? null,
          reported_by_name: item.reported_by_name ?? null,
        };
      })
      .filter(Boolean)
      .sort((a, b) => {
        const rankDiff = (STATUS_SORT_RANK[a.status] ?? 99) - (STATUS_SORT_RANK[b.status] ?? 99);
        if (rankDiff !== 0) return rankDiff;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });

    return res.json({ claims });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/admin/claims/:id/review
 * Approves or rejects a pending claim using an atomic status transition
 * so concurrent reviews cannot race (works on standalone and replica-set MongoDB).
 */
router.post('/claims/:id/review', async (req, res, next) => {
  try {
    const decision = String(req.body.decision || '').trim().toLowerCase();
    const reviewerNotes = String(req.body.reviewer_notes || '').trim() || null;

    if (decision !== 'approved' && decision !== 'rejected') {
      return res.status(400).json({
        error: 'Decision must be either "approved" or "rejected".',
      });
    }

    const idFilter = buildIdFilter(req.params.id);
    const now = new Date();

    // Atomically transition only if status is currently 'pending'.
    const updatedClaim = await Claim.findOneAndUpdate(
      { ...idFilter, status: 'pending' },
      {
        $set: {
          status: decision,
          reviewed_at: now,
          reviewer_email: req.user.email,
          reviewer_notes: reviewerNotes,
        },
      },
      { returnDocument: 'after' }
    ).lean();

    if (!updatedClaim) {
      const existing = await Claim.findOne(idFilter).select('status').lean();
      if (!existing) {
        return res.status(404).json({ error: 'Claim not found.' });
      }
      return res.status(409).json({
        error: `Claim has already been ${existing.status}.`,
      });
    }

    const item = await Item.findOne({ id: updatedClaim.item_id })
      .select('id title reported_by_email contact_email')
      .lean();
    const itemTitle = item?.title || updatedClaim.item_id;

    if (decision === 'approved') {
      // Auto-reject other pending claims for the same item.
      const autoRejected = await Claim.updateMany(
        {
          item_id: updatedClaim.item_id,
          id: { $ne: updatedClaim.id },
          status: 'pending',
        },
        {
          $set: {
            status: 'rejected',
            reviewed_at: now,
            reviewer_email: req.user.email,
            reviewer_notes: 'Auto-rejected because another claim for this item was approved.',
          },
        }
      );

      // Mark item as returned and set returned_at.
      await Item.updateOne(
        { id: updatedClaim.item_id },
        { $set: { status: 'returned', returned_at: now } }
      );

      // Increment reporter recovery count and sustainability points.
      const reporterEmail = item?.reported_by_email || item?.contact_email;
      if (reporterEmail) {
        await User.updateOne(
          { email: String(reporterEmail).toLowerCase() },
          { $inc: { items_recovered_count: 1, sustainability_points: 50 } }
        );
      }

      const rejectedCount = autoRejected.modifiedCount || 0;
      const extraNote =
        rejectedCount > 0
          ? ` (${rejectedCount} other pending claim(s) auto-rejected.)`
          : '';

      await ActivityLog.create({
        item_id: updatedClaim.item_id,
        action_type: 'claim_approved',
        description: `Approved claim by ${updatedClaim.claimant_name} (${updatedClaim.claimant_usn}) for '${itemTitle}'.${extraNote}`,
        performed_by: req.user.email,
      });
    } else {
      const reasonSuffix = reviewerNotes ? ` Notes: ${reviewerNotes}` : '';
      await ActivityLog.create({
        item_id: updatedClaim.item_id,
        action_type: 'claim_rejected',
        description: `Rejected claim by ${updatedClaim.claimant_name} (${updatedClaim.claimant_usn}) for '${itemTitle}'.${reasonSuffix}`,
        performed_by: req.user.email,
      });
    }

    return res.json({
      message: `Claim ${decision} successfully.`,
      claim: mapId(updatedClaim),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * DELETE /api/admin/items/:id
 * Deletes an item, cleans up related claims, logs, and local uploads.
 */
router.delete('/items/:id', async (req, res, next) => {
  try {
    const result = await deleteItemWithCleanup(req.params.id, req.user, {
      allowSecurity: true,
    });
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

/**
 * GET /api/admin/activity
 * Returns recent audit trail entries.
 */
router.get('/activity', async (req, res, next) => {
  try {
    const rawLimit = Number.parseInt(req.query.limit, 10);
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 200) : 50;

    const docs = await ActivityLog.find()
      .sort({ created_at: -1, _id: -1 })
      .limit(limit)
      .lean();

    return res.json({ activity: docs.map(mapId) });
  } catch (err) {
    return next(err);
  }
});

export default router;
