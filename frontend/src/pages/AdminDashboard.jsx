import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchWithAuth } from '../api/client';
import { Link } from 'react-router-dom';
import { Building2, Shield, Lock, Layers, AlertCircle, Clock } from 'lucide-react';

export default function AdminDashboard() {
  const { appUser, getIdToken } = useAuth();
  const [metrics, setMetrics] = useState(null);
  const [followUpSummary, setFollowUpSummary] = useState(null);
  const [loadingMetrics, setLoadingMetrics] = useState(true);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  const userName = appUser?.email ? appUser.email.split('@')[0] : 'Admin';
  const capitalizedName = userName.charAt(0).toUpperCase() + userName.slice(1);
  const activeClinic = appUser?.memberships?.[0];

  const loadData = useCallback(async () => {
    if (!activeClinic) return;
    setLoadingMetrics(true);
    try {
      const token = await getIdToken();
      const [mRes, fuRes] = await Promise.all([
        fetchWithAuth(`/appointments/clinic/${activeClinic.clinicId}/metrics`, { method: 'GET' }, token),
        fetchWithAuth(`/appointments/clinic/${activeClinic.clinicId}/follow-up-summary`, { method: 'GET' }, token)
      ]);
      if (mRes.ok) setMetrics(await mRes.json());
      if (fuRes.ok) setFollowUpSummary(await fuRes.json());
    } catch (e) {
      console.error('Error loading clinic admin metrics:', e);
    } finally {
      setLoadingMetrics(false);
    }
  }, [activeClinic, getIdToken]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold text-teal-700 uppercase tracking-wider">Clinic Administration</span>
            <h1 className="text-2xl font-bold text-slate-900 mt-0.5">
              {getGreeting()}, <span className="text-teal-700">{capitalizedName}</span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Managed Clinic: <span className="font-semibold text-slate-800">{activeClinic?.clinicName || 'CareBridge Central Clinic'}</span>
            </p>
          </div>

          <Link
            to="/clinicflow"
            className="btn-primary font-bold shadow-sm"
          >
            <span>Master Appointments &rarr;</span>
          </Link>
        </div>

        {/* METRICS GRID */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <span className="text-xs text-slate-500 font-medium">Total Appointments</span>
            <div className="text-2xl font-bold text-slate-900 mt-1">{metrics?.totalAppointments || 0}</div>
            <span className="text-[11px] text-slate-500">Clinic total</span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <span className="text-xs text-sky-700 font-medium">Scheduled</span>
            <div className="text-2xl font-bold text-sky-700 mt-1">{metrics?.scheduledCount || 0}</div>
            <span className="text-[11px] text-slate-500">Upcoming visits</span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <span className="text-xs text-teal-700 font-medium">Checked In / Queue</span>
            <div className="text-2xl font-bold text-teal-700 mt-1">{(metrics?.checkedInCount || 0) + (metrics?.inQueueCount || 0)}</div>
            <span className="text-[11px] text-slate-500">Waiting in queue</span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <span className="text-xs text-emerald-700 font-medium">Completed</span>
            <div className="text-2xl font-bold text-emerald-700 mt-1">{metrics?.completedCount || 0}</div>
            <span className="text-[11px] text-slate-500">Visits completed</span>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main Column */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* FOLLOW-UP OPERATIONAL OVERVIEW WIDGET */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span>Follow-up Operational Overview</span>
                </h3>
                <span className="text-[11px] font-semibold text-slate-500">
                  {followUpSummary?.totalFollowUpRequiredCount || 0} Total Documented
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-lg font-bold text-slate-900">{followUpSummary?.pendingCount || 0}</div>
                  <div className="text-[11px] text-slate-500 font-medium">Pending</div>
                </div>

                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                  <div className="text-lg font-bold text-amber-900">{followUpSummary?.dueSoonCount || 0}</div>
                  <div className="text-[11px] text-amber-800 font-medium">Due Soon (7 Days)</div>
                </div>

                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200">
                  <div className="text-lg font-bold text-rose-900">{(followUpSummary?.dueCount || 0) + (followUpSummary?.overdueCount || 0)}</div>
                  <div className="text-[11px] text-rose-800 font-medium">Due / Overdue</div>
                </div>

                <div className="p-3 rounded-lg bg-teal-50 border border-teal-200">
                  <div className="text-lg font-bold text-teal-900">{followUpSummary?.scheduledCount || 0}</div>
                  <div className="text-[11px] text-teal-800 font-medium">Scheduled</div>
                </div>
              </div>
            </div>

            {/* Clinic Shortcuts */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-3">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2 border-b border-slate-100 pb-3">
                <Layers className="w-4 h-4 text-teal-600" />
                <span>Clinic Management Shortcuts</span>
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Access master appointments, clinic staff management, waiting room queues, and operational metrics.
              </p>
              <div className="pt-2 flex items-center space-x-3">
                <Link to="/clinicflow" className="btn-primary">
                  <span>Open Master ClinicFlow Workspace</span>
                </Link>
              </div>
            </div>

          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-3 text-xs">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2 border-b border-slate-100 pb-2">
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
