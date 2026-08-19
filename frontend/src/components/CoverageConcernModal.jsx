import React from 'react';
import { AlertCircle, CheckCircle2, HelpCircle, FileText, ExternalLink, X, ShieldAlert, AlertTriangle } from 'lucide-react';

export default function CoverageConcernModal({ isOpen, onClose, concernData }) {
  if (!isOpen || !concernData) return null;

  const {
    assessmentStatus,
    concern,
    reason,
    sources = [],
    warnings = [],
    disclaimer,
    selectedPolicyName
  } = concernData;

  const renderBadge = () => {
    switch (assessmentStatus) {
      case 'POTENTIAL_CONCERN':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300 flex items-center space-x-1">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Potential Coverage Concern</span>
          </span>
        );
      case 'NO_CONCERN':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-900 border border-emerald-300 flex items-center space-x-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>No Potential Concern Identified</span>
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-sky-100 text-sky-900 border border-sky-300 flex items-center space-x-1">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Insufficient Evidence</span>
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-5 relative max-h-[90vh] overflow-y-auto font-sans">
        
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="space-y-2 border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-2">
            <ShieldAlert className="w-5 h-5 text-teal-600" />
            <h2 className="text-lg font-bold text-slate-900">Insurance Coverage Assessment</h2>
          </div>
          {selectedPolicyName && (
            <p className="text-xs text-slate-500">
              Evaluated against policy: <span className="font-semibold text-slate-700">{selectedPolicyName}</span>
            </p>
          )}
        </div>

        {/* Status Badge & Title */}
        <div className="space-y-3">
          <div>{renderBadge()}</div>
          {concern && (
            <h3 className="text-base font-bold text-slate-900 leading-snug">{concern}</h3>
          )}
          {reason && (
            <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              {reason}
            </p>
          )}
        </div>

        {/* Supporting Evidence Section */}
        {sources && sources.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
              <FileText className="w-4 h-4 text-teal-600" />
              <span>Policy Document Evidence ({sources.length})</span>
            </h4>
            <div className="space-y-2.5">
              {sources.map((src, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-teal-50/50 border border-teal-200 text-xs space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-teal-900 font-bold">
                    <span>Page {src.page || 'N/A'}</span>
                    <span>{src.section || 'General Section'}</span>
                  </div>
                  {src.excerpt && (
                    <p className="text-slate-700 italic font-mono text-[11px] leading-relaxed bg-white p-2 rounded border border-teal-100">
                      "{src.excerpt}"
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Disclaimer Notice */}
        <div className="p-3.5 rounded-xl bg-slate-100 text-[11px] text-slate-600 leading-relaxed border border-slate-200">
          <span className="font-semibold block text-slate-800 mb-0.5">Important Healthcare Disclaimer</span>
          {disclaimer || "This is an AI interpretation of your uploaded policy document and does not constitute official insurance advice or guarantee of claim approval."}
        </div>

        {/* Action Button */}
        <div className="pt-2 flex items-center justify-between">
          <button 
            onClick={() => alert("Please contact your insurance provider directly using the phone number on your insurance ID card to verify coverage before your visit.")}
            className="btn-primary text-xs font-bold py-2 px-4 shadow-sm"
          >
            <span>Verify With Insurer &rarr;</span>
          </button>
          <button 
            onClick={onClose}
            className="btn-secondary text-xs font-bold py-2 px-4"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
