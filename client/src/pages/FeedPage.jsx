import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, resolveAssetUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { ITEM_CATEGORIES, getCategoryPresetImage } from '../constants';

export default function FeedPage() {
  const { user, isAuthenticated, isAdmin, isReviewer } = useAuth();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const [filters, setFilters] = useState({
    q: '',
    type: 'all',
    category: 'all',
    status: 'all',
  });

  // Claim modal state
  const [claimItem, setClaimItem] = useState(null);
  const [claimForm, setClaimForm] = useState({
    proof_details: '',
    verification_answer: '',
    claimant_phone: '',
  });
  const [claimError, setClaimError] = useState('');
  const [submittingClaim, setSubmittingClaim] = useState(false);

  const fetchItems = useCallback(async (activeFilters) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (activeFilters.q.trim()) params.set('q', activeFilters.q.trim());
      if (activeFilters.type !== 'all') params.set('type', activeFilters.type);
      if (activeFilters.category !== 'all') params.set('category', activeFilters.category);
      if (activeFilters.status !== 'all') params.set('status', activeFilters.status);

      const queryString = params.toString();
      const data = await api.get(`/items${queryString ? `?${queryString}` : ''}`);
      setItems(data.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchItems(filters);
  }, [fetchItems, filters.type, filters.category, filters.status]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    fetchItems(filters);
  }

  function handleResetFilters() {
    const reset = { q: '', type: 'all', category: 'all', status: 'all' };
    setFilters(reset);
    fetchItems(reset);
  }

  function canManageItem(item) {
    if (!user) return false;
    if (isReviewer) return true;
    const email = user.email.toLowerCase();
    return (
      email === String(item.reported_by_email || '').toLowerCase() ||
      email === String(item.contact_email || '').toLowerCase()
    );
  }

  async function handleStatusChange(itemId, newStatus) {
    setError('');
    setFeedback('');
    try {
      await api.patch(`/items/${itemId}/status`, { status: newStatus });
      setFeedback(`Updated item status to "${newStatus}".`);
      await fetchItems(filters);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteItem(item) {
    if (!window.confirm(`Delete "${item.title}" and all its associated claims?`)) {
      return;
    }
    setDeletingId(item.id);
    setError('');
    setFeedback('');
    try {
      await api.delete(`/items/${item.id}`);
      setFeedback(`Deleted listing "${item.title}".`);
      await fetchItems(filters);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  }

  function openClaimModal(item) {
    setClaimItem(item);
    setClaimForm({
      proof_details: '',
      verification_answer: '',
      claimant_phone: user?.phone || '',
    });
    setClaimError('');
  }

  async function handleClaimSubmit(e) {
    e.preventDefault();
    if (!claimItem) return;
    setClaimError('');
    setSubmittingClaim(true);
    try {
      await api.post(`/items/${claimItem.id}/claims`, claimForm);
      setClaimItem(null);
      setFeedback('Claim submitted successfully. Security or admin will review it shortly.');
    } catch (err) {
      setClaimError(err.message);
    } finally {
      setSubmittingClaim(false);
    }
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">Campus Lost &amp; Found</h1>
          <p className="page-subtitle">
            Browse reported items across campus. Private phone numbers and verification hints are protected.
          </p>
        </div>
        {!isAdmin && (
          <Link to="/report" className="btn btn-primary">
            Report Item
          </Link>
        )}
      </div>

      <form className="card filter-bar" onSubmit={handleSearchSubmit}>
        <div className="field">
          <label htmlFor="filter-q">Search</label>
          <input
            id="filter-q"
            className="input"
            type="search"
            placeholder="Title, description, location, or USN"
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
        </div>

        <div className="field">
          <label htmlFor="filter-type">Type</label>
          <select
            id="filter-type"
            className="select"
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value })}
          >
            <option value="all">All types</option>
            <option value="lost">Lost</option>
            <option value="found">Found</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="filter-category">Category</label>
          <select
            id="filter-category"
            className="select"
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          >
            <option value="all">All categories</option>
            {ITEM_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="filter-status">Status</label>
          <select
            id="filter-status"
            className="select"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="claimed">Claimed</option>
            <option value="returned">Returned</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button type="submit" className="btn btn-primary">
            Search
          </button>
          <button type="button" className="btn btn-secondary" onClick={handleResetFilters}>
            Reset
          </button>
        </div>
      </form>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      {loading ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
          Loading items...
        </div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <h3>No matching items found</h3>
          <p style={{ margin: '6px 0 16px' }}>
            Try adjusting your search query or filters, or submit a new lost/found report.
          </p>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleResetFilters}>
            Clear filters
          </button>
        </div>
      ) : (
        <div className="items-grid">
          {items.map((item) => {
            const ownerOrStaff = canManageItem(item);
            const presetImage = getCategoryPresetImage(item.category);
            const displayImage = resolveAssetUrl(item.image_url) || presetImage;
            return (
              <article key={item.id} className="card item-card">
                <img
                  src={displayImage}
                  alt={item.title}
                  className="item-image"
                  loading="lazy"
                  onError={(e) => {
                    if (!e.currentTarget.src.endsWith(presetImage)) {
                      e.currentTarget.src = presetImage;
                    }
                  }}
                />

                <div className="item-badges">
                  <span className={`badge badge-${item.type}`}>{item.type}</span>
                  <span className={`badge badge-${item.status}`}>{item.status}</span>
                  <span className="field-hint">{item.category}</span>
                </div>

                <h2 className="item-title">{item.title}</h2>
                <p className="item-desc">{item.description}</p>

                <div className="item-meta">
                  <div>
                    <strong>Location:</strong> {item.location}
                    {item.location_detail ? ` — ${item.location_detail}` : ''}
                  </div>
                  <div>
                    <strong>Date:</strong> {item.date_occurred}
                    {item.time_occurred ? ` at ${item.time_occurred}` : ''}
                  </div>
                  {item.custody_location && (
                    <div>
                      <strong>Custody:</strong> {item.custody_location}
                    </div>
                  )}
                  <div>
                    <strong>Contact:</strong> {item.contact_name}
                    {item.contact_usn ? ` (${item.contact_usn})` : ''}
                  </div>
                  <div>
                    <strong>Phone:</strong>{' '}
                    {item.is_phone_hidden ? (
                      <span style={{ color: 'var(--text-subtle)', fontStyle: 'italic' }}>
                        Hidden (private)
                      </span>
                    ) : item.contact_phone ? (
                      item.contact_phone
                    ) : (
                      'Not provided'
                    )}
                  </div>
                  {item.reward && (
                    <div>
                      <strong>Reward:</strong> {item.reward}
                    </div>
                  )}
                </div>

                <div className="item-actions">
                  {item.status === 'active' ? (
                    isAuthenticated ? (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => openClaimModal(item)}
                      >
                        Submit Claim
                      </button>
                    ) : (
                      <Link to="/login" className="btn btn-secondary btn-sm">
                        Sign in to claim
                      </Link>
                    )
                  ) : (
                    <span className="field-hint">Not open for claims</span>
                  )}

                  {ownerOrStaff && (
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <select
                        aria-label={`Update status for ${item.title}`}
                        className="select"
                        style={{ width: 'auto', padding: '4px 8px', fontSize: '0.82rem' }}
                        value={item.status}
                        onChange={(e) => handleStatusChange(item.id, e.target.value)}
                      >
                        <option value="active">Active</option>
                        <option value="claimed">Claimed</option>
                        <option value="returned">Returned</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                      {isAdmin && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={deletingId === item.id}
                          onClick={() => handleDeleteItem(item)}
                        >
                          {deletingId === item.id ? 'Deleting...' : 'Delete'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {claimItem && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="claim-modal-title"
        >
          <div className="modal-dialog">
            <div className="modal-header">
              <div>
                <h2 id="claim-modal-title">Submit ownership claim</h2>
                <p className="field-hint" style={{ margin: '4px 0 0' }}>
                  {claimItem.title}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setClaimItem(null)}
              >
                Close
              </button>
            </div>

            {claimError && <div className="alert alert-error">{claimError}</div>}

            <form onSubmit={handleClaimSubmit} className="stack">
              <div className="field">
                <label htmlFor="claim-proof">Proof of ownership *</label>
                <textarea
                  id="claim-proof"
                  className="textarea"
                  required
                  placeholder="Describe identifying marks, serial number, receipt details, or where you lost it."
                  value={claimForm.proof_details}
                  onChange={(e) => setClaimForm({ ...claimForm, proof_details: e.target.value })}
                />
              </div>

              <div className="field">
                <label htmlFor="claim-answer">Verification answer (optional)</label>
                <input
                  id="claim-answer"
                  className="input"
                  type="text"
                  placeholder="e.g. sticker, engraving, wallpaper, or keychain detail"
                  value={claimForm.verification_answer}
                  onChange={(e) =>
                    setClaimForm({ ...claimForm, verification_answer: e.target.value })
                  }
                />
                <span className="field-hint">
                  Security or admin will compare this against the item&apos;s private verification hint.
                </span>
              </div>

              <div className="field">
                <label htmlFor="claim-phone">Contact phone (optional)</label>
                <input
                  id="claim-phone"
                  className="input"
                  type="tel"
                  value={claimForm.claimant_phone}
                  onChange={(e) => setClaimForm({ ...claimForm, claimant_phone: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setClaimItem(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submittingClaim}>
                  {submittingClaim ? 'Submitting...' : 'Submit Claim'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
