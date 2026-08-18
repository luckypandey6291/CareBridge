import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchWithAuth } from '../api/client';
import HealthcareEmptyState from '../components/HealthcareEmptyState';
import AttendanceIntelligenceCard, { AttendanceRiskBadge } from '../components/AttendanceIntelligenceCard';
import AttendancePredictionModal from '../components/AttendancePredictionModal';
import {
  Calendar, Clock, CheckCircle2, AlertCircle, RefreshCw, X, Plus,
  Layers, Play, Check, Ban, Building2, User
} from 'lucide-react';

export default function AppointmentsPage() {
  const { appUser, getIdToken } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [queueItems, setQueueItems] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [predictionsMap, setPredictionsMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  
  // New Appointment Modal State
  const [showModal, setShowModal] = useState(false);
  const [newPatientEmail, setNewPatientEmail] = useState('');
  const [newProviderEmail, setNewProviderEmail] = useState('');
  const [newStart, setNewStart] = useState('');
  const [newReason, setNewReason] = useState('General Consultation');
  const [newNotes, setNewNotes] = useState('');

  // Complete Visit Modal State (Follow-up Tracking)
  const [completingAptId, setCompletingAptId] = useState(null);
  const [fuRequired, setFuRequired] = useState(false);
  const [fuOption, setFuOption] = useState('14'); // '7', '14', '30', 'custom'
  const [fuCustomDate, setFuCustomDate] = useState('');
  const [fuNote, setFuNote] = useState('');

  // Attendance Detail Modal State
  const [selectedAptForModal, setSelectedAptForModal] = useState(null);
  const [selectedPredictionForModal, setSelectedPredictionForModal] = useState(null);

  const activeClinic = appUser?.memberships?.[0];

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const token = await getIdToken();
      
      if (appUser?.role === 'PATIENT') {
        const res = await fetchWithAuth('/appointments/my', { method: 'GET' }, token);
        if (res.ok) setAppointments(await res.json());
      } else if (appUser?.role === 'PROVIDER' && activeClinic) {
        const [qRes, aptRes] = await Promise.all([
          fetchWithAuth(`/appointments/provider/queue?clinicId=${activeClinic.clinicId}`, { method: 'GET' }, token),
          fetchWithAuth(`/appointments/provider/today?clinicId=${activeClinic.clinicId}`, { method: 'GET' }, token)
        ]);
        if (qRes.ok) setQueueItems(await qRes.json());
        if (aptRes.ok) setAppointments(await aptRes.json());
      } else if (appUser?.role === 'CLINIC_ADMIN' && activeClinic) {
        const [mRes, aptRes] = await Promise.all([
          fetchWithAuth(`/appointments/clinic/${activeClinic.clinicId}/metrics`, { method: 'GET' }, token),
          fetchWithAuth(`/appointments/clinic/${activeClinic.clinicId}/all`, { method: 'GET' }, token)
        ]);
        if (mRes.ok) setMetrics(await mRes.json());
        if (aptRes.ok) setAppointments(await aptRes.json());
      }
    } catch (err) {
      console.error('Failed to load ClinicFlow data:', err);
      setError('Failed to fetch clinic data.');
    } finally {
      setLoading(false);
    }
  }, [appUser, activeClinic, getIdToken]);

  const loadAttendancePredictions = useCallback(async () => {
    if (appUser?.role === 'PATIENT' || appointments.length === 0) return;
    try {
      const token = await getIdToken();
      const newMap = {};
      await Promise.all(
        appointments.map(async (apt) => {
          try {
            const res = await fetchWithAuth(`/appointments/${apt.id}/attendance-prediction`, { method: 'GET' }, token);
            if (res.ok) {
              const data = await res.json();
              newMap[apt.id] = data;
            }
          } catch (e) {
            console.error(`Failed risk eval for apt ${apt.id}:`, e);
          }
        })
      );
      setPredictionsMap(newMap);
    } catch (e) {
      console.error('Error fetching attendance predictions:', e);
    }
  }, [appUser, appointments, getIdToken]);

  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => { loadAttendancePredictions(); }, [appointments]);

  const openPredictionModal = (apt) => {
    setSelectedAptForModal(apt);
    setSelectedPredictionForModal(predictionsMap[apt.id] || null);
  };

  const handleCheckIn = async (id) => {
    setActionLoading(true);
    try {
      const token = await getIdToken();
      const res = await fetchWithAuth(`/appointments/${id}/check-in`, { method: 'PATCH' }, token);
      if (res.ok) await loadData();
      else setError((await res.json()).message || 'Check-in failed');
    } catch (err) {
      setError(err.message);
    } finally { setActionLoading(false); }
  };

  const handleStartVisit = async (id) => {
    setActionLoading(true);
    try {
      const token = await getIdToken();
      const res = await fetchWithAuth(`/appointments/${id}/start`, { method: 'PATCH' }, token);
      if (res.ok) await loadData();
      else setError((await res.json()).message || 'Failed to start visit');
    } catch (err) {
      setError(err.message);
    } finally { setActionLoading(false); }
  };

  const openCompleteModal = (id) => {
    setCompletingAptId(id);
    setFuRequired(false);
    setFuOption('14');
    setFuCustomDate('');
    setFuNote('');
  };

  const submitCompleteVisit = async (e) => {
    e.preventDefault();
    if (!completingAptId) return;
    setActionLoading(true);
    try {
      const token = await getIdToken();
      const payload = {
        status: 'COMPLETED',
        followUpRequired: fuRequired
      };

      if (fuRequired) {
        if (fuOption === 'custom') {
          if (!fuCustomDate) {
            setError('Please select a custom follow-up due date.');
            setActionLoading(false);
            return;
          }
          payload.followUpDueDate = fuCustomDate;
        } else {
          payload.followUpDays = parseInt(fuOption, 10);
        }
        if (fuNote.trim()) {
          payload.followUpNote = fuNote.trim();
        }
      }

      const res = await fetchWithAuth(`/appointments/${completingAptId}/complete`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      }, token);

      if (res.ok) {
        setCompletingAptId(null);
        await loadData();
      } else {
        const data = await res.json();
        setError(data.message || 'Failed to complete visit.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async (id) => {
    setActionLoading(true);
    try {
      const token = await getIdToken();
      const res = await fetchWithAuth(`/appointments/${id}/cancel`, { method: 'PATCH' }, token);
      if (res.ok) await loadData();
      else setError((await res.json()).message || 'Failed to cancel appointment');
    } catch (err) {
      setError(err.message);
    } finally { setActionLoading(false); }
  };

  const handleCreateAppointment = async (e) => {
    e.preventDefault();
    if (!activeClinic) return setError('No active clinic membership');
    setActionLoading(true);
    try {
      const token = await getIdToken();
      const payload = {
        clinicId: activeClinic.clinicId,
        patientEmail: newPatientEmail.trim(),
        providerEmail: newProviderEmail.trim(),
        scheduledStart: new Date(newStart).toISOString(),
        scheduledEnd: new Date(new Date(newStart).getTime() + 30 * 60000).toISOString(),
        reason: newReason.trim() || 'General Consultation',
        notes: newNotes.trim()
      };
      const res = await fetchWithAuth('/appointments', { method: 'POST', body: JSON.stringify(payload) }, token);
      if (res.ok) {
        setShowModal(false);
        setNewPatientEmail('');
        setNewProviderEmail('');
        setNewStart('');
        setNewReason('General Consultation');
        setNewNotes('');
        await loadData();
      } else {
        const data = await res.json();
        setError(data.message || 'Failed to create appointment');
      }
    } catch (err) {
      setError(err.message);
    } finally { setActionLoading(false); }
  };

  const formatTime = (isoStr) => isoStr ? new Date(isoStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--';
  const formatDate = (isoStr) => isoStr ? new Date(isoStr).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : '';

  const getStatusBadge = (status) => {
    switch (status) {
      case 'SCHEDULED':
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">SCHEDULED</span>;
      case 'CHECKED_IN':
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-800 border border-teal-200">CHECKED IN</span>;
      case 'IN_QUEUE':
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-800 border border-sky-200">IN QUEUE</span>;
      case 'IN_PROGRESS':
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-900 border border-amber-200">IN PROGRESS</span>;
      case 'COMPLETED':
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">COMPLETED</span>;
      case 'CANCELLED':
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-800 border border-rose-200">CANCELLED</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200">{status}</span>;
    }
  };

  const activeAppointments = appointments.filter(a => a.status !== 'CANCELLED');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8 font-sans">
      
      {/* 1. Header Bar */}
      <div className="max-w-7xl mx-auto pb-5 border-b border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 border border-teal-200 flex items-center justify-center font-bold shadow-sm">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
              <span>ClinicFlow Workspace</span>
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Appointment Schedule, Live Queue & Patient Visit Management
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={loadData}
            disabled={loading}
            className="btn-secondary"
            title="Refresh Data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          {activeClinic && (appUser?.role === 'CLINIC_ADMIN' || appUser?.role === 'PROVIDER') && (
            <button
              onClick={() => setShowModal(true)}
              className="btn-primary"
            >
              <Plus className="w-4 h-4" />
              <span>New Appointment</span>
            </button>
          )}
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="max-w-7xl mx-auto mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
          <div className="flex items-center space-x-2 font-medium">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')} className="text-rose-600 font-bold">✕</button>
        </div>
      )}

      {/* 2. Admin Operational Metrics Bar */}
      {appUser?.role === 'CLINIC_ADMIN' && metrics && (
        <div className="max-w-7xl mx-auto mt-6 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-center shadow-sm">
            <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Total</div>
            <div className="text-lg font-bold text-slate-900 mt-0.5">{metrics.totalAppointments}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-center shadow-sm">
            <div className="text-[10px] text-sky-700 uppercase font-bold tracking-wider">Scheduled</div>
            <div className="text-lg font-bold text-sky-700 mt-0.5">{metrics.scheduledCount}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-center shadow-sm">
            <div className="text-[10px] text-teal-700 uppercase font-bold tracking-wider">Checked In</div>
            <div className="text-lg font-bold text-teal-700 mt-0.5">{metrics.checkedInCount}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-center shadow-sm">
            <div className="text-[10px] text-amber-700 uppercase font-bold tracking-wider">In Queue</div>
            <div className="text-lg font-bold text-amber-700 mt-0.5">{metrics.inQueueCount}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-center shadow-sm">
            <div className="text-[10px] text-indigo-700 uppercase font-bold tracking-wider">In Progress</div>
            <div className="text-lg font-bold text-indigo-700 mt-0.5">{metrics.inProgressCount}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-center shadow-sm">
            <div className="text-[10px] text-emerald-700 uppercase font-bold tracking-wider">Completed</div>
            <div className="text-lg font-bold text-emerald-700 mt-0.5">{metrics.completedCount}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-center shadow-sm">
            <div className="text-[10px] text-rose-700 uppercase font-bold tracking-wider">Cancelled</div>
            <div className="text-lg font-bold text-rose-700 mt-0.5">{metrics.cancelledCount}</div>
          </div>
        </div>
      )}

      {/* Attendance Intelligence Dashboard Panel */}
      {(appUser?.role === 'PROVIDER' || appUser?.role === 'CLINIC_ADMIN') && (
        <div className="max-w-7xl mx-auto mt-6">
          <AttendanceIntelligenceCard predictions={Object.values(predictionsMap)} loading={loading} />
        </div>
      )}

      {/* 3. Main Workspace Grid */}
      <div className="max-w-7xl mx-auto mt-6">
        
        {/* PROVIDER WORKSPACE VIEW */}
        {appUser?.role === 'PROVIDER' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Live Queue Section */}
            <div className="lg:col-span-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                  <Clock className="w-4 h-4 text-teal-600" />
                  <span>Waiting Room Queue ({queueItems.length})</span>
                </h2>
              </div>

              {queueItems.length === 0 ? (
                <HealthcareEmptyState
                  type="queue"
                  title="Queue is Empty"
                  message="No patients currently waiting in queue."
                  badge="Live Queue"
                />
              ) : (
                <div className="space-y-3">
                  {queueItems.map((item) => (
                    <div key={item.appointmentId} className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-800 font-bold flex items-center justify-center">
                          #{item.queuePosition}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">{item.patientName}</div>
                          <div className="text-slate-500 text-[11px]">{item.reason} • Arrived: {formatTime(item.checkedInAt)}</div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        {(item.status === 'CHECKED_IN' || item.status === 'IN_QUEUE') && (
                          <button
                            onClick={() => handleStartVisit(item.appointmentId)}
                            disabled={actionLoading}
                            className="btn-primary"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Start Visit</span>
                          </button>
                        )}

                        {item.status === 'IN_PROGRESS' && (
                          <button
                            onClick={() => openCompleteModal(item.appointmentId)}
                            disabled={actionLoading}
                            className="btn-primary bg-emerald-600 hover:bg-emerald-700"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Complete Visit</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Today's Schedule */}
            <div className="lg:col-span-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                  <Calendar className="w-4 h-4 text-sky-600" />
                  <span>Today's Schedule ({activeAppointments.length})</span>
                </h2>
              </div>

              {activeAppointments.length === 0 ? (
                <HealthcareEmptyState
                  type="calendar"
                  title="No Appointments Scheduled Today"
                  message="No visits scheduled for today."
                  badge="Schedule"
                />
              ) : (
                <div className="space-y-3">
                  {activeAppointments.map((apt) => {
                    const pred = predictionsMap[apt.id];
                    return (
                      <div key={apt.id} className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-between text-xs">
                        <div className="flex items-center space-x-3">
                          <div className="text-center px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
                            <div className="text-xs font-bold text-slate-900">{formatTime(apt.scheduledStart)}</div>
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">{apt.patientEmail ? apt.patientEmail.split('@')[0] : 'Patient'}</div>
                            <div className="text-slate-500 text-[11px]">{apt.reason}</div>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          <AttendanceRiskBadge
                            riskLevel={pred?.riskLevel}
                            probability={pred?.probability}
                            onClick={() => openPredictionModal(apt)}
                          />
                          {getStatusBadge(apt.status)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>
        )}

        {/* PATIENT WORKSPACE VIEW */}
        {appUser?.role === 'PATIENT' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                <Calendar className="w-4 h-4 text-teal-600" />
                <span>Your Active Appointments ({activeAppointments.length})</span>
              </h2>
            </div>

            {activeAppointments.length === 0 ? (
              <HealthcareEmptyState
                type="calendar"
                title="No Active Appointments"
                message="You have no upcoming scheduled appointments."
                badge="Patient Schedule"
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeAppointments.map((apt) => (
                  <div key={apt.id} className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                        <span className="text-xs font-bold text-slate-900">{apt.clinicName}</span>
                        {getStatusBadge(apt.status)}
                      </div>

                      <div className="mt-3 space-y-1.5 text-xs">
                        <div className="flex items-center space-x-2 text-slate-900 font-bold">
                          <Clock className="w-4 h-4 text-teal-600" />
                          <span>{formatDate(apt.scheduledStart)} at {formatTime(apt.scheduledStart)}</span>
                        </div>
                        <div className="text-slate-600">
                          Reason: <span className="text-slate-900 font-medium">{apt.reason}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                      {apt.status === 'SCHEDULED' && (
                        <button
                          onClick={() => handleCheckIn(apt.id)}
                          disabled={actionLoading}
                          className="btn-primary w-full"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Patient Check-In</span>
                        </button>
                      )}

                      {apt.status === 'CHECKED_IN' && (
                        <span className="text-xs font-bold text-teal-700 flex items-center space-x-1.5">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Checked In — Waiting in Queue</span>
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CLINIC ADMIN WORKSPACE VIEW */}
        {appUser?.role === 'CLINIC_ADMIN' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                <Building2 className="w-4 h-4 text-teal-600" />
                <span>Clinic Master Appointments List</span>
              </h2>
            </div>

            {activeAppointments.length === 0 ? (
              <HealthcareEmptyState
                type="records"
                title="No Clinic Appointments Found"
                message="No appointment records exist for this clinic."
                badge="Master List"
              />
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700">
                    <thead className="bg-slate-50 text-slate-900 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="px-5 py-3.5">Scheduled Start</th>
                        <th className="px-5 py-3.5">Patient</th>
                        <th className="px-5 py-3.5">Provider</th>
                        <th className="px-5 py-3.5">Reason</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5">Attendance Risk</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeAppointments.map((apt) => {
                        const pred = predictionsMap[apt.id];
                        return (
                          <tr key={apt.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-5 py-3.5 font-semibold text-slate-900">
                              {formatDate(apt.scheduledStart)} {formatTime(apt.scheduledStart)}
                            </td>
                            <td className="px-5 py-3.5 font-medium text-slate-900">{apt.patientEmail}</td>
                            <td className="px-5 py-3.5 text-slate-600">{apt.providerEmail}</td>
                            <td className="px-5 py-3.5 text-slate-700">{apt.reason}</td>
                            <td className="px-5 py-3.5">{getStatusBadge(apt.status)}</td>
                            <td className="px-5 py-3.5">
                              <AttendanceRiskBadge
                                riskLevel={pred?.riskLevel}
                                probability={pred?.probability}
                                onClick={() => openPredictionModal(apt)}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

      </div>

      {/* Complete Visit & Follow-Up Modal */}
      {completingAptId && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xl w-full max-w-md space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">Complete Visit & Follow-up</h3>
              </div>
              <button onClick={() => setCompletingAptId(null)} className="text-slate-400 hover:text-slate-600 font-bold">✕</button>
            </div>

            <form onSubmit={submitCompleteVisit} className="space-y-4 text-xs">
              <div className="space-y-2">
                <label className="font-bold text-slate-800 block">Follow-up Required?</label>
                <div className="flex items-center space-x-3">
                  <button
                    type="button"
                    onClick={() => setFuRequired(false)}
                    className={`flex-1 py-2 rounded-lg border text-xs font-bold transition-all ${
                      !fuRequired ? 'bg-slate-900 text-white border-slate-900 shadow-sm' : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    No Follow-up Needed
                  </button>
                  <button
                    type="button"
                    onClick={() => setFuRequired(true)}
                    className={`flex-1 py-2 rounded-lg border text-xs font-bold transition-all ${
                      fuRequired ? 'bg-teal-600 text-white border-teal-700 shadow-sm' : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    Yes, Follow-up Required
                  </button>
                </div>
              </div>

              {fuRequired && (
                <div className="space-y-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 block">Follow-up Timeframe</label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {['7', '14', '30', 'custom'].map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setFuOption(opt)}
                          className={`py-1.5 rounded text-[11px] font-bold border transition-colors ${
                            fuOption === opt ? 'bg-teal-600 text-white border-teal-700' : 'bg-white text-slate-700 border-slate-300'
                          }`}
                        >
                          {opt === 'custom' ? 'Custom' : `${opt} Days`}
                        </button>
                      ))}
                    </div>
                  </div>

                  {fuOption === 'custom' && (
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700 block">Custom Due Date</label>
                      <input
                        type="date"
                        value={fuCustomDate}
                        onChange={(e) => setFuCustomDate(e.target.value)}
                        className="w-full p-2 rounded bg-white border border-slate-300 text-slate-900 font-medium text-xs focus:outline-none focus:border-teal-600"
                        required
                      />
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 block">Administrative Follow-up Note (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. Follow-up consultation after lab report"
                      value={fuNote}
                      onChange={(e) => setFuNote(e.target.value)}
                      className="w-full p-2 rounded bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-teal-600"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCompletingAptId(null)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="btn-primary font-bold bg-emerald-600 hover:bg-emerald-700"
                >
                  <span>Complete Visit</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Attendance Prediction Detail Modal */}
      {selectedAptForModal && (
        <AttendancePredictionModal
          appointment={selectedAptForModal}
          prediction={selectedPredictionForModal}
          onClose={() => { setSelectedAptForModal(null); setSelectedPredictionForModal(null); }}
        />
      )}
    </div>
  );
}
