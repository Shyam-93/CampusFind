import mongoose from 'mongoose';
import { validateEmail } from '../utils/auth.js';
import { applyBaseTransform } from './transforms.js';

export const ITEM_TYPES = ['lost', 'found'];
export const ITEM_STATUSES = ['active', 'claimed', 'returned', 'cancelled'];

const itemSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 32,
    },
    type: {
      type: String,
      enum: ITEM_TYPES,
      required: [true, 'Type must be "lost" or "found".'],
      lowercase: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required (max 200 characters).'],
      trim: true,
      maxlength: [200, 'Title is required (max 200 characters).'],
    },
    category: {
      type: String,
      required: [true, 'Category is required (max 100 characters).'],
      trim: true,
      maxlength: [100, 'Category is required (max 100 characters).'],
    },
    description: {
      type: String,
      required: [true, 'Description is required.'],
      trim: true,
    },
    location: {
      type: String,
      required: [true, 'Location is required (max 200 characters).'],
      trim: true,
      maxlength: [200, 'Location is required (max 200 characters).'],
    },
    location_detail: {
      type: String,
      trim: true,
      maxlength: 200,
      default: null,
    },
    date_occurred: {
      type: String,
      required: true,
      trim: true,
      maxlength: 32,
    },
    time_occurred: {
      type: String,
      trim: true,
      maxlength: 16,
      default: null,
    },
    custody_location: {
      type: String,
      trim: true,
      maxlength: 200,
      default: null,
    },
    image_url: {
      type: String,
      trim: true,
      default: null,
    },
    contact_name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    contact_email: {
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
    contact_phone: {
      type: String,
      trim: true,
      maxlength: 32,
      default: null,
    },
    contact_usn: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 32,
      default: null,
    },
    is_phone_private: {
      type: Boolean,
      default: false,
    },
    reward: {
      type: String,
      trim: true,
      maxlength: 200,
      default: null,
    },
    // Excluded by default from all queries; admins/reviewers opt in with `.select('+secret_verification_hint')`.
    secret_verification_hint: {
      type: String,
      trim: true,
      default: null,
      select: false,
    },
    status: {
      type: String,
      enum: ITEM_STATUSES,
      default: 'active',
      lowercase: true,
      trim: true,
      required: true,
    },
    reported_by_email: {
      type: String,
      lowercase: true,
      trim: true,
      maxlength: 255,
      default: null,
    },
    reported_by_name: {
      type: String,
      trim: true,
      maxlength: 120,
      default: null,
    },
    reported_by_role: {
      type: String,
      trim: true,
      maxlength: 32,
      default: null,
    },
    created_at: {
      type: Date,
      default: Date.now,
    },
    returned_at: {
      type: Date,
      default: null,
    },
    estimated_value_inr: {
      type: Number,
      default: 850.0,
    },
    kg_co2_saved: {
      type: Number,
      default: 6.5,
    },
  },
  {
    collection: 'items',
    timestamps: false,
  }
);

// Mirror MySQL indexes plus common catalog filter/sort paths.
itemSchema.index({ status: 1, type: 1 });
itemSchema.index({ reported_by_email: 1 });
itemSchema.index({ category: 1, created_at: -1 });
itemSchema.index({ created_at: -1 });

applyBaseTransform(itemSchema, ['secret_verification_hint']);

const Item = mongoose.models.Item || mongoose.model('Item', itemSchema);

export default Item;
