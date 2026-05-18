import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiMail, FiLock, FiShield, FiAlertCircle } from 'react-icons/fi';
import { auth } from './services/api';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  if (auth.isAuthenticated()) {
    navigate('/', { replace: true });
    return null;
  }

  const validateForm = () => {
    const localErrors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email) {
      localErrors.email = 'Email is required.';
    } else if (!emailRegex.test(email)) {
      localErrors.email = 'Please enter a valid email.';
    }

    if (!password) {
      localErrors.password = 'Password is required.';
    }

    setErrors(localErrors);
    return Object.keys(localErrors).length === 0;
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    if (!validateForm()) return;

    setLoading(true);
    try {
      await auth.login(email, password);
      navigate('/');
    } catch (err) {
      setServerError(err.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-linear-to-tr from-slate-900 via-slate-800 to-indigo-950 font-sans px-4">
      <div className="bg-white p-10 rounded-2xl shadow-2xl w-full max-w-md border border-slate-100">

        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-blue-600 rounded-xl mx-auto flex items-center justify-center text-white text-2xl font-black shadow-lg shadow-blue-600/30 mb-4">
            V
          </div>
          <h2 className="text-3xl font-extrabold text-slate-950 tracking-tight">Welcome Back</h2>
          <p className="text-slate-500 mt-2 text-sm">Sign in to Vistara ERP</p>
        </div>

        {serverError && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
            <FiAlertCircle className="text-red-500 mt-0.5 shrink-0" />
            <p className="text-sm font-medium text-red-700">{serverError}</p>
          </div>
        )}

        <form onSubmit={handleLoginSubmit} className="space-y-6" noValidate>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">Email</label>
            <div className="relative">
              <FiMail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-base" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`w-full pl-11 pr-4 py-3 rounded-xl border bg-slate-50/50 text-slate-900 text-sm focus:outline-none focus:bg-white transition-all ${
                  errors.email ? 'border-red-500 focus:ring-2 focus:ring-red-500/20' : 'border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10'
                }`}
                placeholder="admin@vistara.com"
              />
            </div>
            {errors.email && (
              <div className="flex items-center gap-1.5 text-red-600 mt-2 text-xs font-medium">
                <FiAlertCircle /> <span>{errors.email}</span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">Password</label>
            <div className="relative">
              <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-base" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full pl-11 pr-4 py-3 rounded-xl border bg-slate-50/50 text-slate-900 text-sm focus:outline-none focus:bg-white transition-all ${
                  errors.password ? 'border-red-500 focus:ring-2 focus:ring-red-500/20' : 'border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10'
                }`}
                placeholder="••••••••"
              />
            </div>
            {errors.password && (
              <div className="flex items-center gap-1.5 text-red-600 mt-2 text-xs font-medium">
                <FiAlertCircle /> <span>{errors.password}</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-blue-600/20 hover:shadow-blue-600/30 active:scale-[0.99] flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <FiShield className="text-base" />
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

export default Login;
