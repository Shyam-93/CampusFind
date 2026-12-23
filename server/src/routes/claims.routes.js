import { Router } from 'express';
import mongoose from 'mongoose';
import { ActivityLog, Claim, Item, User, mapId } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';
import { generateId } from '../utils/auth.js';

const router = Router();

function buildItemIdFilter(rawId) {
  const id = String(rawId || '').trim();
  if (mongoose.isValidObjectId(id)) {
    return { $or: [{ id }, { _id: id }] };
  }
  return { id };
}

/**
 * POST /api/items/:id/claims
 * Protected: submits a pending claim on an active item and records activity.
 */
router.post('/items/:id/claims', requireAuth, async (req, res, next) => {
  try {
    const proofDetails = String(req.body.proof_details || '').trim();
    const verificationAnswer = String(req.body.verification_answer || '').trim() || null;
    const proofImageUrl = String(req.body.proof_image_url || '').trim() || null;

    if (!proofDetails) {
      return res.status(400).json({ error: 'Proof details are required to submit a claim.' });
    }

    const item = await Item.findOne(buildItemIdFilter(req.params.id))
      .select('id title status')
      .lean();

    if (!item) {
      return res.status(404).json({ error: 'Item not found.' });
    }

    if (item.status !== 'active') {
      return res.status(409).json({
        error: `This item cannot be claimed because its status is "${item.status}".`,
      });
    }

    const claimantEmail = String(req.user.email || '').trim().toLowerCase();
    const existingClaim = await Claim.findOne({
      item_id: item.id,
      claimant_email: claimantEmail,
      status: 'pending',
    })
      .select('_id')
      .lean();

    if (existingClaim) {
      return res.status(409).json({
        error: 'You already have a pending claim for this item.',
      });
    }

    const userDoc = await User.findOne({ email: claimantEmail })
      .select('email usn name role phone')
      .lean();
    const claimant = userDoc || req.user;
    const claimantPhone = String(req.body.claimant_phone || claimant.phone || '').trim() || null;
    const claimId = generateId('clm');

    const createdClaim = await Claim.create({
      id: claimId,
      item_id: item.id,
      claimant_name: claimant.name,
      claimant_email: claimant.email,
      claimant_phone: claimantPhone,
      claimant_usn: claimant.usn,
      claimant_role: claimant.role,
      proof_details: proofDetails,
      verification_answer: verificationAnswer,
      proof_image_url: proofImageUrl,
      status: 'pending',
    });

    await ActivityLog.create({
      item_id: item.id,
      action_type: 'claim_submitted',
      description: `${claimant.name} (${claimant.usn}) submitted a claim for '${item.title}'.`,
      performed_by: claimant.email,
    });

    return res.status(201).json({
      message: 'Claim submitted for review.',
      claim: mapId(createdClaim),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/claims/mine
 * Protected: returns claims submitted by the authenticated user merged with item summary.
 */
router.get('/claims/mine', requireAuth, async (req, res, next) => {
  try {
    const claimantEmail = String(req.user.email || '').trim().toLowerCase();
    const claimDocs = await Claim.find({ claimant_email: claimantEmail })
      .sort({ created_at: -1 })
      .lean();

    if (claimDocs.length === 0) {
      return res.json({ claims: [] });
    }

    const itemIds = [...new Set(claimDocs.map((c) => c.item_id))];
    const itemDocs = await Item.find({ id: { $in: itemIds } })
      .select('id title type status category location custody_location')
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
        };
      })
      .filter(Boolean);

    return res.json({ claims });
  } catch (err) {
    return next(err);
  }
});

export default router;
