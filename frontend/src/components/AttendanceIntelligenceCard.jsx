import React from 'react';
import { Activity, AlertTriangle, CheckCircle2, HelpCircle } from 'lucide-react';

export function AttendanceRiskBadge({ riskLevel, probability, onClick }) {
  if (riskLevel === 'HIGH') {
    return (
      <button
        onClick={onClick}
        className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition-colors flex items-center space-x-1.5 cursor-pointer"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span>
        <span>High No-Show Risk</span>
        {probability !== undefined && probability !== null && (
          <span className="bg-rose-100 text-rose-800 px-1 py-0.2 rounded text-[10px]">
            {Math.round(probability * 100)}%
          </span>
        )}
      </button>
    );
  }

  if (riskLevel === 'MEDIUM') {
    return (
      <button
        onClick={onClick}
        className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-colors flex items-center space-x-1.5 cursor-pointer"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
        <span>Medium Risk</span>
        {probability !== undefined && probability !== null && (
          <span className="bg-amber-100 text-amber-900 px-1 py-0.2 rounded text-[10px]">
            {Math.round(probability * 100)}%
          </span>
        )}
      </button>
    );
  }

  if (riskLevel === 'LOW') {
    return (
      <button
        onClick={onClick}
        className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition-colors flex items-center space-x-1 cursor-pointer"
      >
        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
        <span>Low Risk</span>
      </button>
    );
  }

  return (
    <button
      onClick={onClick}
      className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200 transition-colors flex items-center space-x-1 cursor-pointer"
    >
      <HelpCircle className="w-3 h-3 text-slate-400" />
      <span>Insufficient History</span>
    </button>
  );
}

export default function AttendanceIntelligenceCard({ predictions = [], loading = false }) {
  const totalCount = predictions.length;
  const highRiskCount = predictions.filter(p => p.riskLevel === 'HIGH').length;
  const mediumRiskCount = predictions.filter(p => p.riskLevel === 'MEDIUM').length;
  const lowRiskCount = predictions.filter(p => p.riskLevel === 'LOW').length;
  const coldStartCount = predictions.filter(p => p.riskLevel === 'INSUFFICIENT_DATA').length;
  const needAttentionCount = highRiskCount + mediumRiskCount;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
      <div className="flex items-center justify-between mb-3.5">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center font-bold">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
              <span>Attendance Insights</span>
            </h3>
            <p className="text-[11px] text-slate-500">
              Probabilistic appointment attendance metrics for operational prioritization.
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-4 text-center text-xs text-slate-400">
          Calculating attendance metrics...
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <span className="text-slate-500 text-[11px] font-medium block">Total Scheduled</span>
            <div className="text-lg font-bold text-slate-900 mt-0.5">{totalCount}</div>
            <span className="text-[10px] text-slate-500">Scheduled visits</span>
          </div>

          <div className="p-3 rounded-lg bg-amber-50/60 border border-amber-200">
            <span className="text-amber-800 text-[11px] font-bold flex items-center space-x-1">
              <AlertTriangle className="w-3 h-3 text-amber-600" />
              <span>Attention Needed</span>
            </span>
            <div className="text-lg font-bold text-amber-900 mt-0.5">{needAttentionCount}</div>
            <span className="text-[10px] text-amber-700">{highRiskCount} High • {mediumRiskCount} Medium</span>
          </div>

          <div className="p-3 rounded-lg bg-rose-50/60 border border-rose-200">
            <span className="text-rose-800 text-[11px] font-bold flex items-center space-x-1">
              <span>High No-Show Risk</span>
            </span>
            <div className="text-lg font-bold text-rose-900 mt-0.5">{highRiskCount}</div>
            <span className="text-[10px] text-rose-700">Prioritize reminders</span>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <span className="text-slate-500 text-[11px] font-medium block">Low Risk / New</span>
            <div className="text-lg font-bold text-slate-800 mt-0.5">{lowRiskCount + coldStartCount}</div>
            <span className="text-[10px] text-slate-500">{lowRiskCount} Low • {coldStartCount} New</span>
          </div>
        </div>
      )}
    </div>
  );
}
