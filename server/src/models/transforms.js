/**
 * Shared Mongoose serialization helper.
 * Maps MongoDB `_id` to `id` (preserving existing custom string IDs like `itm-123456`),
 * strips `_id` and `__v`, and removes any explicitly hidden fields.
 */
export function applyBaseTransform(schema, hiddenFields = []) {
  const transform = (_doc, ret) => {
    if (!ret.id && ret._id) {
      ret.id = String(ret._id);
    }
    delete ret._id;
    delete ret.__v;
    for (const field of hiddenFields) {
      delete ret[field];
    }
    return ret;
  };

  schema.set('toJSON', { virtuals: true, versionKey: false, transform });
  schema.set('toObject', { virtuals: true, versionKey: false, transform });
}

/**
 * Normalizes a plain `.lean()` MongoDB object or Mongoose document so `id`
 * is always populated as a string and Mongo internal keys are removed.
 */
export function mapId(doc) {
  if (!doc) return null;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  if (!plain.id && plain._id) {
    plain.id = String(plain._id);
  }
  delete plain._id;
  delete plain.__v;
  return plain;
}
