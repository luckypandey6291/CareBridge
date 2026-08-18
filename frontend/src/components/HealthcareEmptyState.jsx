import React from 'react';
import { Calendar, FileText, FolderPlus, Activity } from 'lucide-react';

export default function HealthcareEmptyState({ type = 'calendar', title, message, badge = 'ClinicFlow' }) {
  const renderIllustration = () => {
    switch (type) {
      case 'calendar':
        return (
          <div className="w-12 h-12 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-600 mb-3">
            <Calendar className="w-6 h-6" />
          </div>
        );

      case 'insurance':
        return (
          <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 mb-3">
            <FileText className="w-6 h-6" />
          </div>
        );

      case 'queue':
        return (
          <div className="w-12 h-12 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-600 mb-3">
            <Activity className="w-6 h-6" />
          </div>
        );

      case 'records':
      default:
        return (
          <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 mb-3">
            <FolderPlus className="w-6 h-6" />
          </div>
        );
    }
  };

  return (
    <div className="p-8 rounded-xl bg-white border border-slate-200 text-center flex flex-col items-center justify-center shadow-sm">
      {renderIllustration()}
      
      {badge && (
        <span className="mb-2 px-2.5 py-0.5 rounded-full bg-slate-100 text-[10px] font-semibold text-slate-600 uppercase tracking-wider border border-slate-200">
          {badge}
        </span>
      )}

      <h4 className="text-sm font-bold text-slate-900">{title}</h4>
      <p className="mt-1 text-xs text-slate-500 max-w-sm leading-relaxed">{message}</p>
    </div>
  );
}
