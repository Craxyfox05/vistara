import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Edit2,
  Archive,
  Copy,
  Trash2,
  Loader2,
  Users,
  Calendar,
  Clock,
} from 'lucide-react';
import {
  getMembershipPlan,
  updateMembershipPlan,
  duplicateMembershipPlan,
  deleteMembershipPlan,
} from './apiService';

function MembershipPlanDetail() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [plan, setPlan] = useState(null);
  const [subscribers, setSubscribers] = useState([]);
  const [subscriberCount, setSubscriberCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  const formatDate = (d) =>
    d
      ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      : 'No expiry';

  const loadPlan = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getMembershipPlan(id);
      const planData = data?.plan;
      if (!planData) {
        setError('Membership plan not found.');
        setPlan(null);
        return;
      }
      setPlan(planData);
      setSubscribers(data?.subscribers || []);
      setSubscriberCount(data?.subscriberCount ?? 0);
    } catch (err) {
      console.error('Failed to load membership plan:', err);
      setError(err.message || 'Failed to load membership plan.');
      setPlan(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPlan();
  }, [id]);

  const sessionsLabel =
    plan?.sessionRule === 'unlimited'
      ? 'Unlimited'
      : `${plan?.sessionsCount || 0} sessions`;

  const validityLabel =
    plan?.validityRule === 'no_expiry' || !plan?.validityValue
      ? 'No expiry'
      : `${plan.validityValue} ${plan.validityUnit ? plan.validityUnit.toLowerCase() : ''}`.trim();

  const activities = Array.isArray(plan?.activities)
    ? plan.activities
    : (() => {
        try {
          return JSON.parse(plan?.activities || '[]');
        } catch {
          return [];
        }
      })();

  const activitiesLabel =
    plan?.scopeRule === 'all'
      ? 'All activities'
      : `${activities.length} specific ${activities.length === 1 ? 'activity' : 'activities'}`;

  const handleArchive = async () => {
    if (!window.confirm(`Archive plan "${plan.name}"?`)) return;
    try {
      setActionBusy(true);
      await updateMembershipPlan(id, { status: 'Archived' });
      await loadPlan();
    } catch (err) {
      alert(err.message || 'Failed to archive plan.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleDuplicate = async () => {
    try {
      setActionBusy(true);
      const copy = await duplicateMembershipPlan(id);
      if (copy?.id) {
        navigate(`/admin/membership-plans/${copy.id}`);
      } else {
        navigate('/admin/membership-plans');
      }
    } catch (err) {
      alert(err.message || 'Failed to duplicate plan.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Permanently delete "${plan.name}"? This cannot be undone.`)) return;
    try {
      setActionBusy(true);
      await deleteMembershipPlan(id);
      navigate('/admin/membership-plans');
    } catch (err) {
      alert(err.message || 'Failed to delete plan.');
      setActionBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="d-flex flex-column justify-content-center align-items-center h-100 text-muted small">
        <Loader2 className="mb-2 animate-spin" size={28} />
        <span>Loading membership plan...</span>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="d-flex flex-column justify-content-center align-items-center h-100 gap-3 p-4">
        <p className="text-danger small mb-0">{error || 'Membership plan not found.'}</p>
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1"
          onClick={() => navigate('/admin/membership-plans')}
        >
          <ArrowLeft size={14} /> Back to plans
        </button>
      </div>
    );
  }

  return (
    <div className="d-flex flex-column h-100 p-3 p-md-4" style={{ overflow: 'hidden' }}>
      <div className="flex-shrink-0 d-flex flex-column flex-lg-row justify-content-between align-items-start gap-3 mb-3">
        <div>
          <button
            type="button"
            className="btn btn-link text-muted text-decoration-none p-0 mb-2 d-inline-flex align-items-center gap-1 small"
            onClick={() => navigate('/admin/membership-plans')}
          >
            <ArrowLeft size={14} /> Back to plans
          </button>
          <h3 className="fw-bold text-dark mb-1 fs-4 text-capitalize">{plan.name}</h3>
          <p className="text-muted small mb-0">Plan details and active subscriber roster.</p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            disabled={actionBusy}
            className="btn btn-sm border d-flex align-items-center gap-1 fw-semibold"
            onClick={() => navigate(`/admin/membership-plans/${id}/edit`)}
          >
            <Edit2 size={14} /> Edit
          </button>
          <button
            type="button"
            disabled={actionBusy}
            className="btn btn-sm border d-flex align-items-center gap-1 fw-semibold"
            onClick={handleDuplicate}
          >
            <Copy size={14} /> Duplicate
          </button>
          <button
            type="button"
            disabled={actionBusy || plan.status === 'Archived'}
            className="btn btn-sm border d-flex align-items-center gap-1 fw-semibold"
            onClick={handleArchive}
          >
            <Archive size={14} /> Archive
          </button>
          <button
            type="button"
            disabled={actionBusy}
            className="btn btn-sm btn-outline-danger d-flex align-items-center gap-1 fw-semibold"
            onClick={handleDelete}
          >
            <Trash2 size={14} /> Delete
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-warning py-2 small flex-shrink-0">{error}</div>
      )}

      <div className="row g-3 flex-shrink-0 mb-3">
        <div className="col-6 col-md-3">
          <div className="card border-0 shadow-sm h-100 p-3">
            <div className="text-muted small fw-bold text-uppercase mb-1" style={{ fontSize: '11px' }}>Price</div>
            <div className="fw-bold fs-5">₹{Number(plan.price || 0).toLocaleString('en-IN')}</div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border-0 shadow-sm h-100 p-3">
            <div className="text-muted small fw-bold text-uppercase mb-1" style={{ fontSize: '11px' }}>
              <Clock size={12} className="me-1" />Sessions
            </div>
            <div className="fw-bold">{sessionsLabel}</div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border-0 shadow-sm h-100 p-3">
            <div className="text-muted small fw-bold text-uppercase mb-1" style={{ fontSize: '11px' }}>
              <Calendar size={12} className="me-1" />Validity
            </div>
            <div className="fw-bold">{validityLabel}</div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card border-0 shadow-sm h-100 p-3">
            <div className="text-muted small fw-bold text-uppercase mb-1" style={{ fontSize: '11px' }}>
              <Users size={12} className="me-1" />Active subscribers
            </div>
            <div className="fw-bold">{subscriberCount}</div>
          </div>
        </div>
      </div>

      <div className="card border-0 shadow-sm p-3 mb-3 flex-shrink-0">
        <div className="d-flex flex-wrap gap-3 align-items-center justify-content-between">
          <div className="d-flex flex-wrap gap-4 small">
            <div>
              <span className="text-muted fw-bold me-2">Status</span>
              <span
                className={`badge px-2.5 py-1.5 rounded-pill fw-bold ${
                  plan.status === 'Active'
                    ? 'bg-success bg-opacity-10 text-success'
                    : plan.status === 'Draft'
                      ? 'bg-warning bg-opacity-10 text-dark'
                      : 'bg-danger bg-opacity-10 text-danger'
                }`}
                style={{ fontSize: '11px' }}
              >
                {plan.status}
              </span>
            </div>
            <div>
              <span className="text-muted fw-bold me-2">Activities</span>
              <span className="text-dark">{activitiesLabel}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-grow-1 card border-0 shadow-sm rounded-3 bg-white d-flex flex-column overflow-hidden" style={{ minHeight: 0 }}>
        <div className="flex-shrink-0 px-3 py-3 border-bottom">
          <h6 className="fw-bold mb-0">Subscribers</h6>
          <p className="text-muted small mb-0">Customers currently or previously on this plan.</p>
        </div>

        {subscribers.length === 0 ? (
          <div className="text-center py-5 my-auto text-muted small">No subscribers for this plan yet.</div>
        ) : (
          <div className="table-responsive flex-grow-1" style={{ overflowY: 'auto', minHeight: 0 }}>
            <table className="table table-hover align-middle mb-0" style={{ fontSize: '13.5px' }}>
              <thead style={{ position: 'sticky', top: 0, zIndex: 10, backgroundColor: '#f8f9fa' }}>
                <tr>
                  <th className="py-3 ps-4 text-secondary text-uppercase fw-bold" style={{ fontSize: '11px' }}>Customer</th>
                  <th className="py-3 text-secondary text-uppercase fw-bold" style={{ fontSize: '11px' }}>Started</th>
                  <th className="py-3 text-secondary text-uppercase fw-bold" style={{ fontSize: '11px' }}>Sessions left</th>
                  <th className="py-3 text-secondary text-uppercase fw-bold" style={{ fontSize: '11px' }}>Expiry</th>
                  <th className="py-3 pe-4 text-secondary text-uppercase fw-bold" style={{ fontSize: '11px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {subscribers.map((sub) => (
                  <tr
                    key={sub.id}
                    style={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/customers/subscriptions/${sub.id}`)}
                  >
                    <td className="py-3 ps-4 fw-semibold text-dark">{sub.name}</td>
                    <td className="py-3 text-secondary">{formatDate(sub.started)}</td>
                    <td className="py-3 text-secondary">
                      {sub.totalSessions === 0 ? 'Unlimited' : (sub.sessionsLeft ?? 0)}
                    </td>
                    <td className="py-3 text-secondary">{formatDate(sub.expiry)}</td>
                    <td className="py-3 pe-4">
                      <span
                        className={`badge rounded-pill fw-bold ${
                          sub.status === 'Active'
                            ? 'bg-success bg-opacity-10 text-success'
                            : 'bg-secondary bg-opacity-10 text-secondary'
                        }`}
                        style={{ fontSize: '11px' }}
                      >
                        {sub.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default MembershipPlanDetail;
