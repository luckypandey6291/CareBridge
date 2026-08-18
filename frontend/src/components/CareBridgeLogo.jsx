import React from 'react';

export default function CareBridgeLogo({ className = "w-7 h-7", showText = true, textClassName = "text-lg" }) {
  return (
    <div className="inline-flex items-center space-x-2.5 cursor-pointer select-none">
      {/* Clean Healthcare Bridge & Cross Icon */}
      <div className={`flex items-center justify-center rounded-lg bg-teal-600 text-white p-1.5 shadow-xs ${className}`}>
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full text-white">
          {/* Bridge Arch */}
          <path d="M3 18C3 13 7 9 12 9C17 9 21 13 21 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
          {/* Medical Cross */}
          <path d="M12 4V12M8 8H16" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Pulse line */}
          <path d="M3 16H7L9.5 12L12 18L14.5 13L17 16H21" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col">
          <span className={`font-bold tracking-tight text-slate-900 leading-none ${textClassName}`}>
            Care<span className="text-teal-600 font-extrabold">Bridge</span>
          </span>
          <span className="text-[10px] font-medium text-slate-500 tracking-normal mt-0.5">HEALTHCARE OPERATIONS</span>
        </div>
      )}
    </div>
  );
}
