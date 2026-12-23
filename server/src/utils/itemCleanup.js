import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { ActivityLog, Claim, Item } from '../models/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

export function buildItemIdFilter(rawId) {
  const id = String(rawId || '').trim();
  if (mongoose.isValidObjectId(id)) {
    return { $or: [{ id }, { _id: id }] };
  }
  return { id };
}

function removeUploadedImageIfLocal(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string') return;
  const trimmed = imageUrl.trim();
  if (!trimmed.startsWith('/uploads/')) return;

  const filename = path.basename(trimmed);
  if (!filename) return;

  const filePath = path.resolve(UPLOADS_DIR, filename);
  // Ensure resolved path stays strictly inside UPLOADS_DIR.
  if (!filePath.startsWith(UPLOADS_DIR + path.sep)) return;

  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
}

/**
 * Deletes an item, cleans up related claims, activity logs, and local uploaded
 * image files, and records an audit entry for the deletion.
 *
 * Returns `{ status, error }` on failure or `{ deletedId, title }` on success.
 */
export async function deleteItemWithCleanup(rawItemId, actorUser, { allowSecurity = false } = {}) {
  const item = await Item.findOne(buildItemIdFilter(rawItemId))
    .select('id title type image_url reported_by_email contact_email')
    .lean();

  if (!item) {
    return { status: 404, error: 'Item not found.' };
  }

  const role = String(actorUser?.role || '').toLowerCase();
  const actorEmail = String(actorUser?.email || '').trim().toLowerCase();
  const isOwner =
    Boolean(actorEmail) &&
    (actorEmail === String(item.reported_by_email || '').trim().toLowerCase() ||
      actorEmail === String(item.contact_email || '').trim().toLowerCase());

  const isAuthorized =
    role === 'admin' || (allowSecurity && role === 'security') || isOwner;

  if (!isAuthorized) {
    return {
      status: 403,
      error: 'Forbidden: only admins or the item reporter can delete this listing.',
    };
  }

  await Item.deleteOne({ id: item.id });
  await Claim.deleteMany({ item_id: item.id });
  await ActivityLog.deleteMany({ item_id: item.id });
  removeUploadedImageIfLocal(item.image_url);

  await ActivityLog.create({
    item_id: null,
    action_type: 'deleted',
    description: `Deleted ${String(item.type || '').toUpperCase()} item report: '${item.title}' (${item.id}).`,
    performed_by: actorUser.email,
  });

  return { deletedId: item.id, title: item.title };
}
