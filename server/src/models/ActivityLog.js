import mongoose from 'mongoose';
import { applyBaseTransform } from './transforms.js';

const activityLogSchema = new mongoose.Schema(
  {
    // Preserves imported legacy numeric primary key for idempotent migrations.
    legacy_id: {
      type: Number,
      default: undefined,
    },
    item_id: {
      type: String,
      trim: true,
      maxlength: 32,
      default: null,
    },
    action_type: {
      type: String,
      required: true,
      trim: true,
      maxlength: 64,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    performed_by: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },
    created_at: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: 'activity_log',
    timestamps: false,
  }
);

activityLogSchema.index({ item_id: 1 });
activityLogSchema.index({ created_at: -1 });
activityLogSchema.index({ legacy_id: 1 }, { unique: true, sparse: true });

applyBaseTransform(activityLogSchema);

const ActivityLog =
  mongoose.models.ActivityLog || mongoose.model('ActivityLog', activityLogSchema);

export default ActivityLog;
