import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchWithAuth } from '../api/client';
import HealthcareEmptyState from '../components/HealthcareEmptyState';
import { Link } from 'react-router-dom';
import { 
  UserCheck, Shield, Calendar, Clock, ArrowRight, CheckCircle2, 
  Building2, FileText, ChevronRight, Stethoscope, AlertCircle 
} from 'lucide-react';

export default function PatientDashboard() {
  const { appUser, getIdToken } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [historyVisits, setHistoryVisits] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [loadingApts, setLoadingApts] = useState(true);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  const userName = appUser?.email ? appUser.email.split('@')[0] : 'Patient';
  const capitalizedName = userName.charAt(0).toUpperCase() + userName.slice(1);

  const loadPatientData = useCallback(async () => {
    setLoadingApts(true);
    try {
      const token = await getIdToken();
      const [aptRes, histRes, polRes] = await Promise.all([
        fetchWithAuth('/appointments/my', { method: 'GET' }, token),
        fetchWithAuth('/appointments/my/history', { method: 'GET' }, token),
        fetchWithAuth('/insurance/policies', { method: 'GET' }, token),
      ]);
      if (aptRes.ok) {
        setAppointments(await aptRes.json());
      }
      if (histRes.ok) {
        setHistoryVisits(await histRes.json());
      }
      if (polRes.ok) {
        setPolicies(await polRes.json());
      }
    } catch (e) {
      console.error('Error loading patient data:', e);
    } finally {
      setLoadingApts(false);
    }
  }, [getIdToken]);

  useEffect(() => {
    loadPatientData();
  }, [loadPatientData]);

  const formatTime = (isoStr) => isoStr ? new Date(isoStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
  const formatDate = (isoStr) => isoStr ? new Date(isoStr).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';

  const upcomingApt = appointments.length > 0 ? appointments[0] : null;

  // Check if any completed visit has a pending follow-up requirement
  const pendingFollowUpVisit = historyVisits.find(
    (v) => v.followUpRequired && (v.followUpStatus === 'PENDING' || v.followUpStatus === 'DUE' || v.followUpStatus === 'OVERDUE')
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold text-teal-700 uppercase tracking-wider">Patient Portal</span>
            <h1 className="text-2xl font-bold text-slate-900 mt-0.5">
              {getGreeting()}, <span className="text-teal-700">{capitalizedName}</span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">Here is your healthcare overview and appointment schedule.</p>
          </div>

          <Link
            to="/book-appointment"
            className="btn-primary font-bold shadow-sm"
          >
            <span>+ Book New Appointment</span>
          </Link>
        </div>

        {/* FOLLOW-UP ATTENTION BANNER */}
        {pendingFollowUpVisit && (
          <div className="bg-teal-50 border border-teal-200 rounded-xl p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start space-x-3">
              <div className="p-2 rounded-lg bg-teal-600 text-white shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-teal-900 uppercase tracking-wider">Follow-up Requested</span>
                <h3 className="text-sm font-bold text-slate-900 mt-0.5">
                  Your provider requested a follow-up appointment
                </h3>
                <p className="text-xs text-teal-800 mt-1">
                  Visit on {formatDate(pendingFollowUpVisit.completedAt || pendingFollowUpVisit.scheduledStart)} • Due by <span className="font-bold">{formatDate(pendingFollowUpVisit.followUpDueDate)}</span>
                </p>
              </div>
            </div>

            <Link
              to={`/book-appointment?parentAppointmentId=${pendingFollowUpVisit.id}&clinicId=${pendingFollowUpVisit.clinicId}&providerUserId=${pendingFollowUpVisit.providerUserId}`}
              className="btn-primary font-bold shrink-0 text-xs py-2.5 px-4"
            >
              <span>Book Follow-up Appointment</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {/* Grid Sections */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main Column */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* FIRST: Upcoming Appointment Highlight Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                <div className="flex items-center space-x-2 text-xs font-bold text-slate-900 uppercase tracking-wider">
                  <Calendar className="w-4 h-4 text-teal-600" />
                  <span>Upcoming Appointment</span>
                </div>
                {upcomingApt && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                    {upcomingApt.status}
                  </span>
                )}
              </div>

              {loadingApts ? (
                <div className="py-8 text-center text-xs text-slate-400">Loading scheduled visit...</div>
              ) : !upcomingApt ? (
                <div className="py-8 text-center space-y-3">
                  <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
                  <h4 className="text-sm font-bold text-slate-800">No Upcoming Appointments</h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">You have no scheduled visits at this time. Book an appointment with a clinic provider.</p>
                  <Link to="/book-appointment" className="btn-primary inline-flex mt-2">
                    <span>Book Your First Appointment</span>
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                      <span className="text-[11px] font-medium text-slate-500 block">Reason for Visit</span>
                      <span className="text-sm font-bold text-slate-900 mt-0.5 block">{upcomingApt.reason}</span>
                    </div>
                    <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                      <span className="text-[11px] font-medium text-slate-500 block">Clinic & Location</span>
                      <span className="text-xs font-semibold text-slate-800 mt-0.5 block">{upcomingApt.clinicName || 'CareBridge Clinic'}</span>
                    </div>
                    <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                      <span className="text-[11px] font-medium text-slate-500 block">Date & Time</span>
                      <span className="text-xs font-semibold text-teal-700 mt-0.5 block">{formatDate(upcomingApt.scheduledStart)} at {formatTime(upcomingApt.scheduledStart)}</span>
                    </div>
                    <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                      <span className="text-[11px] font-medium text-slate-500 block">Assigned Doctor</span>
                      <span className="text-xs font-semibold text-slate-800 mt-0.5 block">{upcomingApt.providerEmail ? upcomingApt.providerEmail.split('@')[0] : 'Clinic Specialist'}</span>
                    </div>
                  </div>

                  {/* Future Insurance Coverage Concern Placeholder Spot */}
                  <div className="p-3 rounded-lg bg-sky-50/60 border border-sky-200 text-xs flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-sky-900 font-medium">
                      <Shield className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>Insurance Policy Status: Active Verified</span>
                    </div>
                    <Link to="/insurance" className="text-[11px] font-bold text-sky-700 hover:underline">
                      Verify Coverage &rarr;
                    </Link>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <Link to="/clinicflow" className="text-xs font-semibold text-teal-600 hover:text-teal-700 flex items-center space-x-1">
                      <span>View in ClinicFlow</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link to="/book-appointment" className="btn-secondary">
                      <span>Book Another Appointment</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* SECOND: Recent Visits (Completed Visit History) */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                  <Stethoscope className="w-4 h-4 text-teal-600" />
                  <span>Recent Visits ({historyVisits.length})</span>
                </h3>
                <Link to="/patient/history" className="text-xs font-semibold text-teal-600 hover:underline">
                  View Health History &rarr;
                </Link>
              </div>

              {historyVisits.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-500">
                  No completed visits yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {historyVisits.slice(0, 3).map((visit) => (
                    <div key={visit.id} className="py-3 flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center font-bold">
                          <Stethoscope className="w-4 h-4 text-teal-600" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">{visit.reason}</div>
                          <div className="text-slate-500 text-[11px]">
                            {visit.clinicName} • {formatDate(visit.completedAt || visit.scheduledStart)}
                          </div>
                        </div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        COMPLETED
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* Sidebar Column */}
          <div className="space-y-6">
            
            {/* THIRD: Insurance Intelligence Overview Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                  <Shield className="w-4 h-4 text-sky-600" />
                  <span>Insurance Intelligence</span>
                </h3>
                <span className="text-[11px] font-semibold text-slate-500">{policies.length} uploaded</span>
              </div>

              <p className="text-xs text-slate-600 mb-4 leading-relaxed">
                Upload your insurance policy to analyze coverage, room rent limits, exclusions, and citations.
              </p>

              {policies.length > 0 ? (
                <div className="p-3.5 rounded-lg bg-sky-50/60 border border-sky-200 mb-4 text-xs space-y-1">
                  <div className="font-bold text-sky-900 truncate">{policies[0].originalFileName}</div>
                  <div className="text-[11px] text-sky-700">Status: {policies[0].processingStatus}</div>
                </div>
              ) : (
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 mb-4 text-xs text-slate-500">
                  No policy documents uploaded yet.
                </div>
              )}

              <Link
                to="/insurance"
                className="w-full btn-secondary text-center justify-center font-bold"
              >
                <span>Open Insurance Workspace</span>
              </Link>
            </div>

            {/* Account Info */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-3 text-xs">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">Account Summary</h3>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Email</span>
                <span className="font-semibold text-slate-800">{appUser?.email}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Role</span>
                <span className="font-semibold text-teal-700">PATIENT</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Health History</span>
                <Link to="/patient/history" className="text-teal-600 font-bold hover:underline">
                  View Visits ({historyVisits.length})
                </Link>
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
