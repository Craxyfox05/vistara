import React, { useState } from 'react';
import { Shield, Mail, Lock, AlertCircle } from 'lucide-react';
import { login } from './apiService';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await login(email, password);
      sessionStorage.setItem('access_token', data.accessToken);
      sessionStorage.setItem('refresh_token', data.refreshToken);
      sessionStorage.setItem('user', JSON.stringify(data.user));
      window.location.href = data.user.mustChangePassword ? '/reset-password' : '/';
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="d-flex justify-content-center align-items-center min-vh-100 bg-light px-3">
      <div className="card border-0 shadow-sm p-4 p-sm-5 bg-white rounded-4" style={{ maxWidth: '450px', width: '100%' }}>
        
        <div className="text-center mb-4">
          <div className="bg-primary text-white rounded-circle d-inline-flex align-items-center justify-content-center p-3 mb-3 shadow-xs">
            <Shield size={28} />
          </div>
          <h3 className="fw-black text-dark mb-1">Welcome Back</h3>
        </div>

        {error && (
          <div className="alert alert-danger d-flex align-items-center gap-2 py-2 small" role="alert">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="d-flex flex-column gap-3">
          <div>
            <label className="form-label small fw-bold text-secondary mb-1">Email Address</label>
            <div className="input-group">
              <span className="input-group-text bg-light text-muted border-end-0"><Mail size={16} /></span>
              <input 
                type="email" 
                className="form-control bg-light border-start-0 ps-0 text-dark" 
                placeholder="Enter A Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required 
              />
            </div>
          </div>

          <div>
            <label className="form-label small fw-bold text-secondary mb-1">Password</label>
            <div className="input-group">
              <span className="input-group-text bg-light text-muted border-end-0"><Lock size={16} /></span>
              <input 
                type="password" 
                className="form-control bg-light border-start-0 ps-0 text-dark" 
                placeholder="Enter A Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required 
              />
            </div>
          </div>

          <div className="form-check my-2">
            <input type="checkbox" className="form-check-input" id="sessionCheck" defaultChecked />
            <label className="form-check-label small text-muted select-none" htmlFor="sessionCheck">
              Remember environment session
            </label>
          </div>

          <button type="submit" className="btn btn-primary w-100 py-2.5 fw-bold rounded-3 shadow-xs mt-2" disabled={loading}>
            {loading ? 'Signing in...' : 'Log In'}
          </button>
        </form>

      </div>
    </div>
  );
}

export default Login;