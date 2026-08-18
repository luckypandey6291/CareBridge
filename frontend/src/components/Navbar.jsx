import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationCenter from './NotificationCenter';
import CareBridgeLogo from './CareBridgeLogo';
import { LogOut, Menu, X, Info, LayoutDashboard, Compass, Layers, Clock, Shield, CalendarPlus, FileText } from 'lucide-react';

export default function Navbar() {
  const { appUser, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const getDashboardRoute = () => {
    if (!appUser) return '/login';
    if (appUser.role === 'PATIENT') return '/patient/dashboard';
    if (appUser.role === 'PROVIDER') return '/provider/dashboard';
    if (appUser.role === 'CLINIC_ADMIN') return '/admin/dashboard';
    return '/patient/dashboard';
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <CareBridgeLogo className="w-8 h-8" showText={true} />
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center space-x-1 sm:space-x-2">
            <Link
              to="/about"
              className={`text-xs font-semibold px-3 py-2 rounded-lg transition-colors flex items-center space-x-1.5 ${
                isActive('/about')
                  ? 'bg-slate-100 text-teal-700 font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Info className="w-4 h-4 text-teal-600" />
              <span>About Platform</span>
            </Link>

            {appUser ? (
              <>
                <Link
                  to={getDashboardRoute()}
                  className={`text-xs font-semibold px-3 py-2 rounded-lg transition-colors flex items-center space-x-1.5 ${
                    location.pathname.includes('/dashboard')
                      ? 'bg-teal-50 text-teal-800 border border-teal-200 font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4 text-teal-600" />
                  <span>Dashboard</span>
                </Link>

                <Link
                  to="/clinicflow"
                  className={`text-xs font-semibold px-3 py-2 rounded-lg transition-colors flex items-center space-x-1.5 ${
                    isActive('/clinicflow')
                      ? 'bg-teal-50 text-teal-800 border border-teal-200 font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Clock className="w-4 h-4 text-teal-600" />
                  <span>Appointments</span>
                </Link>

                {appUser.role === 'PATIENT' && (
                  <>
                    <Link
                      to="/patient/history"
                      className={`text-xs font-semibold px-3 py-2 rounded-lg transition-colors flex items-center space-x-1.5 ${
                        isActive('/patient/history')
                          ? 'bg-teal-50 text-teal-800 border border-teal-200 font-bold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <FileText className="w-4 h-4 text-teal-600" />
                      <span>Health History</span>
                    </Link>

                    <Link
                      to="/book-appointment"
                      className={`text-xs font-semibold px-3 py-2 rounded-lg transition-colors flex items-center space-x-1.5 ${
                        isActive('/book-appointment')
                          ? 'bg-teal-600 text-white font-bold shadow-xs'
                          : 'bg-teal-50 text-teal-700 border border-teal-200 hover:bg-teal-100'
                      }`}
                    >
                      <CalendarPlus className="w-4 h-4" />
                      <span>Book Appointment</span>
                    </Link>

                    <Link
                      to="/insurance"
                      className={`text-xs font-semibold px-3 py-2 rounded-lg transition-colors flex items-center space-x-1.5 ${
                        isActive('/insurance')
                          ? 'bg-sky-50 text-sky-800 border border-sky-200 font-bold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <Shield className="w-4 h-4 text-sky-600" />
                      <span>Insurance Intelligence</span>
                    </Link>
                  </>
                )}
              </>
            ) : null}
          </div>

          {/* Right Action Menu */}
          <div className="hidden md:flex items-center space-x-3">
            {appUser ? (
              <>
                <NotificationCenter />
                <div className="h-4 w-px bg-slate-200"></div>
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 text-teal-800 font-bold flex items-center justify-center text-xs border border-teal-200">
                    {appUser.email?.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex flex-col text-left">
                    <span className="text-xs font-bold text-slate-800 leading-none truncate max-w-[100px]">
                      {appUser.email?.split('@')[0]}
                    </span>
                    <span className="text-[10px] text-teal-700 font-semibold leading-none mt-0.5">
                      {appUser.role}
                    </span>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <div className="flex items-center space-x-2">
                <Link to="/login" className="btn-secondary">
                  <span>Sign In</span>
                </Link>
                <Link to="/register" className="btn-primary">
                  <span>Register Account</span>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center space-x-2">
            {appUser && <NotificationCenter />}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 focus:outline-none"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-2 pb-4 space-y-2 text-xs">
          <Link
            to="/about"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-slate-700 font-medium hover:text-teal-600"
          >
            About Platform
          </Link>

          {appUser ? (
            <>
              <Link
                to={getDashboardRoute()}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 text-slate-700 font-medium hover:text-teal-600"
              >
                Dashboard
              </Link>
              <Link
                to="/clinicflow"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 text-slate-700 font-medium hover:text-teal-600"
              >
                Appointments
              </Link>
              {appUser.role === 'PATIENT' && (
                <>
                  <Link
                    to="/patient/history"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2 text-slate-700 font-medium hover:text-teal-600"
                  >
                    Health History
                  </Link>
                  <Link
                    to="/book-appointment"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2 text-teal-700 font-bold"
                  >
                    + Book Appointment
                  </Link>
                  <Link
                    to="/insurance"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2 text-sky-700 font-medium"
                  >
                    Insurance Intelligence
                  </Link>
                </>
              )}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <span className="text-slate-500 font-medium">{appUser.email}</span>
                <button
                  onClick={() => { setMobileMenuOpen(false); handleLogout(); }}
                  className="text-rose-600 font-bold"
                >
                  Sign Out
                </button>
              </div>
            </>
          ) : (
            <div className="pt-2 border-t border-slate-100 flex flex-col space-y-2">
              <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="btn-secondary text-center">
                Sign In
              </Link>
              <Link to="/register" onClick={() => setMobileMenuOpen(false)} className="btn-primary text-center">
                Register Account
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}
