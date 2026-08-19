import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchWithAuth } from '../api/client';
import HealthcareEmptyState from '../components/HealthcareEmptyState';
import { Link } from 'react-router-dom';
import CoverageConcernCard from '../components/CoverageConcernCard';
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
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <span className="px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider inline-block">
              Patient Portal
            </span>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              {getGreeting()}, <span className="text-teal-700">{capitalizedName}</span>
            </h1>
            <p className="text-sm text-slate-600">Here is your healthcare overview and appointment schedule.</p>
          </div>

          <Link
            to="/book-appointment"
            className="bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm px-6 py-3 rounded-xl shadow-md shadow-teal-600/20 hover:shadow-lg transition-all"
          >
            <span>+ Book New Appointment</span>
          </Link>
        </div>

        {/* FOLLOW-UP ATTENTION BANNER */}
        {pendingFollowUpVisit && (
          <div className="bg-teal-50/70 border border-teal-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start space-x-4">
              <div className="w-12 h-12 rounded-full bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <span className="text-xs font-bold text-teal-900 uppercase tracking-wider block">Follow-up Requested</span>
                <h3 className="text-base font-bold text-slate-900">
                  Your provider requested a follow-up appointment
                </h3>
                <p className="text-xs text-teal-800">
                  Visit on {formatDate(pendingFollowUpVisit.completedAt || pendingFollowUpVisit.scheduledStart)} • Due by <span className="font-bold">{formatDate(pendingFollowUpVisit.followUpDueDate)}</span>
                </p>
              </div>
            </div>

            <Link
              to={`/book-appointment?parentAppointmentId=${pendingFollowUpVisit.id}&clinicId=${pendingFollowUpVisit.clinicId}&providerUserId=${pendingFollowUpVisit.providerUserId}`}
              className="bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs py-3 px-5 rounded-xl shadow-xs shrink-0"
            >
              <span>Book Follow-up Appointment</span>
              <ArrowRight className="w-4 h-4 inline ml-1" />
            </Link>
          </div>
        )}

        {/* Grid Sections */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Column */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* FIRST: Upcoming Appointment Highlight Card */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-sm hover:shadow-md transition-all space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center font-bold">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Upcoming Appointment</h2>
                    <p className="text-xs text-slate-500">Your next scheduled visit</p>
                  </div>
                </div>
                {upcomingApt && (
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-teal-50 text-teal-800 border border-teal-200 uppercase tracking-wider">
                    {upcomingApt.status}
                  </span>
                )}
              </div>

              {loadingApts ? (
                <div className="py-8 text-center text-xs text-slate-400">Loading scheduled visit...</div>
              ) : !upcomingApt ? (
                <div className="py-8 text-center space-y-3">
                  <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <Calendar className="w-8 h-8" />
                  </div>
                  <h4 className="text-base font-bold text-slate-800">No Upcoming Appointments</h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">You have no scheduled visits at this time. Book an appointment with a clinic provider.</p>
                  <Link to="/book-appointment" className="btn-primary inline-flex mt-2">
                    <span>Book Your First Appointment</span>
                  </Link>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Reason for Visit</span>
                      <span className="text-base font-bold text-slate-900 mt-1 block">{upcomingApt.reason}</span>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Clinic & Location</span>
                      <span className="text-sm font-bold text-slate-900 mt-1 block">{upcomingApt.clinicName || 'CareBridge Clinic'}</span>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Date & Time</span>
                      <span className="text-sm font-bold text-teal-700 mt-1 block">{formatDate(upcomingApt.scheduledStart)} at {formatTime(upcomingApt.scheduledStart)}</span>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Assigned Doctor</span>
                      <span className="text-sm font-bold text-slate-900 mt-1 block">{upcomingApt.providerEmail ? upcomingApt.providerEmail.split('@')[0] : 'Clinic Specialist'}</span>
                    </div>
                  </div>

                  {/* Appointment-Aware Insurance Coverage Concern Card */}
                  <CoverageConcernCard appointmentId={upcomingApt.id} />

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <Link to="/clinicflow" className="text-xs font-bold text-teal-600 hover:text-teal-700 flex items-center space-x-1">
                      <span>View in ClinicFlow</span>
                      <ChevronRight className="w-4 h-4" />
                    </Link>
                    <Link to="/book-appointment" className="btn-secondary">
                      <span>Book Another Appointment</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* SECOND: Recent Visits (Completed Visit History) */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-center justify-between mb-6 border-b border-slate-100 pb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center font-bold">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Recent Visits ({historyVisits.length})</h3>
                    <p className="text-xs text-slate-500">Your visit history and consultation logs</p>
                  </div>
                </div>
                <Link to="/patient/history" className="text-xs font-bold text-teal-600 hover:underline">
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
                    <div key={visit.id} className="py-4 flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold border border-slate-200">
                          <Stethoscope className="w-5 h-5 text-teal-600" />
                        </div>
                        <div>
                          <div className="font-bold text-sm text-slate-900">{visit.reason}</div>
                          <div className="text-slate-500 text-xs mt-0.5">
                            {visit.clinicName} • {formatDate(visit.completedAt || visit.scheduledStart)}
                          </div>
                        </div>
                      </div>
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 uppercase tracking-wider">
                        COMPLETED
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* Sidebar Column */}
          <div className="space-y-8">
            
            {/* THIRD: Insurance Intelligence Overview Card */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-sm hover:shadow-md transition-all space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center font-bold">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Insurance</h3>
                    <span className="text-xs font-semibold text-slate-500">{policies.length} uploaded</span>
                  </div>
                </div>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">
                Upload your policy to analyze coverage terms, financial limits, and exclusions.
              </p>

              {policies.length > 0 ? (
                <div className="p-4 rounded-xl bg-sky-50/60 border border-sky-200 text-xs space-y-1">
                  <div className="font-bold text-sky-900 text-sm truncate">{policies[0].originalFileName}</div>
                  <div className="text-xs text-sky-700 font-medium">Status: {policies[0].processingStatus}</div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
                  No policy documents uploaded yet.
                </div>
              )}

              <Link
                to="/insurance"
                className="w-full btn-secondary text-center justify-center font-bold py-3 text-sm"
              >
                <span>Open Insurance Workspace</span>
              </Link>
            </div>

            {/* Account Info */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-sm hover:shadow-md transition-all space-y-4 text-xs">
              <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">Account Summary</h3>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500 text-xs">Email</span>
                <span className="font-semibold text-slate-800 text-xs">{appUser?.email}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500 text-xs">Role</span>
                <span className="font-bold text-teal-700 text-xs">PATIENT</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-500 text-xs">Health History</span>
                <Link to="/patient/history" className="text-teal-600 font-bold hover:underline text-xs">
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
