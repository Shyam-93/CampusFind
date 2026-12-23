import mongoose from 'mongoose';
import { validateEmail } from '../utils/auth.js';
import { USER_ROLES } from './User.js';
import { applyBaseTransform } from './transforms.js';

export const CLAIM_STATUSES = ['pending', 'approved', 'rejected'];

const claimSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 32,
    },
    item_id: {
      type: String,
      required: true,
      trim: true,
      maxlength: 32,
    },
    claimant_name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    claimant_email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 255,
      validate: {
        validator: (value) => validateEmail(value).valid,
        message: (props) => validateEmail(props.value).error,
      },
    },
    claimant_phone: {
      type: String,
      trim: true,
      maxlength: 32,
      default: null,
    },
    claimant_usn: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      maxlength: 32,
    },
    claimant_role: {
      type: String,
      enum: USER_ROLES,
      default: 'student',
      lowercase: true,
      trim: true,
      required: true,
    },
    proof_details: {
      type: String,
      required: [true, 'Proof details are required to submit a claim.'],
      trim: true,
    },
    verification_answer: {
      type: String,
      trim: true,
      default: null,
    },
    proof_image_url: {
      type: String,
      trim: true,
      default: null,
    },
    status: {
      type: String,
      enum: CLAIM_STATUSES,
      default: 'pending',
      lowercase: true,
      trim: true,
      required: true,
    },
    created_at: {
      type: Date,
      default: Date.now,
    },
    reviewed_at: {
      type: Date,
      default: null,
    },
    reviewer_email: {
      type: String,
      lowercase: true,
      trim: true,
      maxlength: 255,
      default: null,
    },
    reviewer_notes: {
      type: String,
      trim: true,
      default: null,
    },
  },
  {
    collection: 'claims',
    timestamps: false,
  }
);

// Mirror MySQL indexes plus user claim history, review queue, and duplicate check paths.
claimSchema.index({ item_id: 1, status: 1 });
claimSchema.index({ claimant_email: 1, created_at: -1 });
claimSchema.index({ status: 1, created_at: -1 });
claimSchema.index({ item_id: 1, claimant_email: 1, status: 1 });

applyBaseTransform(claimSchema);

const Claim = mongoose.models.Claim || mongoose.model('Claim', claimSchema);

export default Claim;
