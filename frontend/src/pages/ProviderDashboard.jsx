import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchWithAuth } from '../api/client';
import HealthcareEmptyState from '../components/HealthcareEmptyState';
import AttendanceIntelligenceCard from '../components/AttendanceIntelligenceCard';
import { Link } from 'react-router-dom';
import { 
  Stethoscope, Shield, Building2, Clock, Calendar, ChevronRight, 
  UserCheck, AlertCircle, ArrowRight, Check 
} from 'lucide-react';

export default function ProviderDashboard() {
  const { appUser, getIdToken } = useAuth();
  const [queueItems, setQueueItems] = useState([]);
  const [todayApts, setTodayApts] = useState([]);
  const [followUps, setFollowUps] = useState([]);
  const [loading, setLoading] = useState(true);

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
    try {
      const token = await getIdToken();
      const [qRes, aptRes, fuRes] = await Promise.all([
        fetchWithAuth(`/appointments/provider/queue?clinicId=${activeClinic.clinicId}`, { method: 'GET' }, token),
        fetchWithAuth(`/appointments/provider/today?clinicId=${activeClinic.clinicId}`, { method: 'GET' }, token),
        fetchWithAuth(`/appointments/clinic/${activeClinic.clinicId}/follow-ups`, { method: 'GET' }, token)
      ]);
      if (qRes.ok) setQueueItems(await qRes.json());
      if (aptRes.ok) setTodayApts(await aptRes.json());
      if (fuRes.ok) setFollowUps(await fuRes.json());
    } catch (e) {
      console.error('Error loading provider data:', e);
    } finally {
      setLoading(false);
    }
  }, [activeClinic, getIdToken]);

  useEffect(() => {
    loadProviderData();
  }, [loadProviderData]);

  const formatTime = (isoStr) => isoStr ? new Date(isoStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--';
  const formatDate = (isoStr) => isoStr ? new Date(isoStr).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) : '';

  const checkedInCount = todayApts.filter(a => a.status === 'CHECKED_IN').length;
  const inProgressCount = todayApts.filter(a => a.status === 'IN_PROGRESS').length;
  const completedCount = todayApts.filter(a => a.status === 'COMPLETED').length;

  const pendingFollowUps = followUps.filter(f => f.followUpStatus !== 'SCHEDULED');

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

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold text-teal-700 uppercase tracking-wider">Clinical Workspace</span>
            <h1 className="text-2xl font-bold text-slate-900 mt-0.5">
              {getGreeting()}, <span className="text-teal-700">Dr. {capitalizedName}</span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Clinic: <span className="font-semibold text-slate-800">{activeClinic?.clinicName || 'CareBridge Central Clinic'}</span>
            </p>
          </div>

          <Link
            to="/clinicflow"
            className="btn-primary font-bold shadow-sm"
          >
            <span>Open ClinicFlow Queue &rarr;</span>
          </Link>
        </div>

        {/* TODAY'S OVERVIEW METRICS */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <span className="text-xs text-slate-500 font-medium">Total Scheduled</span>
            <div className="text-2xl font-bold text-slate-900 mt-1">{todayApts.length}</div>
            <span className="text-[11px] text-slate-500">Today's appointments</span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <span className="text-xs text-teal-700 font-medium">Checked In</span>
            <div className="text-2xl font-bold text-teal-700 mt-1">{checkedInCount}</div>
            <span className="text-[11px] text-slate-500">Waiting in queue</span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <span className="text-xs text-sky-700 font-medium">In Progress</span>
            <div className="text-2xl font-bold text-sky-700 mt-1">{inProgressCount}</div>
            <span className="text-[11px] text-slate-500">Active consultation</span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <span className="text-xs text-emerald-700 font-medium">Completed</span>
            <div className="text-2xl font-bold text-emerald-700 mt-1">{completedCount}</div>
            <span className="text-[11px] text-slate-500">Visits completed</span>
          </div>
        </div>

        {/* Main Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main Column: TODAY'S SCHEDULE & QUEUE */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Live Queue */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                  <Clock className="w-4 h-4 text-teal-600" />
                  <span>Waiting Room Queue ({queueItems.length})</span>
                </h3>
                <Link to="/clinicflow" className="text-xs font-semibold text-teal-600 hover:underline">
                  Manage ClinicFlow &rarr;
                </Link>
              </div>

              {loading ? (
                <div className="text-xs text-slate-400 py-6 text-center">Loading queue...</div>
              ) : queueItems.length === 0 ? (
                <HealthcareEmptyState
                  type="queue"
                  title="No Patients Waiting"
                  message="Your live waiting queue is currently clear."
                  badge="Clinic Queue"
                />
              ) : (
                <div className="divide-y divide-slate-100">
                  {queueItems.map((item) => (
                    <div key={item.appointmentId} className="py-3 flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-3">
                        <div className="w-7 h-7 rounded-lg bg-teal-50 text-teal-800 font-bold flex items-center justify-center text-xs">
                          #{item.queuePosition}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">{item.patientName}</div>
                          <div className="text-slate-500 text-[11px]">{item.reason} • Check-in: {formatTime(item.checkedInAt)}</div>
                        </div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Attendance Insights Card */}
            <AttendanceIntelligenceCard predictions={todayApts} loading={loading} />

          </div>

          {/* Sidebar Column */}
          <div className="space-y-6">
            
            {/* FOLLOW-UP ATTENTION WIDGET */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span>Follow-up Attention</span>
                </h3>
                <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  {pendingFollowUps.length} Pending
                </span>
              </div>

              <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                Patients with provider-documented follow-up requirements awaiting scheduling.
              </p>

              {loading ? (
                <div className="text-xs text-slate-400 py-4 text-center">Loading follow-ups...</div>
              ) : followUps.length === 0 ? (
                <div className="p-4 rounded-lg bg-slate-50 text-center text-xs text-slate-500">
                  No follow-up recommendations logged.
                </div>
              ) : (
                <div className="space-y-3">
                  {followUps.slice(0, 4).map((item) => (
                    <div key={item.appointmentId} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2 text-xs">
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

            {/* Provider Identity Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-3 text-xs">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">Provider Identity</h3>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Account Email</span>
                <span className="font-semibold text-slate-800">{appUser?.email}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Assigned Role</span>
                <span className="font-semibold text-teal-700">PROVIDER</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Active Clinic</span>
                <span className="font-semibold text-slate-800">{activeClinic?.clinicName}</span>
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
