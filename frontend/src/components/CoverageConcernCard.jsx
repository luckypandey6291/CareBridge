import React, { useState } from 'react';
import { fetchWithAuth } from '../api/client';
import { useAuth } from '../context/AuthContext';
import CoverageConcernModal from './CoverageConcernModal';
import { ShieldAlert, AlertTriangle, CheckCircle2, HelpCircle, FileText, ArrowRight, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function CoverageConcernCard({ appointmentId, initialData = null }) {
  const { getIdToken } = useAuth();
  const [concernData, setConcernData] = useState(initialData);
  const [loading, setLoading] = useState(false);
  const [selectedPolicyId, setSelectedPolicyId] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState(null);

  const fetchCoverageConcern = async (policyIdToUse = null) => {
    setLoading(true);
    setError(null);
    try {
      const token = await getIdToken();
      let url = `/insurance/appointments/${appointmentId}/coverage-concern`;
      if (policyIdToUse || selectedPolicyId) {
        url += `?policyId=${policyIdToUse || selectedPolicyId}`;
      }
      const res = await fetchWithAuth(url, { method: 'GET' }, token);
      if (res.ok) {
        const data = await res.json();
        setConcernData(data);
      } else {
        setError("Failed to fetch coverage evaluation.");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePolicySelectChange = (e) => {
    const val = e.target.value;
    setSelectedPolicyId(val);
    if (val) {
      fetchCoverageConcern(val);
    }
  };

  // If no evaluation triggered yet
  if (!concernData && !loading && !error) {
    return (
      <div className="p-3.5 rounded-xl bg-sky-50/60 border border-sky-200 text-xs flex items-center justify-between">
        <div className="flex items-center space-x-2 text-sky-900 font-medium">
          <ShieldAlert className="w-4 h-4 text-sky-600 shrink-0" />
          <span>Check if this appointment is covered by your uploaded policy</span>
        </div>
        <button
          onClick={() => fetchCoverageConcern()}
          className="btn-primary text-xs py-1 px-3 font-bold shrink-0 bg-sky-700 hover:bg-sky-800 text-white"
        >
          <span>Check Coverage</span>
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center space-x-2 text-slate-500">
        <Loader2 className="w-4 h-4 text-teal-600 animate-spin shrink-0" />
        <span>Evaluating appointment context against policy evidence...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center justify-between">
        <span>{error}</span>
        <button onClick={() => fetchCoverageConcern()} className="font-bold underline text-xs">Retry</button>
      </div>
    );
  }

  const { applicationStatus, assessmentStatus, concern, reason, availablePolicies } = concernData;

  // Application State: POLICY_NOT_AVAILABLE
  if (applicationStatus === 'POLICY_NOT_AVAILABLE') {
    return (
      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between">
        <div className="flex items-center space-x-2 text-slate-600">
          <ShieldAlert className="w-4 h-4 text-slate-400 shrink-0" />
          <span>Upload an insurance policy to check appointment coverage</span>
        </div>
        <Link to="/insurance" className="text-[11px] font-bold text-teal-700 hover:underline shrink-0">
          Upload Policy &rarr;
        </Link>
      </div>
    );
  }

  // Application State: POLICY_PROCESSING
  if (applicationStatus === 'POLICY_PROCESSING') {
    return (
      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
        <div className="font-bold flex items-center space-x-1.5">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-700" />
          <span>Policy Analysis In Progress</span>
        </div>
        <p className="text-[11px] text-amber-800">
          Your policy is still being analyzed. Coverage checking will be available once processing is complete.
        </p>
      </div>
    );
  }

  // Application State: SELECT_POLICY_REQUIRED
  if (applicationStatus === 'SELECT_POLICY_REQUIRED') {
    return (
      <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs space-y-2">
        <div className="font-bold text-sky-900 flex items-center space-x-1.5">
          <ShieldAlert className="w-4 h-4 text-sky-600" />
          <span>Select Policy for Coverage Check</span>
        </div>
        <div className="flex items-center space-x-2">
          <select
            value={selectedPolicyId}
            onChange={handlePolicySelectChange}
            className="w-full text-xs p-2 rounded-lg border border-sky-300 bg-white font-medium text-slate-800"
          >
            <option value="">-- Choose an uploaded policy --</option>
            {availablePolicies?.map(p => (
              <option key={p.id} value={p.id}>{p.originalFileName}</option>
            ))}
          </select>
        </div>
      </div>
    );
  }

  // AI Assessment States
  return (
    <>
      <div className="p-4 rounded-xl border space-y-2.5 text-xs transition-all bg-white shadow-sm border-slate-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {assessmentStatus === 'POTENTIAL_CONCERN' && (
              <span className="px-2.5 py-0.5 rounded-md font-bold text-[11px] bg-amber-100 text-amber-900 border border-amber-300 flex items-center space-x-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Potential Coverage Concern</span>
              </span>
            )}
            {assessmentStatus === 'NO_CONCERN' && (
              <span className="px-2.5 py-0.5 rounded-md font-bold text-[11px] bg-emerald-100 text-emerald-900 border border-emerald-300 flex items-center space-x-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>No Potential Concern Identified</span>
              </span>
            )}
            {assessmentStatus === 'INSUFFICIENT_EVIDENCE' && (
              <span className="px-2.5 py-0.5 rounded-md font-bold text-[11px] bg-slate-100 text-slate-700 border border-slate-300 flex items-center space-x-1">
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Insufficient Policy Evidence</span>
              </span>
            )}
          </div>

          <button
            onClick={() => setModalOpen(true)}
            className="text-[11px] font-bold text-teal-700 hover:underline flex items-center space-x-1"
          >
            <span>View Details</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {concern && (
          <div className="font-bold text-slate-900 text-xs">{concern}</div>
        )}

        {reason && (
          <p className="text-[11px] text-slate-600 leading-relaxed">
            {reason}
          </p>
        )}
      </div>

      <CoverageConcernModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        concernData={concernData}
      />
    </>
  );
}
