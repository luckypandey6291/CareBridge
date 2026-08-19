import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import CareBridgeLogo from '../components/CareBridgeLogo';
import { Lock, Mail, UserCheck, Stethoscope, Building2, AlertCircle } from 'lucide-react';

const getFriendlyErrorMessage = (err) => {
  if (!err) return 'Authentication failed. Please check your details.';
  const code = err.code || '';
  const message = err.message || '';

  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found' || message.includes('auth/invalid-credential')) {
    return 'Invalid email address or password. Please check your credentials and try again.';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid email address.';
  }
  if (code === 'auth/user-disabled') {
    return 'This user account has been disabled.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many failed login attempts. Access has been temporarily locked. Please try again later.';
  }
  return message || 'Failed to sign in. Please check your credentials.';
};

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, loginWithGoogle, devLogin } = useAuth();
  const navigate = useNavigate();

  const handleRedirect = (role) => {
    if (role === 'PATIENT') navigate('/patient/dashboard');
    else if (role === 'PROVIDER') navigate('/provider/dashboard');
    else if (role === 'CLINIC_ADMIN') navigate('/admin/dashboard');
    else navigate('/patient/dashboard');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      console.error('Login error:', err);
      setError(getFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      const { userProfile } = await loginWithGoogle();
      if (userProfile) {
        handleRedirect(userProfile.role);
      }
    } catch (err) {
      console.error('Google Auth Error:', err);
      setError(getFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleDevLogin = async (devEmail) => {
    setError('');
    setLoading(true);
    try {
      const userProfile = await devLogin(devEmail);
      if (userProfile) {
        handleRedirect(userProfile.role);
      } else {
        setError('Development login returned no profile. Ensure backend server is running.');
      }
    } catch (err) {
      setError('Development quick login failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <CareBridgeLogo className="w-10 h-10" showText={false} />
        </div>
        <h2 className="mt-3 text-center text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Sign in to CareBridge
        </h2>
        <p className="mt-1 text-center text-sm text-slate-500 font-medium">
          Healthcare Navigation & Clinic Operations Platform
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white border border-slate-200 py-8 px-6 shadow-sm rounded-xl sm:px-10">
          {error && (
            <div className="mb-5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start space-x-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <div className="flex-1 font-medium">{error}</div>
            </div>
          )}

          {/* Google Sign In Button */}
          <div className="mb-5">
            <button
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full flex items-center justify-center space-x-2.5 py-2.5 px-4 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 transition-colors shadow-sm disabled:opacity-50"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.27v3.15C3.25 21.3 7.31 24 12 24z"/>
                <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.27C.46 8.2.0 10.04.0 12s.46 3.8 1.27 5.42l4.01-3.15z"/>
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 12 0 7.31 0 3.25 2.7 1.27 6.58l4.01 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
              </svg>
              <span>Continue with Google</span>
            </button>
          </div>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200"></div>
            </div>
            <div className="relative flex justify-center text-[11px] uppercase">
              <span className="bg-white px-2 text-slate-400 font-semibold">Or email</span>
            </div>
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-teal-600 transition-colors"
                  placeholder="name@example.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-teal-600 transition-colors"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary py-2.5"
            >
              {loading ? 'Authenticating...' : 'Sign In'}
            </button>
          </form>

          {/* Development Quick Login */}
          <div className="mt-6 pt-5 border-t border-slate-200">
            <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2.5 text-center">
              Quick Access
            </span>
            <div className="grid grid-cols-1 gap-2">
              <button
                onClick={() => handleDevLogin('patient@carebridge.test')}
                className="w-full flex items-center justify-between px-3.5 py-2 bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-lg text-xs font-medium text-slate-700 transition-colors"
              >
                <div className="flex items-center space-x-2">
                  <UserCheck className="w-4 h-4 text-teal-600" />
                  <span>Patient Portal</span>
                </div>
                <span className="text-[11px] text-slate-500 font-mono">patient@carebridge.test &rarr;</span>
              </button>

              <button
                onClick={() => handleDevLogin('provider@carebridge.test')}
                className="w-full flex items-center justify-between px-3.5 py-2 bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-lg text-xs font-medium text-slate-700 transition-colors"
              >
                <div className="flex items-center space-x-2">
                  <Stethoscope className="w-4 h-4 text-sky-600" />
                  <span>Provider Portal</span>
                </div>
                <span className="text-[11px] text-slate-500 font-mono">provider@carebridge.test &rarr;</span>
              </button>

              <button
                onClick={() => handleDevLogin('admin@carebridge.test')}
                className="w-full flex items-center justify-between px-3.5 py-2 bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-lg text-xs font-medium text-slate-700 transition-colors"
              >
                <div className="flex items-center space-x-2">
                  <Building2 className="w-4 h-4 text-indigo-600" />
                  <span>Clinic Admin</span>
                </div>
                <span className="text-[11px] text-slate-500 font-mono">admin@carebridge.test &rarr;</span>
              </button>
            </div>
          </div>

          <div className="mt-5 text-center">
            <p className="text-xs text-slate-500">
              Need a patient account?{' '}
              <Link to="/register" className="text-teal-600 hover:underline font-bold">
                Register as Patient
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
