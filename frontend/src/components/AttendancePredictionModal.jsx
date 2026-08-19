import React, { useState } from 'react';
import { X, Send, AlertTriangle, CheckCircle2, Info, HelpCircle, Activity } from 'lucide-react';
import { fetchWithAuth } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function AttendancePredictionModal({ appointment, prediction, onClose, onReminderSent }) {
  const { getIdToken } = useAuth();
  const [sending, setSending] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [error, setError] = useState('');

  if (!appointment) return null;

  const handleSendReminder = async () => {
    setSending(true);
    setError('');
    setSentSuccess(false);
    try {
      const token = await getIdToken();
      const res = await fetchWithAuth(`/appointments/${appointment.id}/send-reminder`, { method: 'POST' }, token);
      if (res.ok) {
        setSentSuccess(true);
        if (onReminderSent) onReminderSent(appointment.id);
      } else {
        const data = await res.json();
        setError(data.message || 'Failed to send priority reminder');
      }
    } catch (err) {
      setError('Error sending priority reminder: ' + err.message);
    } finally {
      setSending(false);
    }
  };

  const riskLevel = prediction?.riskLevel || 'INSUFFICIENT_DATA';
  const probability = prediction?.probability;
  const factors = prediction?.factors || [];
  const disclaimer = prediction?.disclaimer || 'Predictions are probabilistic and should not be treated as certainty.';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg shadow-xl overflow-hidden relative">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center font-bold">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Attendance Insight Details</h3>
              <p className="text-xs text-slate-500">
                {appointment.patientName || appointment.patient?.email || 'Patient Appointment'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5">

          {/* Risk Level Banner */}
          <div className={`p-4 rounded-xl border flex items-center justify-between ${
            riskLevel === 'HIGH' ? 'bg-rose-50 border-rose-200 text-rose-900' :
            riskLevel === 'MEDIUM' ? 'bg-amber-50 border-amber-200 text-amber-900' :
            riskLevel === 'LOW' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' :
            'bg-slate-50 border-slate-200 text-slate-800'
          }`}>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">
                Attendance Insight
              </div>
              <div className="text-base font-bold tracking-tight">
                {riskLevel === 'INSUFFICIENT_DATA' ? 'Insufficient historical data' : 
                 riskLevel === 'HIGH' ? 'Higher no-show likelihood' :
                 riskLevel === 'MEDIUM' ? 'Moderate no-show likelihood' :
                 'Lower no-show likelihood'}
              </div>
              <p className="text-xs mt-0.5 text-slate-600">
                {riskLevel === 'HIGH' ? 'Previous attendance patterns suggest this appointment may require a reminder' :
                 riskLevel === 'MEDIUM' ? 'Some historical indicators suggest monitoring check-in status' :
                 riskLevel === 'LOW' ? 'Previous attendance history indicates consistent appointment attendance' :
                 'First appointment for this patient — no prior history available'}
              </p>
            </div>

            {probability !== undefined && probability !== null && (
              <div className="text-right pl-4">
                <div className="text-xl font-extrabold text-slate-900">{Math.round(probability * 100)}%</div>
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Probability</div>
              </div>
            )}
          </div>

          {/* Contributing Factors */}
          <div>
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5 flex items-center space-x-1.5">
              <Info className="w-4 h-4 text-teal-600" />
              <span>Contributing Historical Factors</span>
            </h4>

            {factors.length > 0 ? (
              <ul className="space-y-2 text-xs">
                {factors.map((factor, idx) => (
                  <li key={idx} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 flex items-center space-x-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-600 shrink-0"></span>
                    <span>{factor}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500 italic">No specific risk factors identified.</p>
            )}
          </div>

          {/* Disclaimer */}
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-500 flex items-start space-x-2">
            <HelpCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <span>{disclaimer}</span>
          </div>

          {/* Alert Messages */}
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {sentSuccess && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Priority reminder sent successfully to patient.</span>
            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <button
            onClick={onClose}
            className="btn-secondary"
          >
            Close
          </button>

          <button
            onClick={handleSendReminder}
            disabled={sending || sentSuccess}
            className={sentSuccess ? 'btn-secondary text-emerald-700 font-bold' : 'btn-primary'}
          >
            <Send className="w-3.5 h-3.5" />
            <span>{sending ? 'Sending...' : sentSuccess ? 'Reminder Sent' : 'Send Reminder'}</span>
          </button>
        </div>

      </div>
    </div>
  );
}
