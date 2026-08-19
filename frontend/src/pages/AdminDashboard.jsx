import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchWithAuth } from '../api/client';
import { Link } from 'react-router-dom';
import { 
  Building2, Shield, Lock, Layers, AlertCircle, Clock, 
  UserCheck, Activity, AlertTriangle, ChevronRight, CheckCircle2 
} from 'lucide-react';

export default function AdminDashboard() {
  const { appUser, getIdToken } = useAuth();
  const [operationalSummary, setOperationalSummary] = useState(null);
  const [providerActivities, setProviderActivities] = useState([]);
  const [followUpSummary, setFollowUpSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  const userName = appUser?.email ? appUser.email.split('@')[0] : 'Admin';
  const capitalizedName = userName.charAt(0).toUpperCase() + userName.slice(1);
  const activeClinic = appUser?.memberships?.[0];

  const loadAdminData = useCallback(async () => {
    if (!activeClinic) return;
    setLoading(true);
    setError(null);
    try {
      const token = await getIdToken();
      const [sumRes, actRes, fuRes] = await Promise.all([
        fetchWithAuth(`/appointments/clinic/${activeClinic.clinicId}/operational-summary`, { method: 'GET' }, token),
        fetchWithAuth(`/appointments/clinic/${activeClinic.clinicId}/provider-activity`, { method: 'GET' }, token),
        fetchWithAuth(`/appointments/clinic/${activeClinic.clinicId}/follow-up-summary`, { method: 'GET' }, token)
      ]);

      if (sumRes.ok) setOperationalSummary(await sumRes.json());
      if (actRes.ok) setProviderActivities(await actRes.json());
      if (fuRes.ok) setFollowUpSummary(await fuRes.json());
    } catch (e) {
      console.error('Error loading clinic admin metrics:', e);
      setError('Unable to load clinic operational summary. Try refreshing.');
    } finally {
      setLoading(false);
    }
  }, [activeClinic, getIdToken]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <span className="px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider inline-block">
              Clinic Operational Management
            </span>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              {getGreeting()}, <span className="text-teal-700">{capitalizedName}</span>
            </h1>
            <p className="text-sm text-slate-600">
              Managed Clinic: <span className="font-semibold text-slate-800">{activeClinic?.clinicName || 'CareBridge Central Clinic'}</span>
            </p>
          </div>

          <Link
            to="/clinicflow"
            className="bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm px-6 py-3 rounded-xl shadow-md shadow-teal-600/20 hover:shadow-lg transition-all"
          >
            <span>Master Appointments Workspace &rarr;</span>
          </Link>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError(null)} className="font-bold text-rose-600">✕</button>
          </div>
        )}

        {/* 1. CLINIC OPERATIONAL SNAPSHOT (4 Primary Metrics) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Today's Visits</span>
            <div className="text-3xl font-extrabold text-slate-900 mt-1">{operationalSummary?.totalAppointments ?? 0}</div>
            <span className="text-xs text-slate-500">Scheduled today</span>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm">
            <span className="text-xs font-bold text-teal-700 uppercase tracking-wider block">Waiting</span>
            <div className="text-3xl font-extrabold text-teal-700 mt-1">{operationalSummary?.waiting ?? 0}</div>
            <span className="text-xs text-slate-500">In waiting room</span>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm">
            <span className="text-xs font-bold text-amber-700 uppercase tracking-wider block">In Progress</span>
            <div className="text-3xl font-extrabold text-amber-700 mt-1">{operationalSummary?.inProgress ?? 0}</div>
            <span className="text-xs text-slate-500">Active consultations</span>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm">
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider block">Completed</span>
            <div className="text-3xl font-extrabold text-emerald-700 mt-1">{operationalSummary?.completed ?? 0}</div>
            <span className="text-xs text-slate-500">Visits completed</span>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Column */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* PROVIDER ACTIVITY OVERVIEW */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                  <UserCheck className="w-4 h-4 text-teal-600" />
                  <span>Provider Daily Activity ({providerActivities.length})</span>
                </h3>
                <span className="text-[11px] text-slate-500 font-medium">Real-time daily workload</span>
              </div>

              {loading ? (
                <div className="text-xs text-slate-400 py-6 text-center">Loading provider activity...</div>
              ) : providerActivities.length === 0 ? (
                <div className="p-4 rounded-lg bg-slate-50 text-center text-xs text-slate-500">
                  No active providers registered in clinic.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700">
                    <thead className="bg-slate-50 text-slate-900 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3">Doctor / Provider</th>
                        <th className="px-4 py-3 text-center">Today's Visits</th>
                        <th className="px-4 py-3 text-center">Waiting</th>
                        <th className="px-4 py-3 text-center">In Progress</th>
                        <th className="px-4 py-3 text-center">Completed</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {providerActivities.map((prov) => (
                        <tr key={prov.providerUserId} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3 font-bold text-slate-900">
                            Dr. {prov.providerName}
                            <span className="block text-[11px] font-normal text-slate-500">{prov.providerEmail}</span>
                          </td>
                          <td className="px-4 py-3 text-center font-semibold text-slate-900">{prov.todayAppointments}</td>
                          <td className="px-4 py-3 text-center font-bold text-teal-700">{prov.waiting}</td>
                          <td className="px-4 py-3 text-center font-bold text-amber-700">{prov.inProgress}</td>
                          <td className="px-4 py-3 text-center font-bold text-emerald-700">{prov.completed}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* FOLLOW-UP OVERVIEW WIDGET */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span>Follow-up Operational Overview</span>
                </h3>
                <span className="text-[11px] font-semibold text-slate-500">
                  {followUpSummary?.totalFollowUpRequiredCount || 0} Total Documented
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-xl font-bold text-slate-900">{followUpSummary?.pendingCount || 0}</div>
                  <div className="text-[11px] text-slate-500 font-medium">Pending</div>
                </div>

                <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200">
                  <div className="text-xl font-bold text-amber-900">{followUpSummary?.dueSoonCount || 0}</div>
                  <div className="text-[11px] text-amber-800 font-medium">Due Soon (7 Days)</div>
                </div>

                <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200">
                  <div className="text-xl font-bold text-rose-900">{(followUpSummary?.dueCount || 0) + (followUpSummary?.overdueCount || 0)}</div>
                  <div className="text-[11px] text-rose-800 font-medium">Due / Overdue</div>
                </div>

                <div className="p-3.5 rounded-lg bg-teal-50 border border-teal-200">
                  <div className="text-xl font-bold text-teal-900">{followUpSummary?.scheduledCount || 0}</div>
                  <div className="text-[11px] text-teal-800 font-medium">Scheduled</div>
                </div>
              </div>
            </div>

          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            
            {/* ATTENDANCE OVERVIEW */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4 text-xs">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2 border-b border-slate-100 pb-3">
                <Activity className="w-4 h-4 text-teal-600" />
                <span>Attendance Operational Risk</span>
              </h3>

              <div className="p-3.5 rounded-lg bg-teal-50/60 border border-teal-200 flex items-center justify-between">
                <div>
                  <span className="font-bold text-teal-900 block">Attendance Attention Count</span>
                  <span className="text-[11px] text-teal-700">Today's high/medium risk visits</span>
                </div>
                <div className="text-2xl font-bold text-teal-800">{operationalSummary?.attendanceAttentionCount ?? 0}</div>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed">
                Derived from Attendance Intelligence historical patient analysis.
              </p>
            </div>

            {/* Admin Identity */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-3 text-xs">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2 border-b border-slate-100 pb-2">
                <Shield className="w-4 h-4 text-teal-600" />
                <span>Admin Identity</span>
              </h3>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Email</span>
                <span className="font-medium text-slate-800 truncate max-w-[140px]">{appUser?.email}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Role</span>
                <span className="font-bold text-teal-700">{appUser?.role}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Tenant</span>
                <span className="font-medium text-slate-800">{activeClinic?.clinicName}</span>
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
