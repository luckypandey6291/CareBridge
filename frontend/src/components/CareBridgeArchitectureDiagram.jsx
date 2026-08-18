import React from 'react';
import { User, Activity, Building2, ShieldCheck, Heart, ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';
import CareBridgeLogo from './CareBridgeLogo';

export default function CareBridgeArchitectureDiagram() {
  return (
    <section id="architecture" className="py-16 bg-slate-900/60 border-y border-slate-800/80 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background Subtle Accent Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl h-64 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-sky-500/10 text-sky-400 text-xs font-semibold mb-3 border border-sky-500/20">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Why "CareBridge"?</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Bridging Patients, Clinics & Insurance
          </h2>
          <p className="mt-3 text-sm text-slate-300 leading-relaxed">
            CareBridge AI connects the three core pillars of healthcare navigation into one unified intelligence architecture.
          </p>
        </div>

        {/* Animated Architecture Flow Canvas */}
        <div className="bg-slate-950/90 border border-slate-800 rounded-3xl p-6 sm:p-10 shadow-2xl relative">
          
          <div className="grid grid-cols-1 lg:grid-cols-11 gap-6 items-center">
            
            {/* Node 1: Patient Journey */}
            <div className="lg:col-span-3 bg-slate-900/90 border border-slate-800 p-5 rounded-2xl relative group hover:border-emerald-500/50 transition-all shadow-lg">
              <div className="flex items-center space-x-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Patient</h4>
                  <span className="text-[10px] text-emerald-400 font-semibold uppercase tracking-wider">Health Journey</span>
                </div>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Uploads medical records, tracks follow-up care, and receives clear policy insights.
              </p>
              <div className="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                <span>Personalized Care</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>
            </div>

            {/* Connector Arrow 1 */}
            <div className="lg:col-span-1 flex flex-col items-center justify-center py-2 lg:py-0">
              <div className="hidden lg:flex items-center justify-center w-full">
                <div className="h-0.5 w-full bg-gradient-to-r from-emerald-500 via-sky-500 to-sky-400 relative animate-pulse">
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-sky-400 shadow-md shadow-sky-400/80" />
                </div>
              </div>
              <div className="lg:hidden text-sky-400 flex items-center space-x-1">
                <ArrowRight className="w-5 h-5 rotate-90" />
              </div>
            </div>

            {/* Center Node 2: CareBridge AI Engine (The Bridge) */}
            <div className="lg:col-span-3 bg-gradient-to-br from-sky-950/80 via-slate-900 to-indigo-950/80 border-2 border-sky-500/40 p-6 rounded-3xl relative shadow-2xl shadow-sky-500/10 text-center transform hover:scale-[1.02] transition-all">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-sky-600 text-white text-[10px] font-black uppercase tracking-widest px-3 py-0.5 rounded-full shadow">
                Core Intelligence Engine
              </div>

              <div className="flex justify-center mb-3 mt-1">
                <CareBridgeLogo className="w-12 h-12" showText={false} />
              </div>

              <h3 className="text-lg font-black text-white tracking-tight">CareBridge AI</h3>
              <p className="text-xs text-sky-300 font-medium mt-1">
                Document-Grounded Parser & Clinical Rule Engine
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2 text-left">
                <div className="bg-slate-950/80 p-2 rounded-xl border border-slate-800 text-[10px] text-slate-300">
                  ⚡ Grounded RAG Parsing
                </div>
                <div className="bg-slate-950/80 p-2 rounded-xl border border-slate-800 text-[10px] text-slate-300">
                  🛡️ Deterministic Rules
                </div>
              </div>
            </div>

            {/* Connector Arrow 2 */}
            <div className="lg:col-span-1 flex flex-col items-center justify-center py-2 lg:py-0">
              <div className="hidden lg:flex items-center justify-center w-full">
                <div className="h-0.5 w-full bg-gradient-to-r from-sky-400 via-indigo-500 to-purple-500 relative animate-pulse">
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-purple-400 shadow-md shadow-purple-400/80" />
                </div>
              </div>
              <div className="lg:hidden text-indigo-400 flex items-center space-x-1">
                <ArrowRight className="w-5 h-5 rotate-90" />
              </div>
            </div>

            {/* Node 3: Clinic & Insurance Payers */}
            <div className="lg:col-span-3 space-y-3">
              {/* Sub-node 3A: Clinic Operations */}
              <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl group hover:border-sky-500/50 transition-all shadow-md">
                <div className="flex items-center space-x-2.5 mb-1.5">
                  <div className="w-8 h-8 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-white">Clinic Operations</h5>
                    <span className="text-[9px] text-sky-400 font-semibold uppercase">ClinicFlow & Patient 360</span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-300">
                  Streamlined queue, automated care gaps, and doctor review.
                </p>
              </div>

              {/* Sub-node 3B: Insurance Payers */}
              <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl group hover:border-purple-500/50 transition-all shadow-md">
                <div className="flex items-center space-x-2.5 mb-1.5">
                  <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-white">Insurance Payers</h5>
                    <span className="text-[9px] text-purple-400 font-semibold uppercase">Policy Intelligence</span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-300">
                  Transparent policy breakdown and pre-claim readiness.
                </p>
              </div>
            </div>

          </div>

          {/* Bottom Outcome Banner */}
          <div className="mt-8 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-3 text-xs text-slate-300">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                <Heart className="w-4 h-4 text-emerald-400 fill-emerald-400" />
              </div>
              <span className="font-semibold text-slate-200">
                Ultimate Outcome: Transparent, Connected & Trustworthy Healthcare Journey
              </span>
            </div>
            <div className="inline-flex items-center space-x-2 text-[11px] text-sky-400 font-bold px-3 py-1.5 rounded-xl bg-sky-500/10 border border-sky-500/20">
              <span>Zero Hallucination Grounding</span>
              <CheckCircle2 className="w-3.5 h-3.5" />
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
