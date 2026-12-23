import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { formatDateTime } from '../constants';

export default function ClaimsPage() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadClaims() {
      setLoading(true);
      setError('');
      try {
        const data = await api.get('/claims/mine');
        if (active) setClaims(data.claims || []);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadClaims();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Claims</h1>
          <p className="page-subtitle">
            Track the review status of ownership claims you have submitted.
          </p>
        </div>
        <Link to="/" className="btn btn-secondary">
          Browse Feed
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
          Loading your claims...
        </div>
      ) : claims.length === 0 ? (
        <div className="empty-state">
          <h3>No claims submitted yet</h3>
          <p style={{ margin: '6px 0 16px' }}>
            Find your missing item in the campus feed and submit proof of ownership.
          </p>
          <Link to="/" className="btn btn-primary btn-sm">
            Go to Feed
          </Link>
        </div>
      ) : (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Status</th>
                <th>Your Proof</th>
                <th>Reviewer Notes</th>
                <th>Submitted</th>
              </tr>
            </thead>
            <tbody>
              {claims.map((claim) => (
                <tr key={claim.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{claim.item_title}</div>
                    <div className="field-hint">
                      <span className={`badge badge-${claim.item_type}`} style={{ marginRight: 6 }}>
                        {claim.item_type}
                      </span>
                      Item status: {claim.item_status}
                    </div>
                  </td>
                  <td>
                    <span className={`badge badge-${claim.status}`}>{claim.status}</span>
                  </td>
                  <td>
                    <div>{claim.proof_details}</div>
                    {claim.verification_answer && (
                      <div className="field-hint" style={{ marginTop: 4 }}>
                        Answer: {claim.verification_answer}
                      </div>
                    )}
                  </td>
                  <td>
                    {claim.reviewer_notes ? (
                      <>
                        <div>{claim.reviewer_notes}</div>
                        {claim.reviewed_at && (
                          <div className="field-hint">{formatDateTime(claim.reviewed_at)}</div>
                        )}
                      </>
                    ) : (
                      <span className="field-hint">
                        {claim.status === 'pending' ? 'Awaiting review' : '—'}
                      </span>
                    )}
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(claim.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
