import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchWithAuth } from '../api/client';
import HealthcareEmptyState from '../components/HealthcareEmptyState';
import { Link } from 'react-router-dom';
import { 
  FileText, Calendar, Clock, Stethoscope, Building2, CheckCircle2, 
  AlertCircle, ArrowRight, ShieldAlert, Check
} from 'lucide-react';

export default function HealthHistoryPage() {
  const { appUser, getIdToken } = useAuth();
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const token = await getIdToken();
      const res = await fetchWithAuth('/appointments/my/history', { method: 'GET' }, token);
      if (res.ok) {
        setVisits(await res.json());
      } else {
        setError('Failed to fetch health visit history.');
      }
    } catch (err) {
      console.error('Error fetching health history:', err);
      setError(err.message || 'Failed to load health history.');
    } finally {
      setLoading(false);
    }
  }, [getIdToken]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const formatDate = (isoStr) => isoStr ? new Date(isoStr).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  const formatTime = (isoStr) => isoStr ? new Date(isoStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

  const getFollowUpBadge = (status, dueDate) => {
    switch (status) {
      case 'SCHEDULED':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200">
            <Check className="w-3.5 h-3.5 text-teal-600" />
            <span>Follow-up Scheduled</span>
          </span>
        );
      case 'DUE':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
            <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
            <span>Follow-up Due Today ({formatDate(dueDate)})</span>
          </span>
        );
      case 'OVERDUE':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">
            <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
            <span>Follow-up Overdue ({formatDate(dueDate)})</span>
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-800 border border-sky-200">
            <Clock className="w-3.5 h-3.5 text-sky-600" />
            <span>Follow-up Pending (Due {formatDate(dueDate)})</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
            <span>No Follow-up Required</span>
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        
        {/* Page Header */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold text-teal-700 uppercase tracking-wider">Patient Health Portal</span>
            <h1 className="text-2xl font-bold text-slate-900 mt-0.5">My Health & Visit History</h1>
            <p className="text-sm text-slate-500 mt-1">
              View records of your completed clinic appointments and provider follow-up recommendations.
            </p>
          </div>

          <Link to="/book-appointment" className="btn-primary font-bold shadow-sm">
            <Calendar className="w-4 h-4" />
            <span>Book New Appointment</span>
          </Link>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
            <div className="flex items-center space-x-2 font-medium">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError('')} className="text-rose-600 font-bold">✕</button>
          </div>
        )}

        {/* Visit List */}
        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400">Loading visit history...</div>
        ) : visits.length === 0 ? (
          <HealthcareEmptyState
            type="records"
            title="No Completed Visits Yet"
            message="Your past completed appointments and provider follow-up recommendations will be recorded here."
            badge="Health History"
          />
        ) : (
          <div className="space-y-4">
            {visits.map((visit) => (
              <div key={visit.id} className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
                
                {/* Header Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-2">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center font-bold">
                      <Stethoscope className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">{visit.reason}</div>
                      <div className="text-xs text-slate-500 flex items-center space-x-2 mt-0.5">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        <span>{visit.clinicName}</span>
                        <span>•</span>
                        <span>Dr. {visit.providerEmail?.split('@')[0]}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 self-start sm:self-center">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                      COMPLETED
                    </span>
                  </div>
                </div>

                {/* Visit Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-[11px] text-slate-500 font-medium block">Visit Date</span>
                    <span className="font-bold text-slate-900 block mt-0.5">
                      {formatDate(visit.completedAt || visit.scheduledStart)}
                    </span>
                    <span className="text-[10px] text-slate-500 block">
                      {formatTime(visit.scheduledStart)}
                    </span>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 sm:col-span-2">
                    <span className="text-[11px] text-slate-500 font-medium block">Follow-up Recommendation</span>
                    <div className="mt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      {getFollowUpBadge(visit.followUpStatus, visit.followUpDueDate)}

                      {visit.followUpRequired && visit.followUpStatus !== 'SCHEDULED' && (
                        <Link
                          to={`/book-appointment?parentAppointmentId=${visit.id}&clinicId=${visit.clinicId}&providerUserId=${visit.providerUserId}`}
                          className="btn-primary text-xs py-1.5 px-3 font-bold"
                        >
                          <span>Book Follow-up</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>

                    {visit.followUpNote && (
                      <p className="text-xs text-slate-600 mt-2 italic bg-white p-2 rounded border border-slate-200">
                        "{visit.followUpNote}"
                      </p>
                    )}
                  </div>
                </div>

              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
