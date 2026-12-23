import mongoose from 'mongoose';
import { validateEmail, validateUsn } from '../utils/auth.js';
import { applyBaseTransform } from './transforms.js';

export const USER_ROLES = ['student', 'staff', 'security', 'admin'];

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, 'College email is required.'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 255,
      validate: {
        validator: (value) => validateEmail(value).valid,
        message: (props) => validateEmail(props.value).error,
      },
    },
    usn: {
      type: String,
      required: [true, 'USN / Roll Number is required.'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 32,
      validate: {
        validator: (value) => validateUsn(value).valid,
        message: (props) => validateUsn(props.value).error,
      },
    },
    name: {
      type: String,
      required: [true, 'Full name is required.'],
      trim: true,
      minlength: [2, 'Full name must be between 2 and 120 characters.'],
      maxlength: [120, 'Full name must be between 2 and 120 characters.'],
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: 'student',
      lowercase: true,
      trim: true,
      required: true,
    },
    department: {
      type: String,
      trim: true,
      maxlength: 120,
      default: null,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 32,
      default: null,
    },
    password_hash: {
      type: String,
      required: true,
      maxlength: 255,
      select: false,
    },
    salt: {
      type: String,
      required: true,
      maxlength: 128,
      select: false,
    },
    avatar_initials: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 8,
      default: null,
    },
    items_reported_count: {
      type: Number,
      default: 0,
      min: 0,
    },
    items_recovered_count: {
      type: Number,
      default: 0,
      min: 0,
    },
    sustainability_points: {
      type: Number,
      default: 50,
    },
    created_at: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: 'users',
    timestamps: false,
  }
);

userSchema.index({ role: 1 });

applyBaseTransform(userSchema, ['password_hash', 'salt']);

const User = mongoose.models.User || mongoose.model('User', userSchema);

export default User;
