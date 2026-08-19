import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchWithAuth } from '../api/client';
import HealthcareEmptyState from '../components/HealthcareEmptyState';
import AttendanceIntelligenceCard from '../components/AttendanceIntelligenceCard';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Stethoscope, Shield, Building2, Clock, Calendar, ChevronRight, 
  UserCheck, AlertCircle, ArrowRight, Check, Play, Activity, AlertTriangle 
} from 'lucide-react';

export default function ProviderDashboard() {
  const { appUser, getIdToken } = useAuth();
  const navigate = useNavigate();
  const [queueItems, setQueueItems] = useState([]);
  const [todayApts, setTodayApts] = useState([]);
  const [followUps, setFollowUps] = useState([]);
  const [todaySummary, setTodaySummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);

  const activeClinic = appUser?.memberships?.[0];

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  const userName = appUser?.email ? appUser.email.split('@')[0] : 'Provider';
  const capitalizedName = userName.charAt(0).toUpperCase() + userName.slice(1);

  const loadProviderData = useCallback(async () => {
    if (!activeClinic) return;
    setLoading(true);
    setError(null);
    try {
      const token = await getIdToken();
      const [qRes, aptRes, fuRes, sumRes] = await Promise.all([
        fetchWithAuth(`/appointments/provider/queue?clinicId=${activeClinic.clinicId}`, { method: 'GET' }, token),
        fetchWithAuth(`/appointments/provider/today?clinicId=${activeClinic.clinicId}`, { method: 'GET' }, token),
        fetchWithAuth(`/appointments/clinic/${activeClinic.clinicId}/follow-ups`, { method: 'GET' }, token),
        fetchWithAuth(`/appointments/provider/today-summary?clinicId=${activeClinic.clinicId}`, { method: 'GET' }, token)
      ]);

      if (qRes.ok) setQueueItems(await qRes.json());
      if (aptRes.ok) setTodayApts(await aptRes.json());
      if (fuRes.ok) setFollowUps(await fuRes.json());
      if (sumRes.ok) setTodaySummary(await sumRes.json());
    } catch (e) {
      console.error('Error loading provider data:', e);
      setError('Failed to load clinic operational data. Please refresh.');
    } finally {
      setLoading(false);
    }
  }, [activeClinic, getIdToken]);

  useEffect(() => {
    loadProviderData();
  }, [loadProviderData]);

  const handleStartVisit = async (id) => {
    setActionLoading(true);
    try {
      const token = await getIdToken();
      const res = await fetchWithAuth(`/appointments/${id}/start`, { method: 'PATCH' }, token);
      if (res.ok) {
        await loadProviderData();
      } else {
        setError('Failed to start visit.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const formatTime = (isoStr) => isoStr ? new Date(isoStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--';
  const formatDate = (isoStr) => isoStr ? new Date(isoStr).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) : '';

  // Calculate sorted follow-ups (OVERDUE -> DUE -> DUE_SOON -> PENDING)
  const sortedFollowUps = [...followUps].sort((a, b) => {
    const priority = { OVERDUE: 1, DUE: 2, PENDING: 3, SCHEDULED: 4 };
    return (priority[a.followUpStatus] || 9) - (priority[b.followUpStatus] || 9);
  });

  const nextWaitingPatient = queueItems.find(i => i.status === 'CHECKED_IN' || i.status === 'IN_QUEUE');

  const getFollowUpStatusBadge = (status) => {
    switch (status) {
      case 'SCHEDULED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-200">Scheduled</span>;
      case 'DUE':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">Due Today</span>;
      case 'OVERDUE':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-800 border border-rose-200">Overdue</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-50 text-sky-800 border border-sky-200">Pending</span>;
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'SCHEDULED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">Scheduled</span>;
      case 'CHECKED_IN':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-200">Checked In</span>;
      case 'IN_QUEUE':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-50 text-sky-800 border border-sky-200">In Queue</span>;
      case 'IN_PROGRESS':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-900 border border-amber-200">In Progress</span>;
      case 'COMPLETED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">Completed</span>;
      case 'CANCELLED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-800 border border-rose-200">Cancelled</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">{status}</span>;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <span className="px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider inline-block">
              Clinical Operational Workspace
            </span>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              {getGreeting()}, <span className="text-teal-700">Dr. {capitalizedName}</span>
            </h1>
            <p className="text-sm text-slate-600">
              Active Clinic: <span className="font-semibold text-slate-800">{activeClinic?.clinicName || 'CareBridge Central Clinic'}</span>
            </p>
          </div>

          <div className="flex items-center space-x-3">
            {nextWaitingPatient && (
              <button
                onClick={() => handleStartVisit(nextWaitingPatient.appointmentId)}
                disabled={actionLoading}
                className="bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm px-5 py-3 rounded-xl shadow-md shadow-teal-600/20 hover:shadow-lg transition-all flex items-center space-x-2"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Start Next Visit (#{nextWaitingPatient.queuePosition})</span>
              </button>
            )}
            <Link to="/clinicflow" className="btn-secondary py-3 text-sm">
              <span>ClinicFlow Workspace &rarr;</span>
            </Link>
          </div>
        </div>

        {/* Error State */}
        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError(null)} className="font-bold text-rose-600">✕</button>
          </div>
        )}

        {/* 1. TODAY'S CLINIC — 4 PRIMARY OPERATIONAL METRICS */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Today's Visits</span>
            <div className="text-3xl font-extrabold text-slate-900 mt-1">{todaySummary?.totalAppointments ?? todayApts.length}</div>
            <span className="text-xs text-slate-500">Scheduled today</span>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm">
            <span className="text-xs font-bold text-teal-700 uppercase tracking-wider block">Waiting</span>
            <div className="text-3xl font-extrabold text-teal-700 mt-1">{todaySummary?.waiting ?? queueItems.length}</div>
            <span className="text-xs text-slate-500">In waiting room</span>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm">
            <span className="text-xs font-bold text-amber-700 uppercase tracking-wider block">In Progress</span>
            <div className="text-3xl font-extrabold text-amber-700 mt-1">{todaySummary?.inProgress ?? todayApts.filter(a => a.status === 'IN_PROGRESS').length}</div>
            <span className="text-xs text-slate-500">Active consultation</span>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm">
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider block">Completed</span>
            <div className="text-3xl font-extrabold text-emerald-700 mt-1">{todaySummary?.completed ?? todayApts.filter(a => a.status === 'COMPLETED').length}</div>
            <span className="text-xs text-slate-500">Visits completed</span>
          </div>
        </div>

        {/* Workspace Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Column */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* CURRENT QUEUE */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                  <Clock className="w-4 h-4 text-teal-600" />
                  <span>Current Queue ({queueItems.length})</span>
                </h3>
                <Link to="/clinicflow" className="text-xs font-semibold text-teal-600 hover:underline">
                  Manage Queue &rarr;
                </Link>
              </div>

              {loading ? (
                <div className="text-xs text-slate-400 py-6 text-center">Loading live queue...</div>
              ) : queueItems.length === 0 ? (
                <HealthcareEmptyState
                  type="queue"
                  title="Nobody Currently Waiting"
                  message="Your live waiting room queue is clear."
                  badge="Clinic Queue"
                />
              ) : (
                <div className="divide-y divide-slate-100">
                  {queueItems.map((item) => (
                    <div key={item.appointmentId} className="py-3 flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-3">
                        <div className="w-7 h-7 rounded-lg bg-teal-50 text-teal-800 font-bold flex items-center justify-center text-xs border border-teal-200">
                          #{item.queuePosition}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">{item.patientName}</div>
                          <div className="text-slate-500 text-[11px]">{item.reason} • Arrived: {formatTime(item.checkedInAt)}</div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        {getStatusBadge(item.status)}
                        {item.status !== 'IN_PROGRESS' && (
                          <button
                            onClick={() => handleStartVisit(item.appointmentId)}
                            disabled={actionLoading}
                            className="btn-primary text-xs py-1 px-2.5"
                          >
                            <span>Start Visit</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* TODAY'S APPOINTMENT SCHEDULE */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                  <Calendar className="w-4 h-4 text-sky-600" />
                  <span>Today's Schedule ({todayApts.length})</span>
                </h3>
                <Link to="/clinicflow" className="text-xs font-semibold text-teal-600 hover:underline">
                  Full Workspace &rarr;
                </Link>
              </div>

              {loading ? (
                <div className="text-xs text-slate-400 py-6 text-center">Loading schedule...</div>
              ) : todayApts.length === 0 ? (
                <HealthcareEmptyState
                  type="calendar"
                  title="No Appointments Today"
                  message="No visits are scheduled for today."
                  badge="Schedule"
                />
              ) : (
                <div className="space-y-3">
                  {todayApts.map((apt) => (
                    <div key={apt.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="flex items-start space-x-3">
                        <div className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-center font-bold text-slate-900 shrink-0">
                          {formatTime(apt.scheduledStart)}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">{apt.patientEmail ? apt.patientEmail.split('@')[0] : 'Patient'}</div>
                          <div className="text-slate-500 text-[11px] mt-0.5">{apt.reason}</div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 shrink-0">
                        {apt.followUpRequired && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            Follow-up Req
                          </span>
                        )}
                        {getStatusBadge(apt.status)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* Sidebar Column */}
          <div className="space-y-6">
            
            {/* FOLLOW-UP ATTENTION */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span>Follow-up Attention</span>
                </h3>
                <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  {followUps.filter(f => f.followUpStatus !== 'SCHEDULED').length} Awaiting
                </span>
              </div>

              <p className="text-sm text-slate-500 mb-4 leading-relaxed">
                Provider-requested follow-ups sorted by operational priority.
              </p>

              {loading ? (
                <div className="text-xs text-slate-400 py-4 text-center">Loading follow-ups...</div>
              ) : sortedFollowUps.length === 0 ? (
                <div className="p-4 rounded-lg bg-slate-50 text-center text-xs text-slate-500">
                  All follow-ups are up to date.
                </div>
              ) : (
                <div className="space-y-3">
                  {sortedFollowUps.slice(0, 4).map((item) => (
                    <div key={item.appointmentId} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">{item.patientName}</span>
                        {getFollowUpStatusBadge(item.followUpStatus)}
                      </div>

                      <div className="text-[11px] text-slate-600">
                        Due: <span className="font-semibold text-slate-800">{formatDate(item.followUpDueDate)}</span>
                      </div>

                      {item.followUpNote && (
                        <div className="text-[11px] text-slate-500 italic bg-white p-1.5 rounded border border-slate-200">
                          "{item.followUpNote}"
                        </div>
                      )}

                      {item.followUpStatus !== 'SCHEDULED' && (
                        <Link
                          to={`/book-appointment?parentAppointmentId=${item.appointmentId}&clinicId=${item.clinicId}&providerUserId=${item.providerUserId}&patientUserId=${item.patientUserId}`}
                          className="btn-primary text-xs py-1 px-2.5 font-bold w-full justify-center mt-1"
                        >
                          <span>Schedule Follow-up</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* ATTENDANCE INSIGHTS */}
            <AttendanceIntelligenceCard predictions={todayApts} loading={loading} />

          </div>

        </div>

      </div>
    </div>
  );
}
