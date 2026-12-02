import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom'; 
import { Shield, Mail, Lock, AlertCircle, KeyRound, Eye, EyeOff } from 'lucide-react';
import { login } from './apiService';
import { useAuth } from './authContext';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate(); 
  const location = useLocation();
  const { setSession } = useAuth();

  const redirectTo = new URLSearchParams(location.search).get('redirect');
  const isPasswordResetFlow = redirectTo === '/forgot-password';

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true); 

    try {
      const data = await login(email, password);
      if (!data?.accessToken || !data?.user) {
        throw new Error('Login response did not include an authenticated session.');
      }

      // Keep the new session in the shared auth store before navigating.
      setSession(data);
      
      if (data.user.mustChangePassword) {
        navigate('/reset-password', { replace: true });
      } else if ((data.user.role || '').toLowerCase() === 'admin') {
        navigate(redirectTo || '/', { replace: true, state: { fromAuth: true } });
      } else {
        navigate('/staff-dashboard', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Authentication rejected by database environment entries.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="d-flex justify-content-center align-items-center min-vh-100 bg-light px-3 py-4">
      <div 
        className="card border-0 shadow-sm p-3 p-sm-4 p-md-5 bg-white rounded-4 mobile-card-fluid" 
        style={{ maxWidth: '440px', width: '100%' }}
      >
        
        <div className="text-center mb-4">
          <div className="bg-primary text-white rounded-circle d-inline-flex align-items-center justify-content-center p-3 mb-3 shadow-sm">
            <Shield size={28} />
          </div>
          <h3 className="fw-black text-dark mb-1 fs-4 fs-sm-3">Welcome Back</h3>
          <p className="text-muted small mb-0">Sign in to manage your workspace</p>
        </div>

        {error && (
          <div className="alert alert-danger d-flex align-items-start gap-2 py-2.5 px-3 small rounded-3 mb-3" role="alert">
            <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
            <span className="w-100">{error}</span>
          </div>
        )}

        {isPasswordResetFlow && !error && (
          <div className="alert alert-info d-flex align-items-start gap-2 py-2.5 px-3 small rounded-3 mb-3" role="alert">
            <KeyRound size={16} className="mt-0.5 flex-shrink-0" />
            <span className="w-100">Sign in with your <strong>admin account</strong> to reset any user's password.</span>
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="d-flex flex-column gap-3">
          {/* Email Address Field */}
          <div>
            <label className="form-label small fw-bold text-secondary mb-1">Email Address</label>
            <div className="input-group focus-within-group">
              <span className="input-group-text bg-light text-muted border-end-0 px-3">
                <Mail size={16} />
              </span>
              <input 
                type="email" 
                className="form-control bg-light border-start-0 ps-0 text-dark py-2" 
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required 
              />
            </div>
          </div>

          {/* Password Field with Show/Hide Eye Toggle */}
          <div>
            <div className="d-flex justify-content-between align-items-center mb-1">
              <label className="form-label small fw-bold text-secondary mb-0">Password</label>
              <Link 
                to="/forgot-password" 
                className="text-primary small text-decoration-none fw-semibold hover-underline"
                style={{ fontSize: '12px' }}
              >
                Forgot Password?
              </Link>
            </div>
            
            <div className="input-group focus-within-group">
              <span className="input-group-text bg-light text-muted border-end-0 px-3">
                <Lock size={16} />
              </span>
              <input 
                type={showPassword ? "text" : "password"} 
                className="form-control bg-light border-start-0 border-end-0 ps-0 text-dark py-2" 
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required 
              />
              <button 
                type="button" 
                className="input-group-text bg-light text-muted border-start-0 px-3 cursor-pointer"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex="-1"
                aria-label={showPassword ? "Hide password" : "Show password"}
                style={{ outline: 'none' }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="form-check my-1 d-flex align-items-center gap-2">
            <input type="checkbox" className="form-check-input mt-0 cursor-pointer" id="sessionCheck" defaultChecked />
            <label className="form-check-label small text-muted user-select-none cursor-pointer" htmlFor="sessionCheck">
              Remember environment session
            </label>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary w-100 py-2.5 fw-bold rounded-3 shadow-xs mt-2 d-flex align-items-center justify-content-center text-white" 
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                Signing in...
              </>
            ) : 'Log In'}
          </button>
        </form>

      </div>

      <style>{`
        .cursor-pointer {
          cursor: pointer;
        }
        .form-control:focus {
          box-shadow: none;
          background-color: #fff !important;
        }
        .focus-within-group:focus-within .input-group-text,
        .focus-within-group:focus-within .form-control {
          border-color: #0d6efd !important;
          background-color: #fff !important;
        }
        .hover-underline:hover {
          text-decoration: underline !important;
        }
        
        @media (max-width: 480px) {
          .mobile-card-fluid {
            border-radius: 1rem !important;
            padding: 1.5rem !important;
            box-shadow: 0 0.125rem 0.25rem rgba(0, 0, 0, 0.05) !important;
          }
        }
      `}</style>
    </div>
  );
}

export default Login;