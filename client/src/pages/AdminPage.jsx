import { useCallback, useEffect, useState } from 'react';
import { api, resolveAssetUrl } from '../api/client';
import { formatDateTime, getCategoryPresetImage } from '../constants';

export default function AdminPage() {
  const [claims, setClaims] = useState([]);
  const [items, setItems] = useState([]);
  const [activity, setActivity] = useState([]);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [notesByClaim, setNotesByClaim] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadData = useCallback(async (filter) => {
    setLoading(true);
    setError('');
    try {
      const [claimsRes, itemsRes, activityRes] = await Promise.all([
        api.get(`/admin/claims?status=${encodeURIComponent(filter)}`),
        api.get('/items'),
        api.get('/admin/activity?limit=25'),
      ]);
      setClaims(claimsRes.claims || []);
      setItems(itemsRes.items || []);
      setActivity(activityRes.activity || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(statusFilter);
  }, [loadData, statusFilter]);

  async function handleReview(claimId, decision) {
    setBusyId(claimId);
    setError('');
    setFeedback('');
    try {
      const reviewer_notes = (notesByClaim[claimId] || '').trim();
      await api.post(`/admin/claims/${claimId}/review`, { decision, reviewer_notes });
      setFeedback(`Claim ${claimId} marked as ${decision}.`);
      await loadData(statusFilter);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteItem(itemId, itemTitle) {
    if (!window.confirm(`Delete "${itemTitle}" and all its associated claims?`)) {
      return;
    }
    setBusyId(itemId);
    setError('');
    setFeedback('');
    try {
      await api.delete(`/admin/items/${itemId}`);
      setFeedback(`Deleted item "${itemTitle}".`);
      await loadData(statusFilter);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="stack">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Admin &amp; Security Desk</h1>
          <p className="page-subtitle">
            Verify claims against private hints and monitor recent portal activity.
          </p>
        </div>

        <select
          aria-label="Filter claims by status"
          className="select"
          style={{ width: 'auto' }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="pending">Pending claims</option>
          <option value="all">All claims</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <div>
        <h2 style={{ fontSize: '1.1rem', margin: '0 0 12px' }}>Claim Review Queue</h2>

        {loading ? (
          <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading review queue...
          </div>
        ) : claims.length === 0 ? (
          <div className="empty-state">
            <h3>No {statusFilter === 'all' ? '' : statusFilter} claims</h3>
            <p style={{ margin: '6px 0 0' }}>
              Submitted ownership claims requiring verification will appear here.
            </p>
          </div>
        ) : (
          <div className="stack">
            {claims.map((claim) => (
              <article key={claim.id} className="card">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div className="item-badges" style={{ marginBottom: 6 }}>
                      <span className={`badge badge-${claim.status}`}>{claim.status}</span>
                      <span className={`badge badge-${claim.item_type}`}>{claim.item_type}</span>
                      <span className="field-hint">{claim.item_category}</span>
                    </div>
                    <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{claim.item_title}</h3>
                    <div className="field-hint">
                      Claimant: <strong>{claim.claimant_name}</strong> ({claim.claimant_usn}) ·{' '}
                      {claim.claimant_email}
                      {claim.claimant_phone ? ` · ${claim.claimant_phone}` : ''}
                    </div>
                  </div>
                  <div className="field-hint">{formatDateTime(claim.created_at)}</div>
                </div>

                <div className="compare-grid">
                  <div className="card-muted">
                    <div className="field-hint" style={{ fontWeight: 700, marginBottom: 4 }}>
                      SECRET VERIFICATION HINT (ADMIN ONLY)
                    </div>
                    <div>
                      {claim.secret_verification_hint || (
                        <span className="field-hint">No secret hint set for this item.</span>
                      )}
                    </div>
                  </div>

                  <div className="card-muted">
                    <div className="field-hint" style={{ fontWeight: 700, marginBottom: 4 }}>
                      CLAIMANT&apos;S VERIFICATION ANSWER
                    </div>
                    <div>
                      {claim.verification_answer || (
                        <span className="field-hint">No answer provided.</span>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ fontSize: '0.9rem', marginBottom: 12 }}>
                  <strong>Proof Details:</strong> {claim.proof_details}
                </div>

                {claim.status === 'pending' ? (
                  <div className="stack" style={{ gap: 10 }}>
                    <textarea
                      className="textarea"
                      style={{ minHeight: 62 }}
                      placeholder="Reviewer notes (optional for approve, recommended for reject)"
                      value={notesByClaim[claim.id] || ''}
                      onChange={(e) =>
                        setNotesByClaim((prev) => ({ ...prev, [claim.id]: e.target.value }))
                      }
                    />
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 8,
                        flexWrap: 'wrap',
                      }}
                    >
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={busyId === claim.item_id}
                        onClick={() => handleDeleteItem(claim.item_id, claim.item_title)}
                      >
                        Delete Item
                      </button>

                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={busyId === claim.id}
                          onClick={() => handleReview(claim.id, 'rejected')}
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={busyId === claim.id}
                          onClick={() => handleReview(claim.id, 'approved')}
                        >
                          {busyId === claim.id ? 'Processing...' : 'Approve & Mark Returned'}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="field-hint">
                    Reviewed by {claim.reviewer_email || '—'} on {formatDateTime(claim.reviewed_at)}
                    {claim.reviewer_notes ? ` · Notes: ${claim.reviewer_notes}` : ''}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 style={{ fontSize: '1.1rem', margin: '12px 0 12px' }}>
          Manage Listings ({items.length})
        </h2>
        {loading ? (
          <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading listings...
          </div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <h3>No listings found</h3>
          </div>
        ) : (
          <div className="card table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Status</th>
                  <th>Location</th>
                  <th>Reported By</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const presetImage = getCategoryPresetImage(item.category);
                  const displayImage = resolveAssetUrl(item.image_url) || presetImage;
                  return (
                    <tr key={item.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <img
                            src={displayImage}
                            alt={item.title}
                            style={{
                              width: 56,
                              height: 36,
                              objectFit: 'cover',
                              borderRadius: 6,
                              border: '1px solid var(--border)',
                              flexShrink: 0,
                            }}
                            onError={(e) => {
                              if (!e.currentTarget.src.endsWith(presetImage)) {
                                e.currentTarget.src = presetImage;
                              }
                            }}
                          />
                          <div>
                            <div style={{ fontWeight: 600 }}>{item.title}</div>
                            <div className="field-hint">
                              <span
                                className={`badge badge-${item.type}`}
                                style={{ marginRight: 6 }}
                              >
                                {item.type}
                              </span>
                              {item.category}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`badge badge-${item.status}`}>{item.status}</span>
                      </td>
                      <td>{item.location}</td>
                      <td>
                        <div>{item.reported_by_name || item.contact_name || '—'}</div>
                        <div className="field-hint">{item.reported_by_email || ''}</div>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={busyId === item.id}
                          onClick={() => handleDeleteItem(item.id, item.title)}
                        >
                          {busyId === item.id ? 'Deleting...' : 'Delete'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div>
        <h2 style={{ fontSize: '1.1rem', margin: '12px 0 12px' }}>Recent Activity Log</h2>
        {activity.length === 0 ? (
          <div className="empty-state">
            <h3>No activity recorded yet</h3>
          </div>
        ) : (
          <div className="card table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Description</th>
                  <th>Item ID</th>
                  <th>Performed By</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {activity.map((entry) => (
                  <tr key={entry.id}>
                    <td>
                      <span className="badge badge-active">{entry.action_type}</span>
                    </td>
                    <td>{entry.description}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{entry.item_id || '—'}</td>
                    <td>{entry.performed_by}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(entry.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
