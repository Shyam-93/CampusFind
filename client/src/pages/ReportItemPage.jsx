import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  CAMPUS_LOCATIONS,
  CUSTODY_LOCATIONS,
  ITEM_CATEGORIES,
  getCategoryPresetImage,
} from '../constants';

export default function ReportItemPage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    type: 'lost',
    title: '',
    category: ITEM_CATEGORIES[0],
    description: '',
    location: CAMPUS_LOCATIONS[0],
    location_detail: '',
    date_occurred: new Date().toISOString().slice(0, 10),
    time_occurred: '',
    custody_location: '',
    image_url: '',
    contact_phone: user?.phone || '',
    is_phone_private: false,
    reward: '',
    secret_verification_hint: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post('/items', form);
      await refreshUser();
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section style={{ maxWidth: 780, margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Report a Lost or Found Item</h1>
          <p className="page-subtitle">
            Provide clear details so owners or campus security can verify and return the item.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit} className="card form-grid">
        <div className="field">
          <label htmlFor="report-type">Report Type *</label>
          <select
            id="report-type"
            className="select"
            value={form.type}
            onChange={(e) => updateField('type', e.target.value)}
          >
            <option value="lost">Lost Item</option>
            <option value="found">Found Item</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="report-category">Category *</label>
          <select
            id="report-category"
            className="select"
            value={form.category}
            onChange={(e) => updateField('category', e.target.value)}
          >
            {ITEM_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="field form-full">
          <label htmlFor="report-title">Item Title *</label>
          <input
            id="report-title"
            className="input"
            type="text"
            required
            maxLength={200}
            placeholder="e.g. Casio fx-991CW Scientific Calculator"
            value={form.title}
            onChange={(e) => updateField('title', e.target.value)}
          />
        </div>

        <div className="field form-full">
          <label htmlFor="report-description">Description *</label>
          <textarea
            id="report-description"
            className="textarea"
            required
            placeholder="Color, brand, condition, and visible identifying details (avoid putting your private hint here)."
            value={form.description}
            onChange={(e) => updateField('description', e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="report-location">Campus Location *</label>
          <select
            id="report-location"
            className="select"
            value={form.location}
            onChange={(e) => updateField('location', e.target.value)}
          >
            {CAMPUS_LOCATIONS.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="report-location-detail">Specific Spot (optional)</label>
          <input
            id="report-location-detail"
            className="input"
            type="text"
            maxLength={200}
            placeholder="e.g. Terminal Bench 24, near window"
            value={form.location_detail}
            onChange={(e) => updateField('location_detail', e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="report-date">Date Occurred *</label>
          <input
            id="report-date"
            className="input"
            type="date"
            required
            value={form.date_occurred}
            onChange={(e) => updateField('date_occurred', e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="report-time">Time (optional)</label>
          <input
            id="report-time"
            className="input"
            type="time"
            value={form.time_occurred}
            onChange={(e) => updateField('time_occurred', e.target.value)}
          />
        </div>

        {form.type === 'found' && (
          <div className="field form-full">
            <label htmlFor="report-custody">Current Custody Desk (optional)</label>
            <select
              id="report-custody"
              className="select"
              value={form.custody_location}
              onChange={(e) => updateField('custody_location', e.target.value)}
            >
              <option value="">Still with finder</option>
              {CUSTODY_LOCATIONS.map((desk) => (
                <option key={desk} value={desk}>
                  {desk}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="field">
          <label htmlFor="report-phone">Contact Phone (optional)</label>
          <input
            id="report-phone"
            className="input"
            type="tel"
            placeholder="+91 98XXXXXXXX"
            value={form.contact_phone}
            onChange={(e) => updateField('contact_phone', e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="report-reward">Reward Note (optional)</label>
          <input
            id="report-reward"
            className="input"
            type="text"
            maxLength={200}
            placeholder="e.g. Coffee treat at canteen"
            value={form.reward}
            onChange={(e) => updateField('reward', e.target.value)}
          />
        </div>

        <div className="form-full">
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={form.is_phone_private}
              onChange={(e) => updateField('is_phone_private', e.target.checked)}
            />
            <span>
              <strong>Keep my phone number private</strong>
              <br />
              <span className="field-hint">
                When enabled, your phone number is hidden on the public feed and visible only to you,
                campus security, and admins.
              </span>
            </span>
          </label>
        </div>

        <div className="field form-full">
          <label htmlFor="report-secret">Secret Verification Hint (private — optional)</label>
          <textarea
            id="report-secret"
            className="textarea"
            placeholder="e.g. Sticker on back cover or lock-screen wallpaper question. Never shown publicly."
            value={form.secret_verification_hint}
            onChange={(e) => updateField('secret_verification_hint', e.target.value)}
          />
          <span className="field-hint">
            Only admins and campus security can view this hint when reviewing ownership claims.
          </span>
        </div>

        <div className="field form-full">
          <label htmlFor="report-image">Image URL (optional)</label>
          <input
            id="report-image"
            className="input"
            type="url"
            placeholder="https://..."
            value={form.image_url}
            onChange={(e) => updateField('image_url', e.target.value)}
          />
          <div style={{ marginTop: 10 }}>
            <div className="field-hint" style={{ marginBottom: 6 }}>
              {form.image_url.trim()
                ? 'Custom image preview (falls back to category preset if unreachable):'
                : `Category preset preview (${form.category}):`}
            </div>
            <img
              src={form.image_url.trim() || getCategoryPresetImage(form.category)}
              alt={`${form.category} preview`}
              className="item-image"
              style={{ maxWidth: 280, height: 140, margin: 0 }}
              onError={(e) => {
                const fallback = getCategoryPresetImage(form.category);
                if (!e.currentTarget.src.endsWith(fallback)) {
                  e.currentTarget.src = fallback;
                }
              }}
            />
          </div>
        </div>

        <div className="form-full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit Report'}
          </button>
        </div>
      </form>
    </section>
  );
}
