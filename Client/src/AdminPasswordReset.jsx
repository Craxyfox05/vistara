import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, CheckCircle, Eye, EyeOff, Users, AlertCircle } from 'lucide-react';
import { getUsers, adminResetPassword } from './apiService';
import { useAuth } from './authContext';

function AdminPasswordReset() {
  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();
  const { user, clearAuth } = useAuth();

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await getUsers();
        if (mounted) setUsers(data || []);
      } catch (err) {
        if (mounted) setError(err.message || 'Failed to load users.');
      } finally {
        if (mounted) setLoadingUsers(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!selectedUserId) {
      setError('Please select a user to reset the password for.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setSubmitting(true);
      await adminResetPassword(parseInt(selectedUserId, 10), password);
      if (String(user?.id) === String(selectedUserId)) {
        // The server revoked this session when its own password was reset.
        clearAuth();
        navigate('/', { replace: true });
        return;
      }
      setSuccess('Password updated successfully. Redirecting...');
      setPassword('');
      setConfirmPassword('');
      setSelectedUserId('');
      setTimeout(() => navigate('/', { replace: true }), 1500);
    } catch (err) {
      setError(err.message || 'Failed to update password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="d-flex justify-content-center align-items-center min-vh-100 bg-light px-3 py-4">
      <div
        className="card border-0 shadow-sm p-3 p-sm-4 bg-white mobile-auth-card"
        style={{ width: '100%', maxWidth: '440px', borderRadius: '12px' }}
      >
        <div className="text-center mb-4">
          <div
            className="text-white d-inline-flex align-items-center justify-content-center p-3 rounded-circle mb-2.5"
            style={{ backgroundColor: '#1d352e', width: '56px', height: '56px' }}
          >
            <Lock size={24} />
          </div>
          <h4 className="fw-black text-dark mb-1 mobile-card-title">Reset User Password</h4>
          <p className="text-muted small mb-0 px-1">Admin can change the password for any user account.</p>
        </div>

        {error && (
          <div className="alert alert-danger py-2.5 px-3 small d-flex align-items-start gap-2 border-0 shadow-xs mb-3 rounded-2" role="alert">
            <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="alert alert-success py-2.5 px-3 small d-flex align-items-start gap-2 border-0 shadow-xs mb-3 rounded-2" role="alert">
            <CheckCircle size={16} className="mt-0.5 flex-shrink-0 text-success" />
            <span className="fw-semibold">{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {/* Select User Dropdown */}
          <div className="mb-3">
            <label className="form-label small fw-semibold text-secondary mb-1">Select User</label>
            <div className="input-group rounded-2 overflow-hidden border d-flex align-items-center">
              <span className="input-group-text bg-light border-0 text-muted px-3">
                <Users size={16} />
              </span>
              <select
                className="form-select text-dark border-0 bg-transparent py-2.5 ps-0 pe-3"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                disabled={loadingUsers}
                style={{ fontSize: '14px' }}
              >
                <option value="">
                  {loadingUsers ? 'Loading users...' : '— Select a user —'}
                </option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({user.email}) — {user.role}
                  </option>
                ))}
              </select>
            </div>
            {users.length === 0 && !loadingUsers && (
              <div className="text-muted small mt-1">No users found in the system.</div>
            )}
          </div>

          {/* New Password Input Group */}
          <div className="mb-3">
            <label className="form-label small fw-semibold text-secondary mb-1">New Password</label>
            <div className="input-group rounded-2 overflow-hidden border">
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-control text-dark border-0 bg-transparent py-2.5 px-3"
                placeholder="Enter new password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{ fontSize: '14px' }}
              />
              <button
                type="button"
                className="btn btn-light border-0 text-muted px-3 d-flex align-items-center justify-content-center bg-light"
                onClick={() => setShowPassword(!showPassword)}
                style={{ cursor: 'pointer' }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Confirm Password Input Group */}
          <div className="mb-4">
            <label className="form-label small fw-semibold text-secondary mb-1">Confirm New Password</label>
            <div className="input-group rounded-2 overflow-hidden border">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                className="form-control text-dark border-0 bg-transparent py-2.5 px-3"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                style={{ fontSize: '14px' }}
              />
              <button
                type="button"
                className="btn btn-light border-0 text-muted px-3 d-flex align-items-center justify-content-center bg-light"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                style={{ cursor: 'pointer' }}
              >
                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Action Commit Button */}
          <button
            type="submit"
            disabled={submitting || loadingUsers}
            className="btn btn-dark w-100 py-2.5 fw-bold text-white shadow-sm border-0 rounded-3 text-uppercase tracking-wider transition-all"
            style={{ backgroundColor: '#1d352e', fontSize: '13px' }}
          >
            {submitting ? 'Updating Account...' : 'Update Password'}
          </button>
        </form>
      </div>

      <style>{`
        .fw-black { font-weight: 800 !important; }
        .mb-2.5 { margin-bottom: 10px !important; }
        .shadow-xs { box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); }

        .input-group input:focus,
        .input-group select:focus {
          outline: none !important;
          box-shadow: none !important;
          background-color: transparent !important;
        }
        .input-group:focus-within {
          border-color: #1d352e !important;
          box-shadow: 0 0 0 0.25rem rgba(29, 53, 46, 0.15) !important;
        }

        @media (max-width: 440px) {
          .mobile-auth-card {
            padding: 1.25rem !important;
            box-shadow: 0 4px 12px rgba(0,0,0,0.03) !important;
          }
          .mobile-card-title {
            font-size: 1.25rem !important;
          }
        }
      `}</style>
    </div>
  );
}

export default AdminPasswordReset;
