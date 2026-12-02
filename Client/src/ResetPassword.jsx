import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, CheckCircle, Eye, EyeOff } from 'lucide-react';
import { resetPassword } from './apiService';
import { useAuth } from './authContext';

function ResetPassword() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { clearAuth } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setSubmitting(true);
      await resetPassword(password);

      // Clear the temporary auth session so the staff member logs in cleanly
      // with their newly updated permanent credentials at '/'
      clearAuth();
      setSuccess(true);
      setTimeout(() => {
        navigate('/', { replace: true });
      }, 1500);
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
        style={{ width: '100%', maxWidth: '400px', borderRadius: '12px' }}
      >
        <div className="text-center mb-4">
          <div 
            className="text-white d-inline-flex align-items-center justify-content-center p-3 rounded-circle mb-2.5"
            style={{ backgroundColor: '#1d352e', width: '56px', height: '56px' }}
          >
            <Lock size={24} />
          </div>
          <h4 className="fw-black text-dark mb-1 mobile-card-title">Set New Password</h4>
          <p className="text-muted small mb-0 px-1">Please update your temporary password to secure your account.</p>
        </div>

        {error && <div className="alert alert-danger py-2.5 px-3 small border-0 shadow-xs mb-3 rounded-2">{error}</div>}
        {success && (
          <div className="alert alert-success py-2.5 px-3 small d-flex align-items-start gap-2 border-0 shadow-xs mb-0 rounded-2">
            <CheckCircle size={16} className="mt-0.5 flex-shrink-0 text-success" /> 
            <span className="fw-semibold">Password updated successfully! Redirecting to login...</span>
          </div>
        )}

        {!success && (
          <form onSubmit={handleSubmit} noValidate>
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
              disabled={submitting}
              className="btn btn-dark w-100 py-2.5 fw-bold text-white shadow-sm border-0 rounded-3 text-uppercase tracking-wider transition-all"
              style={{ backgroundColor: '#1d352e', fontSize: '13px' }}
            >
              {submitting ? 'Updating Account...' : 'Update Password'}
            </button>
          </form>
        )}
      </div>

      <style>{`
        .fw-black { font-weight: 800 !important; }
        .mb-2.5 { margin-bottom: 10px !important; }
        .shadow-xs { box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); }
        
        .input-group input:focus {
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

export default ResetPassword;